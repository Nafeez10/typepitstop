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
  X,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { RacesAPI } from '@/api/routes/RacesAPI';
import { Input } from '@/components/ui/input';
import InputContainer from '@/components/ui/InputContainer';
import {
  LoadingButton,
  submitWithValidation,
  useAsyncAction,
} from '@/components/ui/loading-button';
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
      throw error;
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
      throw error;
    }
  };

  const joinRoomAction = useAsyncAction({
    action: () => submitWithValidation(joinForm.handleSubmit, handleJoinRoom),
  });

  const handleUpdateGuestName = async (values: GuestDisplayNameFormValues) => {
    await updateGuestDisplayName(values.displayName);
    setIsEditingGuestName(false);
    toast.success('Guest nickname updated');
  };

  const descriptorParts = [
    `${wordCount} ${raceMode === 'words' ? 'words' : 'word quote'}`,
    punctuation || numbers ? 'english +' : 'standard english',
    'max 4 racers',
  ];

  return (
    <main className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col justify-center gap-10 px-6 py-8 sm:px-12">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--tp-border)] pb-5">
        <div>
          <h1 className="font-display flex items-center gap-2.5 text-2xl font-semibold tracking-tight text-[var(--tp-text)] sm:text-3xl">
            <Flag className="h-5 w-5 text-[var(--tp-accent)]" aria-hidden="true" />
            Pit Race Arena
          </h1>
          <p className="mt-1 text-xs text-[var(--tp-subtext)] sm:text-sm">
            Real-time 4-player sprints with synchronized starts and live race telemetry.
          </p>
        </div>

        {isAuthenticated ? (
          <div className="inline-flex items-center gap-2 font-mono-typing text-xs">
            <span className="h-1.5 w-1.5 bg-[var(--tp-accent)]" aria-hidden="true" />
            <span className="text-[var(--tp-subtext)]">racer //</span>
            <strong className="text-[var(--tp-text)]">{displayName}</strong>
          </div>
        ) : isEditingGuestName ? (
          <form
            noValidate
            onSubmit={guestForm.handleSubmit(handleUpdateGuestName)}
            className="flex flex-col items-start gap-1 sm:items-end"
          >
            <div className="inline-flex items-center gap-2 font-mono-typing text-xs">
              <span className="text-[var(--tp-subtext)]">guest //</span>
              <label htmlFor="guest-display-name" className="sr-only">
                Guest Nickname
              </label>
              <input
                id="guest-display-name"
                type="text"
                autoFocus
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-invalid={Boolean(guestForm.formState.errors.displayName)}
                aria-describedby={
                  guestForm.formState.errors.displayName ? guestNameErrorId : undefined
                }
                className="h-8 w-36 rounded-md border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] px-2.5 font-mono-typing text-xs font-semibold text-[var(--tp-text)] placeholder:text-[var(--tp-subtext)] transition-colors focus-visible:border-[var(--tp-accent)] focus-visible:outline-none aria-[invalid=true]:border-[var(--tp-error)] sm:w-40"
                {...guestForm.register('displayName')}
              />
              <button
                type="submit"
                disabled={guestForm.formState.isSubmitting}
                aria-label="Save guest nickname"
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] px-2.5 font-mono-typing text-[11px] font-semibold text-[var(--tp-accent)] transition-colors hover:border-[var(--tp-accent)] focus-visible:border-[var(--tp-accent)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                save
              </button>
              <button
                type="button"
                onClick={() => {
                  guestForm.reset({ displayName });
                  setIsEditingGuestName(false);
                }}
                aria-label="Cancel editing nickname"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--tp-subtext)] transition-colors hover:bg-[var(--tp-bg-subtle)] hover:text-[var(--tp-text)] focus-visible:outline-1 focus-visible:outline-[var(--tp-accent)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            {guestForm.formState.errors.displayName?.message && (
              <span
                id={guestNameErrorId}
                role="alert"
                className="text-xs font-medium text-[var(--tp-error)]"
              >
                {guestForm.formState.errors.displayName.message}
              </span>
            )}
          </form>
        ) : (
          <div className="inline-flex items-center gap-2.5 font-mono-typing text-xs">
            <span className="text-[var(--tp-subtext)]">guest //</span>
            <strong className="text-[var(--tp-text)]">{displayName}</strong>
            <button
              type="button"
              onClick={() => setIsEditingGuestName(true)}
              aria-label="Edit guest nickname"
              className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-[var(--tp-subtext)] transition-colors hover:text-[var(--tp-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)]"
            >
              <Pencil className="h-3 w-3" aria-hidden="true" />
              rename
            </button>
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:gap-10">
        {/* Zone 01: Create Room (Flat Monkeytype Bar) */}
        <section aria-labelledby="host-race-heading" className="flex flex-col justify-between gap-7">
          <div className="space-y-5">
            <div className="space-y-1">
              <p
                id="host-race-heading"
                className="font-mono-typing text-[11px] uppercase tracking-[0.16em] text-[var(--tp-subtext)]"
              >
                01 // CREATE ROOM
              </p>
              <p className="text-sm text-[var(--tp-text)]">
                Configure passage parameters and open a 4-player race room.
              </p>
            </div>

            <div className="inline-flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-[var(--tp-bg-subtle)] px-4 py-2.5 text-xs font-medium">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRaceMode('words')}
                  aria-pressed={raceMode === 'words'}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-2 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)] ${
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
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-2 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)] ${
                    raceMode === 'quote'
                      ? 'font-semibold text-[var(--tp-accent)]'
                      : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
                  }`}
                >
                  <Quote className="h-3.5 w-3.5" aria-hidden="true" />
                  quote
                </button>
              </div>

              <span className="hidden h-4 w-px bg-[var(--tp-border)] sm:block" aria-hidden="true" />

              <div className="flex items-center gap-1 font-mono-typing">
                {[15, 25, 50, 100].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setWordCount(count)}
                    aria-pressed={wordCount === count}
                    className={`cursor-pointer rounded px-2 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)] ${
                      wordCount === count
                        ? 'font-bold text-[var(--tp-accent)]'
                        : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>

              <span className="hidden h-4 w-px bg-[var(--tp-border)] sm:block" aria-hidden="true" />

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPunctuation((previous) => !previous)}
                  aria-pressed={punctuation}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)] ${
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
                  className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)] ${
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

          <div>
            <LoadingButton
              onAction={handleCreateRoom}
              variant="primary"
              size="lg"
              idleIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              pendingLabel="Creating Room..."
              successLabel="Room Created"
              errorLabel="Try again"
            >
              Create Room
            </LoadingButton>
          </div>
        </section>

        {/* Zone 02: Join Room by Code */}
        <section
          aria-labelledby="join-race-heading"
          className="flex flex-col justify-between gap-6 border-t border-[var(--tp-border)] pt-7 lg:border-t-0 lg:border-l lg:pl-10 lg:pt-0"
        >
          <div className="space-y-1">
            <p
              id="join-race-heading"
              className="font-mono-typing text-[11px] uppercase tracking-[0.16em] text-[var(--tp-subtext)]"
            >
              02 // JOIN ROOM
            </p>
            <p className="text-sm text-[var(--tp-text)]">
              Enter a 6-character code from a host to join their room.
            </p>
          </div>

          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              joinRoomAction.run();
            }}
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
                maxLength={6}
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                placeholder="PIT7X9"
                className="h-12 rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] px-4 text-center font-mono-typing text-xl font-bold uppercase tracking-[0.35em] placeholder:text-[var(--tp-subtext)]/55 focus-visible:border-[var(--tp-accent)] focus-visible:ring-0 focus-visible:outline-none aria-[invalid=true]:border-[var(--tp-error)] focus-visible:aria-[invalid=true]:border-[var(--tp-error)] focus-visible:aria-[invalid=true]:ring-0"
                aria-invalid={Boolean(joinForm.formState.errors.roomCode)}
                aria-describedby={joinForm.formState.errors.roomCode ? roomCodeErrorId : undefined}
                {...joinForm.register('roomCode')}
              />
            </InputContainer>

            <LoadingButton
              type="submit"
              status={joinRoomAction.status}
              variant="secondary"
              size="lg"
              className="w-full"
              idleIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              pendingLabel="Joining..."
              successLabel="Joined"
              errorLabel="Try again"
            >
              Join Room
            </LoadingButton>
          </form>
        </section>
      </div>
    </main>
  );
};

export default RaceHubPage;
