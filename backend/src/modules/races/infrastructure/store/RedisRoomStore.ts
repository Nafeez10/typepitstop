import type { Redis } from 'ioredis';
import { RoomError } from '../../../../shared/domain/AppError';
import type { RacePlayer, RaceRoom } from '../../domain/entities/RaceRoom';
import type {
  FinishMutationResult,
  GraceFinalizeResult,
  IRoomStore,
  JoinRoomResult,
  LeaveRoomResult,
  PlayerProgressUpdateInput,
  ProgressMutationResult,
  StartCountdownResult,
} from '../../domain/ports/races.ports';

const ROOM_KEY_PREFIX = 'tp:room:';
const ACTIVE_ROOM_TTL_SECONDS = 3600;
const FINISHED_ROOM_TTL_SECONDS = 300;

const LUA_NOW_MS = `
  local timeParts = redis.call('TIME')
  local nowMs = tonumber(timeParts[1]) * 1000 + math.floor(tonumber(timeParts[2]) / 1000)
`;

const LUA_ROUND_2 = `
  local function round2(value)
    return math.floor(value * 100 + 0.5) / 100
  end
`;

const LUA_CALC_METRICS = `
  local function calcMetrics(correctChars, incorrectChars, extraChars, durationMs)
    local safeDuration = math.max(durationMs, 100)
    local elapsedMinutes = safeDuration / 60000
    local netWpm = math.max(0, round2((correctChars / 5) / elapsedMinutes))
    local totalTyped = correctChars + incorrectChars + extraChars
    local rawWpm = math.max(0, round2((totalTyped / 5) / elapsedMinutes))
    local accuracy = 100
    if totalTyped > 0 then
      accuracy = math.min(100, math.max(0, round2((correctChars / totalTyped) * 100)))
    end
    return netWpm, rawWpm, accuracy
  end
`;

const CREATE_ROOM_LUA = `
  local created = redis.call('SET', KEYS[1], ARGV[1], 'EX', tonumber(ARGV[2]), 'NX')
  if not created then
    return {0, 'ROOM_ALREADY_EXISTS', 'Room code collision, please try again', 409}
  end
  return {1, ARGV[1]}
`;

const JOIN_ROOM_LUA = `
  local raw = redis.call('GET', KEYS[1])
  if not raw then
    return {0, 'ROOM_NOT_FOUND', 'Race room was not found', 404}
  end
  local room = cjson.decode(raw)
  local candidate = cjson.decode(ARGV[1])

  for index, existing in ipairs(room.players) do
    if existing.playerKey == candidate.playerKey then
      existing.isConnected = true
      existing.displayName = candidate.displayName
      room.version = room.version + 1
      local encoded = cjson.encode(room)
      redis.call('SET', KEYS[1], encoded, 'EX', tonumber(ARGV[2]))
      return {1, encoded, cjson.encode(existing)}
    end
  end

  if room.status ~= 'WAITING' then
    return {0, 'RACE_IN_PROGRESS', 'Cannot join a race that has already started', 409}
  end
  if #room.players >= 4 then
    return {0, 'ROOM_FULL', 'Room has reached the maximum of 4 players', 409}
  end

  local taken = {}
  for _, existing in ipairs(room.players) do
    taken[existing.seatIndex] = true
  end
  local nextSeat = 0
  while taken[nextSeat] and nextSeat < 4 do
    nextSeat = nextSeat + 1
  end

  candidate.seatIndex = nextSeat
  candidate.isHost = false
  table.insert(room.players, candidate)
  room.version = room.version + 1
  local encoded = cjson.encode(room)
  redis.call('SET', KEYS[1], encoded, 'EX', tonumber(ARGV[2]))
  return {1, encoded, cjson.encode(candidate)}
`;

const LEAVE_ROOM_LUA = `
  local raw = redis.call('GET', KEYS[1])
  if not raw then
    return {1, ''}
  end
  local room = cjson.decode(raw)
  local targetKey = ARGV[1]
  local remaining = {}
  local found = false

  for _, existing in ipairs(room.players) do
    if existing.playerKey == targetKey then
      found = true
    else
      table.insert(remaining, existing)
    end
  end

  if not found then
    return {1, raw}
  end

  if #remaining == 0 then
    redis.call('DEL', KEYS[1])
    return {1, ''}
  end

  room.players = remaining
  if room.hostPlayerKey == targetKey then
    room.hostPlayerKey = remaining[1].playerKey
    remaining[1].isHost = true
    remaining[1].isReady = true
  end
  room.version = room.version + 1
  local encoded = cjson.encode(room)
  redis.call('SET', KEYS[1], encoded, 'EX', tonumber(ARGV[2]))
  return {1, encoded}
`;

const SET_READY_LUA = `
  local raw = redis.call('GET', KEYS[1])
  if not raw then
    return {0, 'ROOM_NOT_FOUND', 'Race room was not found', 404}
  end
  local room = cjson.decode(raw)
  if room.status ~= 'WAITING' then
    return {0, 'INVALID_STATE', 'Cannot change ready state once race starts', 409}
  end

  local targetKey = ARGV[1]
  local isReady = ARGV[2] == '1'
  local targetPlayer = nil

  for _, existing in ipairs(room.players) do
    if existing.playerKey == targetKey then
      targetPlayer = existing
      break
    end
  end
  if not targetPlayer then
    return {0, 'NOT_IN_ROOM', 'Player is not in this room', 403}
  end

  if targetPlayer.isHost then
    targetPlayer.isReady = true
  else
    targetPlayer.isReady = isReady
  end

  room.version = room.version + 1
  local encoded = cjson.encode(room)
  redis.call('SET', KEYS[1], encoded, 'EX', tonumber(ARGV[3]))
  return {1, encoded}
`;

const START_COUNTDOWN_LUA = `
  ${LUA_NOW_MS}
  local raw = redis.call('GET', KEYS[1])
  if not raw then
    return {0, 'ROOM_NOT_FOUND', 'Race room was not found', 404}
  end
  local room = cjson.decode(raw)
  if room.hostPlayerKey ~= ARGV[1] then
    return {0, 'NOT_HOST', 'Only the host can start the race', 403}
  end
  if room.status ~= 'WAITING' then
    return {0, 'INVALID_STATE', 'Race has already started', 409}
  end

  local countdownMs = tonumber(ARGV[4])
  local startAtEpochMs = nowMs + countdownMs
  room.status = 'COUNTDOWN'
  room.words = cjson.decode(ARGV[2])
  room.expectedChars = tonumber(ARGV[3])
  room.countdownStartedAtMs = nowMs
  room.startedAtMs = startAtEpochMs
  room.graceDeadlineMs = cjson.null
  room.endedAtMs = cjson.null
  room.version = room.version + 1

  local encoded = cjson.encode(room)
  redis.call('SET', KEYS[1], encoded, 'EX', tonumber(ARGV[5]))
  return {1, encoded, tostring(startAtEpochMs)}
`;

const ADVANCE_TO_RACING_LUA = `
  ${LUA_NOW_MS}
  local raw = redis.call('GET', KEYS[1])
  if not raw then
    return {0}
  end
  local room = cjson.decode(raw)
  if room.status ~= 'COUNTDOWN' or room.startedAtMs == cjson.null or room.startedAtMs == nil then
    return {0}
  end
  if nowMs < tonumber(room.startedAtMs) then
    return {0}
  end
  room.status = 'RACING'
  room.version = room.version + 1
  local encoded = cjson.encode(room)
  redis.call('SET', KEYS[1], encoded, 'EX', tonumber(ARGV[1]))
  return {1, encoded}
`;

const UPDATE_PROGRESS_LUA = `
  ${LUA_NOW_MS}
  ${LUA_ROUND_2}
  ${LUA_CALC_METRICS}
  local raw = redis.call('GET', KEYS[1])
  if not raw then
    return {0, 'ROOM_NOT_FOUND', 'Race room was not found', 404}
  end
  local room = cjson.decode(raw)
  local didTransition = 0
  if room.status == 'COUNTDOWN' and room.startedAtMs ~= cjson.null and room.startedAtMs ~= nil and nowMs >= tonumber(room.startedAtMs) then
    room.status = 'RACING'
    didTransition = 1
  end
  if room.status ~= 'RACING' or room.startedAtMs == cjson.null or room.startedAtMs == nil then
    return {0, 'RACE_NOT_ACTIVE', 'Race is not currently active', 409}
  end

  local playerKey = ARGV[1]
  local progress = cjson.decode(ARGV[2])
  local targetPlayer = nil
  for _, existing in ipairs(room.players) do
    if existing.playerKey == playerKey then
      targetPlayer = existing
      break
    end
  end
  if not targetPlayer then
    return {0, 'NOT_IN_ROOM', 'Player is not in this room', 403}
  end

  if targetPlayer.finished then
    return {1, raw, tostring(nowMs), didTransition}
  end

  local wordCount = type(room.words) == 'table' and #room.words or 0
  if progress.wordIndex < 0 or progress.wordIndex > wordCount then
    return {0, 'INVALID_WORD_INDEX', 'Word index is out of bounds', 400}
  end
  if progress.correctChars > room.expectedChars + wordCount then
    return {0, 'CHAR_BOUND_EXCEEDED', 'Correct character count exceeds passage length', 400}
  end
  if progress.wordIndex + 5 < targetPlayer.wordIndex then
    return {0, 'NON_MONOTONIC_PROGRESS', 'Invalid backward word jump', 400}
  end

  local elapsedMs = math.max(nowMs - tonumber(room.startedAtMs), 100)
  local netWpm, rawWpm, accuracy = calcMetrics(progress.correctChars, progress.incorrectChars, progress.extraChars, elapsedMs)
  if elapsedMs >= 2000 and netWpm > 300 then
    return {0, 'PLAUSIBILITY_WPM_EXCEEDED', 'Typing speed exceeds plausible limit', 400}
  end

  local wordRatio = wordCount > 0 and (progress.wordIndex / wordCount) or 0
  local charRatio = room.expectedChars > 0 and (progress.correctChars / room.expectedChars) or 0
  local progressPct = math.min(99.9, math.max(0, round2(math.max(wordRatio, charRatio) * 100)))

  targetPlayer.wordIndex = progress.wordIndex
  targetPlayer.charIndex = progress.charIndex
  targetPlayer.correctChars = progress.correctChars
  targetPlayer.incorrectChars = progress.incorrectChars
  targetPlayer.extraChars = progress.extraChars
  targetPlayer.missedChars = progress.missedChars
  targetPlayer.wpm = netWpm
  targetPlayer.rawWpm = rawWpm
  targetPlayer.accuracy = accuracy
  targetPlayer.progressPct = progressPct
  room.version = room.version + 1

  local encoded = cjson.encode(room)
  redis.call('SET', KEYS[1], encoded, 'EX', tonumber(ARGV[3]))
  return {1, encoded, tostring(nowMs), didTransition}
`;

const MARK_FINISHED_LUA = `
  ${LUA_NOW_MS}
  ${LUA_ROUND_2}
  ${LUA_CALC_METRICS}
  local raw = redis.call('GET', KEYS[1])
  if not raw then
    return {0, 'ROOM_NOT_FOUND', 'Race room was not found', 404}
  end
  local room = cjson.decode(raw)
  if room.status == 'COUNTDOWN' and room.startedAtMs ~= cjson.null and room.startedAtMs ~= nil and nowMs >= tonumber(room.startedAtMs) then
    room.status = 'RACING'
  end
  if room.status ~= 'RACING' or room.startedAtMs == cjson.null or room.startedAtMs == nil then
    return {0, 'RACE_NOT_ACTIVE', 'Race is not active', 409}
  end

  local playerKey = ARGV[1]
  local progress = cjson.decode(ARGV[2])
  local gracePeriodMs = tonumber(ARGV[3])
  local targetPlayer = nil
  for _, existing in ipairs(room.players) do
    if existing.playerKey == playerKey then
      targetPlayer = existing
      break
    end
  end
  if not targetPlayer then
    return {0, 'NOT_IN_ROOM', 'Player is not in this room', 403}
  end

  if targetPlayer.finished then
    return {1, raw, tostring(nowMs), 0, 0}
  end

  local wordCount = type(room.words) == 'table' and #room.words or 0
  local minRequiredWord = math.max(0, wordCount - 1)
  local accounted = progress.correctChars + progress.incorrectChars + progress.missedChars
  if progress.wordIndex < minRequiredWord or accounted < math.floor(room.expectedChars * 0.75) then
    return {0, 'RACE_NOT_COMPLETE', 'Passage has not been completed yet', 400}
  end

  local elapsedMs = math.max(nowMs - tonumber(room.startedAtMs), 500)
  local netWpm, rawWpm, accuracy = calcMetrics(progress.correctChars, progress.incorrectChars, progress.extraChars, elapsedMs)
  if elapsedMs >= 2000 and netWpm > 300 then
    return {0, 'PLAUSIBILITY_WPM_EXCEEDED', 'Typing speed exceeds plausible limit', 400}
  end

  targetPlayer.wordIndex = wordCount
  targetPlayer.charIndex = 0
  targetPlayer.correctChars = progress.correctChars
  targetPlayer.incorrectChars = progress.incorrectChars
  targetPlayer.extraChars = progress.extraChars
  targetPlayer.missedChars = progress.missedChars
  targetPlayer.wpm = netWpm
  targetPlayer.rawWpm = rawWpm
  targetPlayer.accuracy = accuracy
  targetPlayer.progressPct = 100
  targetPlayer.finished = true
  targetPlayer.finishedAtMs = nowMs
  targetPlayer.elapsedMs = elapsedMs

  local allFinished = true
  for _, candidate in ipairs(room.players) do
    if not candidate.finished then
      allFinished = false
      break
    end
  end

  local shouldScheduleGrace = 0
  local isFinalizationWinner = 0
  local ttlSeconds = tonumber(ARGV[4])

  if allFinished then
    room.status = 'FINISHED'
    room.endedAtMs = nowMs
    isFinalizationWinner = 1
    ttlSeconds = tonumber(ARGV[5])
  elseif room.graceDeadlineMs == cjson.null or room.graceDeadlineMs == nil then
    room.graceDeadlineMs = nowMs + gracePeriodMs
    shouldScheduleGrace = 1
  end

  room.version = room.version + 1
  local encoded = cjson.encode(room)
  redis.call('SET', KEYS[1], encoded, 'EX', ttlSeconds)
  return {1, encoded, tostring(nowMs), shouldScheduleGrace, isFinalizationWinner}
`;

const FINALIZE_GRACE_LUA = `
  ${LUA_NOW_MS}
  local raw = redis.call('GET', KEYS[1])
  if not raw then
    return {0}
  end
  local room = cjson.decode(raw)
  if room.status ~= 'RACING' or room.graceDeadlineMs == cjson.null or room.graceDeadlineMs == nil then
    return {0}
  end
  if nowMs < tonumber(room.graceDeadlineMs) then
    return {0}
  end
  room.status = 'FINISHED'
  room.endedAtMs = nowMs
  room.version = room.version + 1
  local encoded = cjson.encode(room)
  redis.call('SET', KEYS[1], encoded, 'EX', tonumber(ARGV[1]))
  return {1, encoded}
`;

const RESET_TO_LOBBY_LUA = `
  local raw = redis.call('GET', KEYS[1])
  if not raw then
    return {0, 'ROOM_NOT_FOUND', 'Race room was not found', 404}
  end
  local room = cjson.decode(raw)
  if room.hostPlayerKey ~= ARGV[1] then
    return {0, 'NOT_HOST', 'Only the host can start a rematch', 403}
  end
  if room.status ~= 'FINISHED' then
    return {0, 'INVALID_STATE', 'Room can only reset after a race finishes', 409}
  end

  room.status = 'WAITING'
  room.words = {}
  room.expectedChars = 0
  room.countdownStartedAtMs = cjson.null
  room.startedAtMs = cjson.null
  room.graceDeadlineMs = cjson.null
  room.endedAtMs = cjson.null

  for _, player in ipairs(room.players) do
    player.isReady = player.isHost
    player.wordIndex = 0
    player.charIndex = 0
    player.correctChars = 0
    player.incorrectChars = 0
    player.extraChars = 0
    player.missedChars = 0
    player.progressPct = 0
    player.wpm = 0
    player.rawWpm = 0
    player.accuracy = 100
    player.finished = false
    player.finishedAtMs = cjson.null
    player.elapsedMs = cjson.null
  end
  room.version = room.version + 1

  local encoded = cjson.encode(room)
  redis.call('SET', KEYS[1], encoded, 'EX', tonumber(ARGV[2]))
  return {1, encoded}
`;

const parseRoomJson = (rawJson: string): RaceRoom => {
  const parsed = JSON.parse(rawJson) as RaceRoom;
  return {
    ...parsed,
    words: Array.isArray(parsed.words) ? parsed.words : [],
    players: Array.isArray(parsed.players) ? parsed.players : [],
  };
};

const assertLuaSuccess = (result: unknown[]): void => {
  const okFlag = Number(result[0] ?? 0);
  if (okFlag !== 1) {
    const code = String(result[1] ?? 'ROOM_ERROR');
    const message = String(result[2] ?? 'Room operation failed');
    const statusCode = Number(result[3] ?? 400);
    throw new RoomError(code, message, statusCode);
  }
};

export class RedisRoomStore implements IRoomStore {
  constructor(private readonly redisClient: Redis) {}

  private roomKey(roomCode: string): string {
    return `${ROOM_KEY_PREFIX}${roomCode}`;
  }

  public async createRoom(room: RaceRoom): Promise<RaceRoom> {
    const result = (await this.redisClient.eval(
      CREATE_ROOM_LUA,
      1,
      this.roomKey(room.roomCode),
      JSON.stringify(room),
      ACTIVE_ROOM_TTL_SECONDS,
    )) as unknown[];
    assertLuaSuccess(result);
    return parseRoomJson(String(result[1]));
  }

  public async getRoom(roomCode: string): Promise<RaceRoom | null> {
    const rawJson = await this.redisClient.get(this.roomKey(roomCode));
    return rawJson ? parseRoomJson(rawJson) : null;
  }

  public async joinRoom(
    roomCode: string,
    player: Omit<RacePlayer, 'seatIndex' | 'isHost'>,
  ): Promise<JoinRoomResult> {
    const result = (await this.redisClient.eval(
      JOIN_ROOM_LUA,
      1,
      this.roomKey(roomCode),
      JSON.stringify({ ...player, seatIndex: 0, isHost: false }),
      ACTIVE_ROOM_TTL_SECONDS,
    )) as unknown[];
    assertLuaSuccess(result);
    return {
      room: parseRoomJson(String(result[1])),
      joinedPlayer: JSON.parse(String(result[2])) as RacePlayer,
    };
  }

  public async leaveRoom(roomCode: string, playerKey: string): Promise<LeaveRoomResult> {
    const result = (await this.redisClient.eval(
      LEAVE_ROOM_LUA,
      1,
      this.roomKey(roomCode),
      playerKey,
      ACTIVE_ROOM_TTL_SECONDS,
    )) as unknown[];
    const encodedRoom = String(result[1] ?? '');
    return {
      room: encodedRoom ? parseRoomJson(encodedRoom) : null,
      removedPlayerKey: playerKey,
    };
  }

  public async setPlayerReady(
    roomCode: string,
    playerKey: string,
    isReady: boolean,
  ): Promise<RaceRoom> {
    const result = (await this.redisClient.eval(
      SET_READY_LUA,
      1,
      this.roomKey(roomCode),
      playerKey,
      isReady ? '1' : '0',
      ACTIVE_ROOM_TTL_SECONDS,
    )) as unknown[];
    assertLuaSuccess(result);
    return parseRoomJson(String(result[1]));
  }

  public async startCountdown(params: {
    roomCode: string;
    hostPlayerKey: string;
    words: string[];
    expectedChars: number;
    countdownMs: number;
  }): Promise<StartCountdownResult> {
    const result = (await this.redisClient.eval(
      START_COUNTDOWN_LUA,
      1,
      this.roomKey(params.roomCode),
      params.hostPlayerKey,
      JSON.stringify(params.words),
      params.expectedChars,
      params.countdownMs,
      ACTIVE_ROOM_TTL_SECONDS,
    )) as unknown[];
    assertLuaSuccess(result);
    return {
      room: parseRoomJson(String(result[1])),
      startAtEpochMs: Number(result[2]),
    };
  }

  public async advanceToRacing(roomCode: string): Promise<RaceRoom | null> {
    const result = (await this.redisClient.eval(
      ADVANCE_TO_RACING_LUA,
      1,
      this.roomKey(roomCode),
      ACTIVE_ROOM_TTL_SECONDS,
    )) as unknown[];
    if (Number(result[0]) !== 1) {
      return null;
    }
    return parseRoomJson(String(result[1]));
  }

  public async updateProgress(
    roomCode: string,
    playerKey: string,
    progress: PlayerProgressUpdateInput,
  ): Promise<ProgressMutationResult> {
    const result = (await this.redisClient.eval(
      UPDATE_PROGRESS_LUA,
      1,
      this.roomKey(roomCode),
      playerKey,
      JSON.stringify(progress),
      ACTIVE_ROOM_TTL_SECONDS,
    )) as unknown[];
    assertLuaSuccess(result);
    return {
      room: parseRoomJson(String(result[1])),
      serverNowMs: Number(result[2]),
      didTransitionToRacing: Number(result[3]) === 1,
    };
  }

  public async markPlayerFinished(params: {
    roomCode: string;
    playerKey: string;
    progress: PlayerProgressUpdateInput;
    gracePeriodMs: number;
  }): Promise<FinishMutationResult> {
    const result = (await this.redisClient.eval(
      MARK_FINISHED_LUA,
      1,
      this.roomKey(params.roomCode),
      params.playerKey,
      JSON.stringify(params.progress),
      params.gracePeriodMs,
      ACTIVE_ROOM_TTL_SECONDS,
      FINISHED_ROOM_TTL_SECONDS,
    )) as unknown[];
    assertLuaSuccess(result);
    return {
      room: parseRoomJson(String(result[1])),
      serverNowMs: Number(result[2]),
      shouldScheduleGraceTimer: Number(result[3]) === 1,
      isFinalizationWinner: Number(result[4]) === 1,
    };
  }

  public async finalizeIfGraceElapsed(roomCode: string): Promise<GraceFinalizeResult> {
    const result = (await this.redisClient.eval(
      FINALIZE_GRACE_LUA,
      1,
      this.roomKey(roomCode),
      FINISHED_ROOM_TTL_SECONDS,
    )) as unknown[];
    if (Number(result[0]) !== 1) {
      return { room: null, isFinalizationWinner: false };
    }
    return {
      room: parseRoomJson(String(result[1])),
      isFinalizationWinner: true,
    };
  }

  public async resetToLobby(roomCode: string, hostPlayerKey: string): Promise<RaceRoom> {
    const result = (await this.redisClient.eval(
      RESET_TO_LOBBY_LUA,
      1,
      this.roomKey(roomCode),
      hostPlayerKey,
      ACTIVE_ROOM_TTL_SECONDS,
    )) as unknown[];
    assertLuaSuccess(result);
    return parseRoomJson(String(result[1]));
  }
}

