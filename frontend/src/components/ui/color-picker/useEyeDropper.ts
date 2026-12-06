import { useCallback, useSyncExternalStore } from 'react';

type EyeDropperConstructor = new () => { open: () => Promise<{ sRGBHex: string }> };

const subscribeToNothing = () => () => undefined;

export const useEyeDropper = () => {
  const supported = useSyncExternalStore(
    subscribeToNothing,
    () => typeof window !== 'undefined' && 'EyeDropper' in window,
    () => false,
  );

  const pickColor = useCallback(async () => {
    const ctor = (window as unknown as { EyeDropper?: EyeDropperConstructor }).EyeDropper;
    if (!ctor) {
      return null;
    }
    try {
      const result = await new ctor().open();
      return result.sRGBHex;
    } catch {
      return null;
    }
  }, []);

  return { supported, pickColor };
};

