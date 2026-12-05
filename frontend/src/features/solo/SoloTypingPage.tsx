import { useCallback, useEffect, useRef, useState } from 'react';
import { TypingAPI } from '@/api/routes/TypingAPI';
import ModeConfigBar from '@/components/typing/ModeConfigBar';
import TestResultsPanel from '@/components/typing/TestResultsPanel';
import TypingArena from '@/components/typing/TypingArena';
import { useAuth } from '@/context/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useTypingEngine, type TypingFinishSnapshot } from '@/hooks/useTypingEngine';

const SoloTypingPage = () => {
  const { isAuthenticated } = useAuth();
  const { setTypingActive } = usePreferences();
  const [mode, setMode] = useState<'time' | 'words' | 'quote'>('words');
  const [modeValue, setModeValue] = useState<number>(25);
  const [punctuation, setPunctuation] = useState(false);
  const [numbers, setNumbers] = useState(false);
  const [words, setWords] = useState<string[]>([]);
  const [isLoadingPassage, setIsLoadingPassage] = useState(true);
  const [isSavingResult, setIsSavingResult] = useState(false);
  const [isPersonalBest, setIsPersonalBest] = useState(false);
  const passageTokenRef = useRef<string | null>(null);

  const loadNewPassage = useCallback(async () => {
    setIsLoadingPassage(true);
    setIsPersonalBest(false);
    try {
      const response = await TypingAPI.fetchPassage({
        mode,
        modeValue,
        punctuation,
        numbers,
      });
      passageTokenRef.current = response.passageToken;
      setWords(response.words);
    } finally {
      setIsLoadingPassage(false);
    }
  }, [mode, modeValue, numbers, punctuation]);

  useEffect(() => {
    void loadNewPassage();
  }, [loadNewPassage]);

  const handleFinish = useCallback(
    async (summary: TypingFinishSnapshot) => {
      const token = passageTokenRef.current;
      if (!isAuthenticated || !token) {
        return;
      }
      passageTokenRef.current = null;
      setIsSavingResult(true);
      try {
        const response = await TypingAPI.submitSoloResult({
          passageToken: token,
          charCorrect: summary.correctChars,
          charIncorrect: summary.incorrectChars,
          charExtra: summary.extraChars,
          charMissed: summary.missedChars,
          durationMs: summary.durationMs,
          wpmTimeline: summary.wpmTimeline,
        });
        setIsPersonalBest(response.result.isPersonalBest);
      } finally {
        setIsSavingResult(false);
      }
    },
    [isAuthenticated],
  );

  const engine = useTypingEngine({
    words,
    mode,
    modeValue,
    disabled: isLoadingPassage,
    onFinish: handleFinish,
  });

  useEffect(() => {
    setTypingActive(engine.status === 'running');
    return () => setTypingActive(false);
  }, [engine.status, setTypingActive]);

  const handleRestart = useCallback(() => {
    engine.reset();
    void loadNewPassage();
  }, [engine, loadNewPassage]);

  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col items-center px-6 py-2 sm:px-12">
      <div className="pt-2 pb-4">
        <ModeConfigBar
          mode={mode}
          modeValue={modeValue}
          punctuation={punctuation}
          numbers={numbers}
          onModeChange={(nextMode, defaultValue) => {
            setMode(nextMode);
            setModeValue(defaultValue);
          }}
          onModeValueChange={(nextValue) => setModeValue(nextValue)}
          onTogglePunctuation={() => setPunctuation((previous) => !previous)}
          onToggleNumbers={() => setNumbers((previous) => !previous)}
        />
      </div>

      <div className="flex w-full flex-1 flex-col items-center justify-center pb-8">
        {engine.status === 'finished' && engine.finalSummary ? (
          <TestResultsPanel
            summary={engine.finalSummary}
            mode={mode}
            modeValue={modeValue}
            isPersonalBest={isPersonalBest}
            isAuthenticated={isAuthenticated}
            isSaving={isSavingResult}
            onRestart={handleRestart}
          />
        ) : (
          <TypingArena
            words={words}
            currentWordIndex={engine.currentWordIndex}
            currentInput={engine.currentInput}
            typedWords={engine.typedWords}
            status={engine.status}
            disabled={isLoadingPassage}
            subtitleLabel={punctuation || numbers ? 'english +' : 'english'}
            onInputChange={engine.handleInputChange}
            onKeyDown={engine.handleKeyDown}
            onCompositionStart={engine.handleCompositionStart}
            onCompositionEnd={engine.handleCompositionEnd}
            onRestart={handleRestart}
          />
        )}
      </div>
    </main>
  );
};

export default SoloTypingPage;
