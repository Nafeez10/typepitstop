import { useState } from 'react';
import { Check, Copy, Crown, LogOut, Play } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
  const [copiedInvite, setCopiedInvite] = useState(false);

  const selfPlayer = room.players.find((player) => player.playerKey === selfPlayerKey) ?? null;
  const isHost = Boolean(selfPlayer?.isHost);
  const allReady =
    room.players.length >= 2 &&
    room.players.every((player) => player.isHost || player.isReady);

  const handleCopyInvite = async () => {
    const inviteUrl = `${window.location.origin}/room/${room.roomCode}`;
    await navigator.clipboard.writeText(inviteUrl);
    setCopiedInvite(true);
    toast.success(`Invite link copied (${room.roomCode})`);
    window.setTimeout(() => setCopiedInvite(false), 2000);
  };

  return (
    <Card className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--tp-subtext)]">
            Pit Room • {room.mode} ({room.modeValue} words)
          </p>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="font-mono-typing text-3xl font-bold tracking-widest text-[var(--tp-accent)]">
              {room.roomCode}
            </h1>
            <Button variant="secondary" size="sm" onClick={handleCopyInvite}>
              {copiedInvite ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedInvite ? 'Copied' : 'Copy Invite'}
            </Button>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setConfirmLeaveOpen(true)}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Leave Room
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[0, 1, 2, 3].map((seatIndex) => {
          const player = room.players.find((candidate) => candidate.seatIndex === seatIndex);
          const color = getRacerColor(seatIndex);

          if (!player) {
            return (
              <div
                key={seatIndex}
                className="flex items-center justify-between rounded-lg border border-dashed border-[var(--tp-border)] bg-[var(--tp-bg)]/50 px-4 py-3 text-sm text-[var(--tp-subtext)]"
              >
                <span>Seat {seatIndex + 1} — Waiting for racer...</span>
              </div>
            );
          }

          return (
            <div
              key={player.playerKey}
              className="flex items-center justify-between rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span
                  style={{ backgroundColor: color.hex, color: '#111114' }}
                  className="flex h-8 w-8 items-center justify-center rounded-full font-mono-typing text-xs font-bold"
                >
                  {getInitials(player.displayName)}
                </span>
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--tp-text)]">
                    <span>{player.displayName}</span>
                    {player.playerKey === selfPlayerKey && (
                      <span className="rounded bg-[var(--tp-bg-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--tp-accent)]">
                        You
                      </span>
                    )}
                    {player.isHost && (
                      <Crown className="h-3.5 w-3.5 text-[var(--tp-accent)]" aria-label="Host" />
                    )}
                  </div>
                  <p className="text-xs text-[var(--tp-subtext)]">
                    {player.userId ? 'Verified racer' : 'Guest driver'}
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  player.isReady
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-[var(--tp-bg-subtle)] text-[var(--tp-subtext)]'
                }`}
              >
                {player.isHost ? 'Host' : player.isReady ? 'Ready' : 'Not Ready'}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--tp-border)] pt-4">
        <p className="text-xs text-[var(--tp-subtext)]">
          {room.players.length < 2
            ? 'Share the room code with at least 1 other racer (max 4 players).'
            : allReady
              ? 'All drivers ready. Host can start the race!'
              : 'Waiting for all drivers to click Ready.'}
        </p>

        <div className="flex items-center gap-3">
          {!isHost && selfPlayer && (
            <Button
              variant={selfPlayer.isReady ? 'secondary' : 'default'}
              onClick={() => onToggleReady(!selfPlayer.isReady)}
            >
              {selfPlayer.isReady ? 'Unready' : 'Ready Up'}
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
    </Card>
  );
};

export default RaceLobby;

