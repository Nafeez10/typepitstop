import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import PageLoader from '@/components/layout/PageLoader';
import PercentageRaceTrack from '@/components/race/PercentageRaceTrack';
import RaceIndicatorToggle from '@/components/race/RaceIndicatorToggle';
import RaceLobby from '@/components/race/RaceLobby';
import RacePodiumResults from '@/components/race/RacePodiumResults';
import TypingArena from '@/components/typing/TypingArena';
import { useAuth } from '@/context/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useSocket } from '@/context/SocketContext';
import { pushRaceTickPlayers, resetRaceTickStore } from '@/hooks/useRaceTickStore';
import {
  useTypingEngine,
  type TypingFinishSnapshot,
  type TypingProgressSnapshot,
} from '@/hooks/useTypingEngine';
import type { RaceRoomState, RankedRacePlayer } from '@/types';

const EMPTY_WORDS: string[] = [];

const RaceRoomPage = () => {
  const { roomCode } = useParams<{ roomCode: string }>();
  const navigate = useNavigate();
  const { playerKey, isLoading: isAuthLoading } = useAuth();
  const { raceIndicatorMode, trackPosition, setTypingActive } = usePreferences();
  const { ensureConnected, sendCommand, subscribe } = useSocket();

  const [room, setRoom] = useState<RaceRoomState | null>(null);
  const [selfPlayerKey, setSelfPlayerKey] = useState<string | null>(playerKey);
  const [countdownWords, setCountdownWords] = useState<string[]>([]);
  const [startAtEpochMs, setStartAtEpochMs] = useState<number | null>(null);
  const [countdownSecondsLeft, setCountdownSecondsLeft] = useState<number | null>(null);
  const [rankings, setRankings] = useState<RankedRacePlayer[] | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [connectionAttempt, setConnectionAttempt] = useState(0);

  const normalizedRoomCode = roomCode?.trim().toUpperCase() ?? '';
  const selfPlayerKeyRef = useRef<string | null>(selfPlayerKey);
  const hasJoinedRoomRef = useRef(false);

  selfPlayerKeyRef.current = selfPlayerKey;

  useEffect(() => {
    setSelfPlayerKey(playerKey);
    selfPlayerKeyRef.current = playerKey;
  }, [playerKey]);

  useEffect(() => {
    if (!normalizedRoomCode || isAuthLoading) {
      return;
    }

    let active = true;
    hasJoinedRoomRef.current = false;
    setJoinError(null);
    setRoom(null);
    setRankings(null);
    setCountdownWords([]);
    setStartAtEpochMs(null);
    setCountdownSecondsLeft(null);

    const unsubscribe = subscribe((event) => {
      if (!active) {
        return;
      }

      if (event.type === 'ROOM_JOINED' && event.roomCode === normalizedRoomCode) {
        hasJoinedRoomRef.current = true;
        setJoinError(null);
        setRoom(event.room);
        setSelfPlayerKey(event.selfPlayerKey);
        selfPlayerKeyRef.current = event.selfPlayerKey;
        if (event.room.words.length > 0) {
          setCountdownWords(event.room.words);
        }
        resetRaceTickStore(
          event.room.players.map((player) => ({
            playerKey: player.playerKey,
            displayName: player.displayName,
            seatIndex: player.seatIndex,
            wordIndex: player.wordIndex,
            charIndex: player.charIndex,
            progressPct: player.progressPct,
            wpm: player.wpm,
            rawWpm: player.rawWpm,
            accuracy: player.accuracy,
            finished: player.finished,
          })),
          event.selfPlayerKey,
        );
      } else if (
        (event.type === 'ROOM_SNAPSHOT' || event.type === 'ROOM_RESYNC') &&
        event.roomCode === normalizedRoomCode
      ) {
        setRoom(event.room);
        if (event.room.status === 'WAITING') {
          setRankings(null);
          setCountdownWords([]);
          setStartAtEpochMs(null);
          setCountdownSecondsLeft(null);
          resetRaceTickStore(
            event.room.players.map((player) => ({
              playerKey: player.playerKey,
              displayName: player.displayName,
              seatIndex: player.seatIndex,
              wordIndex: player.wordIndex,
              charIndex: player.charIndex,
              progressPct: player.progressPct,
              wpm: player.wpm,
              rawWpm: player.rawWpm,
              accuracy: player.accuracy,
              finished: player.finished,
            })),
            selfPlayerKeyRef.current,
          );
        }
      } else if (event.type === 'RACE_COUNTDOWN' && event.roomCode === normalizedRoomCode) {
        setRankings(null);
        setCountdownWords(event.words);
        setStartAtEpochMs(event.startAtEpochMs);
        setRoom((previous) =>
          previous ? { ...previous, status: 'COUNTDOWN', words: event.words } : previous,
        );
      } else if (event.type === 'RACE_STARTED' && event.roomCode === normalizedRoomCode) {
        setStartAtEpochMs(event.startedAtMs);
        setCountdownSecondsLeft(0);
        setRoom((previous) => (previous ? { ...previous, status: 'RACING' } : previous));
      } else if (event.type === 'RACE_TICK' && event.roomCode === normalizedRoomCode) {
        pushRaceTickPlayers(event.players, selfPlayerKeyRef.current);
      } else if (event.type === 'RACE_RESULTS' && event.roomCode === normalizedRoomCode) {
        setRankings(event.rankings);
        setRoom((previous) => (previous ? { ...previous, status: 'FINISHED' } : previous));
      } else if (event.type === 'WS_ERROR') {
        toast.error(event.message);
        if (
          event.code === 'ROOM_NOT_FOUND' ||
          event.code === 'ROOM_FULL' ||
          event.code === 'RACE_IN_PROGRESS'
        ) {
          hasJoinedRoomRef.current = false;
          setJoinError(event.message);
        }
      }
    });

    void ensureConnected()
      .then(() => {
        if (active) {
          sendCommand({ type: 'ROOM_JOIN', roomCode: normalizedRoomCode });
        }
      })
      .catch(() => {
        if (active) {
          setJoinError('Could not connect to race server.');
        }
      });

    return () => {
      active = false;
      unsubscribe();
      if (hasJoinedRoomRef.current) {
        hasJoinedRoomRef.current = false;
        sendCommand({ type: 'ROOM_LEAVE', roomCode: normalizedRoomCode });
      }
    };
  }, [connectionAttempt, ensureConnected, isAuthLoading, normalizedRoomCode, sendCommand, subscribe]);

  useEffect(() => {
    if (!startAtEpochMs || room?.status !== 'COUNTDOWN') {
      return;
    }

    const updateCountdown = () => {
      const remainingMs = startAtEpochMs - Date.now();
      if (remainingMs <= 0) {
        setCountdownSecondsLeft(0);
        setRoom((previous) =>
          previous && previous.status === 'COUNTDOWN' ? { ...previous, status: 'RACING' } : previous,
        );
        return;
      }
      setCountdownSecondsLeft(Math.ceil(remainingMs / 1000));
    };

    updateCountdown();
    const timer = window.setInterval(updateCountdown, 100);
    return () => window.clearInterval(timer);
  }, [room?.status, startAtEpochMs]);

  const handleProgress = useCallback(
    (snapshot: TypingProgressSnapshot) => {
      if (!normalizedRoomCode) {
        return;
      }
      sendCommand({
        type: 'RACE_PROGRESS',
        roomCode: normalizedRoomCode,
        ...snapshot,
      });
    },
    [normalizedRoomCode, sendCommand],
  );

  const handleFinish = useCallback(
    (summary: TypingFinishSnapshot) => {
      if (!normalizedRoomCode) {
        return;
      }
      sendCommand({
        type: 'RACE_FINISH',
        roomCode: normalizedRoomCode,
        wordIndex: summary.wordIndex,
        charIndex: summary.charIndex,
        correctChars: summary.correctChars,
        incorrectChars: summary.incorrectChars,
        extraChars: summary.extraChars,
        missedChars: summary.missedChars,
      });
    },
    [normalizedRoomCode, sendCommand],
  );

  const activeWords = useMemo(
    () => (countdownWords.length > 0 ? countdownWords : (room?.words ?? EMPTY_WORDS)),
    [countdownWords, room?.words],
  );
  const engine = useTypingEngine({
    words: activeWords,
    mode: 'race',
    modeValue: room?.modeValue ?? 25,
    disabled: room?.status !== 'RACING',
    externalStartAtMs: startAtEpochMs,
    onProgress: handleProgress,
    onFinish: handleFinish,
  });

  useEffect(() => {
    setTypingActive(room?.status === 'RACING' && engine.status === 'running');
    return () => setTypingActive(false);
  }, [engine.status, room?.status, setTypingActive]);

  if (joinError) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-5 px-6 py-16 text-center">
        <div className="space-y-2">
          <p className="font-mono-typing text-xs uppercase tracking-widest text-[var(--tp-subtext)]">
            Room {normalizedRoomCode}
          </p>
          <p className="text-lg font-semibold text-[var(--tp-error)]">{joinError}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setJoinError(null);
              setConnectionAttempt((attempt) => attempt + 1);
            }}
            className="cursor-pointer rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] px-4 py-2 text-sm font-medium text-[var(--tp-text)] transition-colors hover:border-[var(--tp-accent)]"
          >
            Retry Connection
          </button>
          <button
            type="button"
            onClick={() => navigate('/race')}
            className="cursor-pointer rounded-lg bg-[var(--tp-accent)] px-4 py-2 text-sm font-semibold text-[var(--tp-accent-text)] transition-opacity hover:opacity-90"
          >
            Back to Pit Race Hub
          </button>
        </div>
      </main>
    );
  }

  if (!room) {
    return <PageLoader />;
  }

  const isHost = room.hostPlayerKey === selfPlayerKey;

  if (room.status === 'WAITING') {
    return (
      <main className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col gap-6 px-6 py-8 sm:px-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs uppercase tracking-wider text-[var(--tp-subtext)]">
            Live Progress Indicator
          </span>
          <RaceIndicatorToggle />
        </div>

        <RaceLobby
          room={room}
          selfPlayerKey={selfPlayerKey}
          onToggleReady={(nextReady) =>
            sendCommand({ type: 'PLAYER_READY', roomCode: room.roomCode, isReady: nextReady })
          }
          onStartRace={() => sendCommand({ type: 'RACE_START', roomCode: room.roomCode })}
          onLeaveRoom={() => {
            hasJoinedRoomRef.current = false;
            sendCommand({ type: 'ROOM_LEAVE', roomCode: room.roomCode });
            navigate('/race');
          }}
        />
      </main>
    );
  }

  if (room.status === 'FINISHED' && rankings) {
    return (
      <main className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col gap-6 px-6 py-8 sm:px-12">
        <RacePodiumResults
          rankings={rankings}
          selfPlayerKey={selfPlayerKey}
          isHost={isHost}
          onRequestRematch={() => sendCommand({ type: 'RACE_REMATCH', roomCode: room.roomCode })}
          onExitToHub={() => navigate('/race')}
        />
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col justify-center gap-6 px-6 py-6 sm:px-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 font-mono-typing">
          <span className="rounded-md bg-[var(--tp-bg-subtle)] px-2.5 py-1 text-xs font-bold text-[var(--tp-accent)]">
            ROOM {room.roomCode}
          </span>
          {room.status === 'COUNTDOWN' && (
            <span role="status" className="text-lg font-bold text-[var(--tp-accent)]">
              Starting in {countdownSecondsLeft ?? 3}...
            </span>
          )}
          {room.status === 'RACING' && engine.status === 'finished' && (
            <span role="status" className="text-sm text-[var(--tp-accent)]">
              Finished! Waiting for remaining racers...
            </span>
          )}
        </div>

        <RaceIndicatorToggle />
      </div>

      {raceIndicatorMode === 'percentage' && trackPosition === 'top' && (
        <PercentageRaceTrack selfPlayerKey={selfPlayerKey} />
      )}

      <TypingArena
        words={activeWords}
        currentWordIndex={engine.currentWordIndex}
        currentInput={engine.currentInput}
        typedWords={engine.typedWords}
        status={engine.status}
        disabled={room.status !== 'RACING'}
        showInlineOpponents={raceIndicatorMode === 'words'}
        subtitleLabel={`pit race • ${room.mode} ${room.modeValue}`}
        onInputChange={engine.handleInputChange}
        onKeyDown={engine.handleKeyDown}
        onCompositionStart={engine.handleCompositionStart}
        onCompositionEnd={engine.handleCompositionEnd}
      />

      {raceIndicatorMode === 'percentage' && trackPosition === 'bottom' && (
        <PercentageRaceTrack selfPlayerKey={selfPlayerKey} />
      )}
    </main>
  );
};

export default RaceRoomPage;
