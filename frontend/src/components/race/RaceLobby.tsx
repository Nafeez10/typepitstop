import { useState } from 'react';
import { Check, Copy, Crown, Link2, LogOut, Play } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import ConfirmDialog from '@/components/ui/confirm-dialog';
import { getRacerColor } from '@/constants/race';
import type { RaceRoomState } from '@/types';
import { getInitials } from '@/utils/user';

interface Props {
  room: RaceRoomState;
  selfPlayerKey: string | null;
  onToggleReady: (nextReady: boolean) => void;
  onStartRace: () => void;
  onLeaveRoom: () => void;
}

const RaceLobby = ({
  room,
  selfPlayerKey,
  onToggleReady,
  onStartRace,
  onLeaveRoom,
}: Props) => {
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [copiedMode, setCopiedMode] = useState<'code' | 'link' | null>(null);

  const selfPlayer = room.players.find((player) => player.playerKey === selfPlayerKey) ?? null;
  const isHost = Boolean(selfPlayer?.isHost);
  const allReady =
    room.players.length >= 2 &&
    room.players.every((player) => player.isHost || player.isReady);

  const handleCopy = async (kind: 'code' | 'link') => {
    const clipboardValue =
      kind === 'code'
        ? room.roomCode
        : `${window.location.origin}/room/${room.roomCode}`;
    await navigator.clipboard.writeText(clipboardValue);
    setCopiedMode(kind);
    toast.success(
      kind === 'code'
        ? `Room code ${room.roomCode} copied`
        : `Invite URL copied (${room.roomCode})`,
    );
    window.setTimeout(() => setCopiedMode(null), 2000);
  };

  return (
    <div className="w-full space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--tp-border)]/80 bg-[var(--tp-bg-subtle)]/60 p-6">
        <div className="space-y-1.5">
          <p className="font-mono-typing text-xs uppercase tracking-wider text-[var(--tp-subtext)]">
            Starting Grid · {room.mode} ({room.modeValue} words) · {room.players.length}/4 racers
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono-typing text-3xl font-bold tracking-[0.22em] text-[var(--tp-accent)] sm:text-4xl">
              {room.roomCode}
            </h1>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => void handleCopy('code')}>
                {copiedMode === 'code' ? (
                  <Check className="h-3.5 w-3.5 text-[var(--tp-accent)]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedMode === 'code' ? 'Code Copied' : 'Copy Code'}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => void handleCopy('link')}>
                {copiedMode === 'link' ? (
                  <Check className="h-3.5 w-3.5 text-[var(--tp-accent)]" />
                ) : (
                  <Link2 className="h-3.5 w-3.5" />
                )}
                {copiedMode === 'link' ? 'Link Copied' : 'Copy Invite Link'}
              </Button>
            </div>
          </div>
        </div>

        <Button variant="ghost" size="sm" onClick={() => setConfirmLeaveOpen(true)}>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Leave Room
        </Button>
      </section>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {[0, 1, 2, 3].map((seatIndex) => {
          const player = room.players.find((candidate) => candidate.seatIndex === seatIndex);
          const color = getRacerColor(seatIndex);

          if (!player) {
            return (
              <div
                key={seatIndex}
                className="flex items-center justify-between rounded-xl border border-dashed border-[var(--tp-border)]/70 px-4 py-4 font-mono-typing text-xs text-[var(--tp-subtext)]"
              >
                <span>Seat {seatIndex + 1} · Waiting for racer...</span>
              </div>
            );
          }

          return (
            <div
              key={player.playerKey}
              style={{ borderLeftColor: color.hex }}
              className="flex items-center justify-between rounded-xl border border-[var(--tp-border)]/80 border-l-4 bg-[var(--tp-bg-subtle)]/55 px-4 py-3.5"
            >
              <div className="flex items-center gap-3">
                <span
                  style={{ backgroundColor: color.hex, color: '#111114' }}
                  className="flex h-9 w-9 items-center justify-center rounded-full font-mono-typing text-xs font-bold"
                >
                  {getInitials(player.displayName)}
                </span>
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--tp-text)]">
                    <span>{player.displayName}</span>
                    {player.playerKey === selfPlayerKey && (
                      <span className="rounded bg-[var(--tp-bg)] px-1.5 py-0.5 font-mono-typing text-[10px] text-[var(--tp-accent)]">
                        You
                      </span>
                    )}
                    {player.isHost && (
                      <Crown className="h-3.5 w-3.5 text-[var(--tp-accent)]" aria-label="Host" />
                    )}
                  </div>
                  <p className="text-xs text-[var(--tp-subtext)]">
                    {player.userId ? 'Registered racer' : 'Guest racer'}
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                  player.isReady || player.isHost
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-[var(--tp-bg)] text-[var(--tp-subtext)]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    player.isReady || player.isHost ? 'bg-emerald-400' : 'bg-[var(--tp-subtext)]'
                  }`}
                  aria-hidden="true"
                />
                {player.isHost ? 'Host' : player.isReady ? 'Ready' : 'Waiting'}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--tp-border)]/70 pt-5">
        <p className="font-mono-typing text-xs text-[var(--tp-subtext)]">
          {room.players.length < 2
            ? 'Share the room code or invite link with at least 1 other racer (max 4).'
            : allReady
              ? 'All racers ready. Host can launch the countdown.'
              : 'Waiting for all racers to mark Ready.'}
        </p>

        <div className="flex items-center gap-3">
          {!isHost && selfPlayer && (
            <Button
              variant={selfPlayer.isReady ? 'secondary' : 'default'}
              size="lg"
              onClick={() => onToggleReady(!selfPlayer.isReady)}
            >
              {selfPlayer.isReady ? 'Cancel Ready' : 'Ready Up'}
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
