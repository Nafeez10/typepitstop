import { useState, type ReactNode } from 'react';
import { Check, Copy, Crown, Link2, LogOut, Play } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import ConfirmDialog from '@/components/ui/confirm-dialog';
import { getRacerColor } from '@/constants/race';
import type { RaceRoomState } from '@/types';

interface Props {
  room: RaceRoomState;
  selfPlayerKey: string | null;
  indicatorControl?: ReactNode;
  onToggleReady: (nextReady: boolean) => void;
  onStartRace: () => void;
  onLeaveRoom: () => void;
}

const GRID_POSITIONS = [0, 1, 2, 3] as const;

const RaceLobby = ({
  room,
  selfPlayerKey,
  indicatorControl,
  onToggleReady,
  onStartRace,
  onLeaveRoom,
}: Props) => {
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [copiedMode, setCopiedMode] = useState<'code' | 'link' | null>(null);
  const [copiedSlotIndex, setCopiedSlotIndex] = useState<number | null>(null);

  const selfPlayer = room.players.find((player) => player.playerKey === selfPlayerKey) ?? null;
  const isHost = Boolean(selfPlayer?.isHost);
  const readyCount = room.players.filter((player) => player.isHost || player.isReady).length;
  const allReady = room.players.length >= 2 && readyCount === room.players.length;

  const handleCopy = async (kind: 'code' | 'link', slotIndex?: number) => {
    const clipboardValue =
      kind === 'code'
        ? room.roomCode
        : `${window.location.origin}/room/${room.roomCode}`;
    await navigator.clipboard.writeText(clipboardValue);

    if (slotIndex !== undefined) {
      setCopiedSlotIndex(slotIndex);
      window.setTimeout(() => setCopiedSlotIndex(null), 1800);
    } else {
      setCopiedMode(kind);
      window.setTimeout(() => setCopiedMode(null), 1800);
    }

    toast.success(
      kind === 'code'
        ? `Room code ${room.roomCode} copied`
        : `Invite URL copied (${room.roomCode})`,
    );
  };

  const launchStatusText =
    room.players.length < 2
      ? 'Waiting for at least 1 more racer to unlock launch'
      : allReady
        ? 'Grid locked — ready for launch'
        : `${readyCount} / ${room.players.length} racers ready`;

  return (
    <div className="w-full space-y-6">
      <header className="space-y-4 border-b border-[var(--tp-border)] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono-typing text-[11px] uppercase tracking-[0.14em] text-[var(--tp-subtext)]">
            PIT ROOM · {room.mode.toUpperCase()} {room.modeValue} · {room.players.length}/4 GRID
          </p>

          <button
            type="button"
            onClick={() => setConfirmLeaveOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-1 font-mono-typing text-xs text-[var(--tp-subtext)] transition-colors hover:text-[var(--tp-error)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Leave Room
          </button>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="font-mono-typing text-3xl font-bold tracking-[0.24em] text-[var(--tp-text)] sm:text-4xl">
              {room.roomCode}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy('code')}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[var(--tp-border)] bg-transparent px-2.5 font-mono-typing text-xs text-[var(--tp-text)] transition-colors hover:border-[var(--tp-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)]"
              >
                {copiedMode === 'code' ? (
                  <Check className="h-3.5 w-3.5 text-[var(--tp-accent)]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[var(--tp-subtext)]" aria-hidden="true" />
                )}
                {copiedMode === 'code' ? 'Code Copied' : 'Copy Code'}
              </button>
              <button
                type="button"
                onClick={() => void handleCopy('link')}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[var(--tp-border)] bg-transparent px-2.5 font-mono-typing text-xs text-[var(--tp-text)] transition-colors hover:border-[var(--tp-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)]"
              >
                {copiedMode === 'link' ? (
                  <Check className="h-3.5 w-3.5 text-[var(--tp-accent)]" aria-hidden="true" />
                ) : (
                  <Link2 className="h-3.5 w-3.5 text-[var(--tp-subtext)]" aria-hidden="true" />
                )}
                {copiedMode === 'link' ? 'Link Copied' : 'Copy Invite Link'}
              </button>
            </div>
          </div>

          {indicatorControl}
        </div>
      </header>

      <section aria-label="Starting grid slots" className="border-y border-[var(--tp-border)] divide-y divide-[var(--tp-border)]">
        {GRID_POSITIONS.map((seatIndex) => {
          const player = room.players.find((candidate) => candidate.seatIndex === seatIndex);
          const color = getRacerColor(seatIndex);
          const isSelf = player?.playerKey === selfPlayerKey;
          const slotLabel = `P${seatIndex + 1}`;

          if (!player) {
            return (
              <div
                key={seatIndex}
                className="grid min-h-[56px] grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 px-2 py-3 sm:px-3"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-5 w-[3px] rounded-[1px] bg-[var(--tp-border)]"
                    aria-hidden="true"
                  />
                  <span className="font-mono-typing text-xs font-bold tabular-nums text-[var(--tp-subtext)]/70">
                    {slotLabel}
                  </span>
                </div>

                <span className="min-w-0 truncate font-mono-typing text-xs text-[var(--tp-subtext)]/70">
                  open grid slot
                </span>

                <button
                  type="button"
                  onClick={() => void handleCopy('link', seatIndex)}
                  aria-label={`Copy invite link for grid slot ${slotLabel}`}
                  className="cursor-pointer rounded px-2 py-1 font-mono-typing text-[11px] uppercase tracking-[0.14em] text-[var(--tp-subtext)] transition-colors hover:text-[var(--tp-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)]"
                >
                  {copiedSlotIndex === seatIndex ? 'link copied' : '+ invite'}
                </button>
              </div>
            );
          }

          return (
            <div
              key={player.playerKey}
              className={`grid min-h-[56px] grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 px-2 py-3 sm:px-3 ${
                isSelf ? 'bg-[var(--tp-bg-subtle)]/75' : ''
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  style={{ backgroundColor: color.hex }}
                  className="h-5 w-[3px] rounded-[1px]"
                  aria-hidden="true"
                />
                <span className="font-mono-typing text-xs font-bold tabular-nums text-[var(--tp-text)]">
                  {slotLabel}
                </span>
              </div>

              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-semibold text-[var(--tp-text)] sm:text-[15px]">
                  {player.displayName}
                </span>
                {player.isHost && (
                  <Crown
                    className="h-3.5 w-3.5 shrink-0 text-[var(--tp-accent)]"
                    aria-label="Host"
                  />
                )}
                {isSelf && (
                  <span className="shrink-0 font-mono-typing text-[11px] font-semibold text-[var(--tp-text)]">
                    [you]
                  </span>
                )}
                <span className="hidden shrink-0 font-mono-typing text-[11px] text-[var(--tp-subtext)] sm:inline">
                  · {player.userId ? 'registered' : 'guest'}
                </span>
              </div>

              {player.isHost ? (
                <span className="inline-flex items-center gap-2 font-mono-typing text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--tp-text)]">
                  <span className="h-1.5 w-1.5 bg-[var(--tp-accent)]" aria-hidden="true" />
                  GRID HOST
                </span>
              ) : player.isReady ? (
                <span className="inline-flex items-center gap-2 font-mono-typing text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--tp-text)]">
                  <span className="h-1.5 w-1.5 bg-[var(--tp-accent)]" aria-hidden="true" />
                  READY
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 font-mono-typing text-[11px] uppercase tracking-[0.14em] text-[var(--tp-subtext)]">
                  <span
                    className="h-1.5 w-1.5 border border-[var(--tp-subtext)]"
                    aria-hidden="true"
                  />
                  NOT READY
                </span>
              )}
            </div>
          );
        })}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <p className="font-mono-typing text-xs text-[var(--tp-subtext)]">
          {launchStatusText}
        </p>

        <div className="flex items-center gap-3">
          {!isHost && selfPlayer && (
            <Button
              variant={selfPlayer.isReady ? 'secondary' : 'default'}
              size="lg"
              onClick={() => onToggleReady(!selfPlayer.isReady)}
            >
              {selfPlayer.isReady ? 'Stand Down' : 'Ready Up'}
            </Button>
          )}

          {isHost && (
            <Button disabled={!allReady} onClick={onStartRace} size="lg">
              <Play className="h-4 w-4" aria-hidden="true" />
              Start Race
            </Button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmLeaveOpen}
        title="Leave race room?"
        description="If you leave, your seat opens for another racer. If you are the host, host privileges transfer automatically."
        confirmLabel="Leave Room"
        cancelLabel="Stay"
        onConfirm={() => {
          setConfirmLeaveOpen(false);
          onLeaveRoom();
        }}
        onCancel={() => setConfirmLeaveOpen(false)}
      />
    </div>
  );
};

export default RaceLobby;
