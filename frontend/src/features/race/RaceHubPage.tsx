import { useId, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Flag, Plus, Users } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { RacesAPI } from '@/api/routes/RacesAPI';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import InputContainer from '@/components/ui/InputContainer';
import { useAuth } from '@/context/AuthContext';
import {
  guestDisplayNameSchema,
  joinRoomSchema,
  type GuestDisplayNameFormValues,
  type JoinRoomFormValues,
} from '@/schemas/room';
import type { RaceMode } from '@/types';
import { extractErrorMessage } from '@/utils/error';

const RaceHubPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, displayName, updateGuestDisplayName } = useAuth();
  const [raceMode, setRaceMode] = useState<RaceMode>('words');
  const [wordCount, setWordCount] = useState<number>(25);
  const [punctuation, setPunctuation] = useState(false);
  const [numbers, setNumbers] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const roomCodeErrorId = useId();
  const guestNameErrorId = useId();

  const joinForm = useForm<JoinRoomFormValues>({
    resolver: zodResolver(joinRoomSchema),
    mode: 'onTouched',
  });

  const guestForm = useForm<GuestDisplayNameFormValues>({
    resolver: zodResolver(guestDisplayNameSchema),
    mode: 'onTouched',
    values: { displayName },
  });

  const handleCreateRoom = async () => {
    setIsCreating(true);
    try {
      const response = await RacesAPI.createRoom({
        mode: raceMode,
        modeValue: wordCount,
        punctuation,
        numbers,
      });
      toast.success(`Room ${response.room.roomCode} created`);
      navigate(`/room/${response.room.roomCode}`);
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinRoom = async (values: JoinRoomFormValues) => {
    const normalizedCode = values.roomCode.trim().toUpperCase();
    try {
      await RacesAPI.getRoom(normalizedCode);
      navigate(`/room/${normalizedCode}`);
    } catch (error) {
      const message = extractErrorMessage(error);
      joinForm.setError('roomCode', { message });
      toast.error(message);
    }
  };

  const handleUpdateGuestName = async (values: GuestDisplayNameFormValues) => {
    await updateGuestDisplayName(values.displayName);
    toast.success('Guest driver name updated');
  };

  return (
    <main className="mx-auto w-full max-w-[1160px] space-y-8 px-6 py-8 sm:px-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-bold text-[var(--tp-text)]">
            <Flag className="h-7 w-7 text-[var(--tp-accent)]" aria-hidden="true" />
            Pit Race Arena
          </h1>
          <p className="mt-1 text-sm text-[var(--tp-subtext)]">
            Create or join a 4-player live race room as a registered driver or guest cookie session.
          </p>
        </div>
      </div>

      {!isAuthenticated && (
        <Card className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--tp-text)]">Guest Driver Identity</h2>
            <p className="text-xs text-[var(--tp-subtext)]">
              Identified via HttpOnly session cookie. Clearing browser cookies starts a new guest profile.
            </p>
          </div>
          <form
            noValidate
            onSubmit={guestForm.handleSubmit(handleUpdateGuestName)}
            className="flex items-start gap-2"
          >
            <InputContainer
              htmlFor="guest-display-name"
              label="Nickname"
              errorMessage={guestForm.formState.errors.displayName?.message}
              errorId={guestNameErrorId}
            >
              <Input
                id="guest-display-name"
                type="text"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-invalid={Boolean(guestForm.formState.errors.displayName)}
                aria-describedby={guestForm.formState.errors.displayName ? guestNameErrorId : undefined}
                {...guestForm.register('displayName')}
              />
            </InputContainer>
            <Button
              type="submit"
              variant="secondary"
              disabled={guestForm.formState.isSubmitting}
              className="mt-7"
            >
              Save
            </Button>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="space-y-5">
          <div className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-[var(--tp-accent)]" aria-hidden="true" />
            <h2 className="text-xl font-bold text-[var(--tp-text)]">Create a Race Room</h2>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <p className="mb-2 text-xs uppercase tracking-wider text-[var(--tp-subtext)]">
                Passage Type
              </p>
              <div className="flex gap-2">
                {(['words', 'quote'] as const).map((modeOption) => (
                  <Button
                    key={modeOption}
                    variant={raceMode === modeOption ? 'default' : 'secondary'}
                    size="sm"
                    onClick={() => setRaceMode(modeOption)}
                  >
                    {modeOption}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs uppercase tracking-wider text-[var(--tp-subtext)]">
                Length ({raceMode === 'words' ? 'words' : 'quote target'})
              </p>
              <div className="flex flex-wrap gap-2">
                {[15, 25, 50, 100].map((count) => (
                  <Button
                    key={count}
                    variant={wordCount === count ? 'default' : 'secondary'}
                    size="sm"
                    onClick={() => setWordCount(count)}
                  >
                    {count}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                variant={punctuation ? 'default' : 'secondary'}
                size="sm"
                onClick={() => setPunctuation((previous) => !previous)}
              >
                Punctuation
              </Button>
              <Button
                variant={numbers ? 'default' : 'secondary'}
                size="sm"
                onClick={() => setNumbers((previous) => !previous)}
              >
                Numbers
              </Button>
            </div>
          </div>

          <Button onClick={handleCreateRoom} disabled={isCreating} className="w-full" size="lg">
            {isCreating ? 'Creating Pit Room...' : 'Create Room (Max 4 Players)'}
          </Button>
        </Card>

        <Card className="flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[var(--tp-accent)]" aria-hidden="true" />
              <h2 className="text-xl font-bold text-[var(--tp-text)]">Join Existing Room</h2>
            </div>
            <p className="mt-1 text-sm text-[var(--tp-subtext)]">
              Enter a 6-character code shared by a room host to enter the starting grid.
            </p>
          </div>

          <form
            noValidate
            onSubmit={joinForm.handleSubmit(handleJoinRoom)}
            className="space-y-4"
          >
            <InputContainer
              htmlFor="join-room-code"
              label="Room Code"
              required
              errorMessage={joinForm.formState.errors.roomCode?.message}
              errorId={roomCodeErrorId}
            >
              <Input
                id="join-room-code"
                type="text"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                placeholder="e.g. PIT7X9"
                className="font-mono-typing uppercase tracking-widest"
                aria-invalid={Boolean(joinForm.formState.errors.roomCode)}
                aria-describedby={joinForm.formState.errors.roomCode ? roomCodeErrorId : undefined}
                {...joinForm.register('roomCode')}
              />
            </InputContainer>

            <Button
              type="submit"
              variant="secondary"
              disabled={joinForm.formState.isSubmitting}
              className="w-full"
              size="lg"
            >
              {joinForm.formState.isSubmitting ? 'Joining...' : 'Join Pit Room'}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
};

export default RaceHubPage;

