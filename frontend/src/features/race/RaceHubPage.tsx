import { useId, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  AtSign,
  Check,
  Flag,
  Hash,
  Pencil,
  Plus,
  Quote,
  Type,
  Users,
  X,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { RacesAPI } from '@/api/routes/RacesAPI';
import { Button } from '@/components/ui/button';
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
  const [isEditingGuestName, setIsEditingGuestName] = useState(false);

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
    } catch (error) {
      toast.error(extractErrorMessage(error));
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
    setIsEditingGuestName(false);
    toast.success('Guest nickname updated');
  };

  const descriptorParts = [
    `${wordCount} ${raceMode === 'words' ? 'words' : 'word quote'}`,
    punctuation || numbers ? 'english +' : 'standard english',
    'up to 4 racers',
  ];

  return (
    <main className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col justify-center gap-8 px-6 py-8 sm:px-12">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--tp-border)]/70 pb-5">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[var(--tp-text)] sm:text-3xl">
            <Flag className="h-6 w-6 text-[var(--tp-accent)]" aria-hidden="true" />
            Pit Race Arena
          </h1>
          <p className="mt-1 text-sm text-[var(--tp-subtext)]">
            Real-time 4-player sprints with live progress markers and synchronized starts.
          </p>
        </div>

        {isAuthenticated ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] px-3.5 py-1.5 text-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
            <span className="text-[var(--tp-subtext)]">Racing as</span>
            <strong className="font-mono-typing text-[var(--tp-text)]">{displayName}</strong>
          </div>
        ) : isEditingGuestName ? (
          <form
            noValidate
            onSubmit={guestForm.handleSubmit(handleUpdateGuestName)}
            className="flex flex-wrap items-start gap-2"
          >
            <InputContainer
              htmlFor="guest-display-name"
              label="Guest Nickname"
              errorMessage={guestForm.formState.errors.displayName?.message}
              errorId={guestNameErrorId}
            >
              <Input
                id="guest-display-name"
                type="text"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="h-9 w-44 font-mono-typing text-xs"
                aria-invalid={Boolean(guestForm.formState.errors.displayName)}
                aria-describedby={guestForm.formState.errors.displayName ? guestNameErrorId : undefined}
                {...guestForm.register('displayName')}
              />
            </InputContainer>
            <div className="mt-7 flex items-center gap-1.5">
              <Button
                type="submit"
                size="sm"
                disabled={guestForm.formState.isSubmitting}
                aria-label="Save guest nickname"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Save
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  guestForm.reset({ displayName });
                  setIsEditingGuestName(false);
                }}
                aria-label="Cancel editing nickname"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </form>
        ) : (
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] px-3.5 py-1.5 text-xs">
            <span className="text-[var(--tp-subtext)]">Guest</span>
            <strong className="font-mono-typing text-[var(--tp-text)]">{displayName}</strong>
            <button
              type="button"
              onClick={() => setIsEditingGuestName(true)}
              aria-label="Edit guest nickname"
              className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-[var(--tp-subtext)] transition-colors hover:text-[var(--tp-accent)]"
            >
              <Pencil className="h-3 w-3" aria-hidden="true" />
              Rename
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        {/* Host Room Panel */}
        <section
          aria-labelledby="host-race-heading"
          className="flex flex-col justify-between gap-6 rounded-2xl border border-[var(--tp-border)]/80 bg-[var(--tp-bg-subtle)]/55 p-6 sm:p-7"
        >
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="host-race-heading"
                  className="flex items-center gap-2 text-lg font-bold text-[var(--tp-text)]"
                >
                  <Plus className="h-4 w-4 text-[var(--tp-accent)]" aria-hidden="true" />
                  Host a Pit Room
                </h2>
                <p className="mt-0.5 text-xs text-[var(--tp-subtext)]">
                  Configure the passage and share the room code or link with opponents.
                </p>
              </div>
            </div>

            {/* Monkeytype-style segmented configuration pills */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium">
              <div className="flex items-center gap-1 rounded-lg bg-[var(--tp-bg)] px-2.5 py-1.5">
                <button
                  type="button"
                  onClick={() => setRaceMode('words')}
                  aria-pressed={raceMode === 'words'}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-2 py-0.5 transition-colors ${
                    raceMode === 'words'
                      ? 'font-semibold text-[var(--tp-accent)]'
                      : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
                  }`}
                >
                  <Type className="h-3.5 w-3.5" aria-hidden="true" />
                  words
                </button>
                <button
                  type="button"
                  onClick={() => setRaceMode('quote')}
                  aria-pressed={raceMode === 'quote'}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-2 py-0.5 transition-colors ${
                    raceMode === 'quote'
                      ? 'font-semibold text-[var(--tp-accent)]'
                      : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
                  }`}
                >
                  <Quote className="h-3.5 w-3.5" aria-hidden="true" />
                  quote
                </button>
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-[var(--tp-bg)] px-2.5 py-1.5 font-mono-typing">
                {[15, 25, 50, 100].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setWordCount(count)}
                    aria-pressed={wordCount === count}
                    className={`cursor-pointer rounded px-2 py-0.5 transition-colors ${
                      wordCount === count
                        ? 'font-bold text-[var(--tp-accent)]'
                        : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-[var(--tp-bg)] px-2.5 py-1.5">
                <button
                  type="button"
                  onClick={() => setPunctuation((previous) => !previous)}
                  aria-pressed={punctuation}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 transition-colors ${
                    punctuation
                      ? 'font-semibold text-[var(--tp-accent)]'
                      : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
                  }`}
                >
                  <AtSign className="h-3.5 w-3.5" aria-hidden="true" />
                  punctuation
                </button>
                <button
                  type="button"
                  onClick={() => setNumbers((previous) => !previous)}
                  aria-pressed={numbers}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 transition-colors ${
                    numbers
                      ? 'font-semibold text-[var(--tp-accent)]'
                      : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
                  }`}
                >
                  <Hash className="h-3.5 w-3.5" aria-hidden="true" />
                  numbers
                </button>
              </div>
            </div>

            <p className="font-mono-typing text-xs text-[var(--tp-subtext)]">
              {descriptorParts.join(' · ')}
            </p>
          </div>

          <Button onClick={handleCreateRoom} disabled={isCreating} className="w-full sm:w-auto" size="lg">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {isCreating ? 'Creating Pit Room...' : 'Create Room'}
          </Button>
        </section>

        {/* Join Room Panel */}
        <section
          aria-labelledby="join-race-heading"
          className="flex flex-col justify-between gap-6 rounded-2xl border border-[var(--tp-border)]/80 bg-[var(--tp-bg-subtle)]/55 p-6 sm:p-7"
        >
          <div>
            <h2
              id="join-race-heading"
              className="flex items-center gap-2 text-lg font-bold text-[var(--tp-text)]"
            >
              <Users className="h-4 w-4 text-[var(--tp-accent)]" aria-hidden="true" />
              Join via Room Code
            </h2>
            <p className="mt-0.5 text-xs text-[var(--tp-subtext)]">
              Enter a 6-character code or open a shared invite link directly.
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
                placeholder="PIT7X9"
                className="h-12 bg-[var(--tp-bg)] text-center font-mono-typing text-lg uppercase tracking-[0.3em]"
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
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>
        </section>
      </div>
    </main>
  );
};

export default RaceHubPage;
