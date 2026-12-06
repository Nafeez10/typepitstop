import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  hsvaToRgba,
  parseHexColor,
  rgbaToHex,
  rgbaToHsva,
  type HsvaColor,
  type RgbaColor,
} from '@/utils/colorMath';
import { DEFAULT_COLOR_HEX } from './constants';
import type { ColorPickerPanelProps } from './types';

export const useColorState = ({
  value,
  defaultValue,
  onChange,
  alpha,
}: Pick<ColorPickerPanelProps, 'value' | 'defaultValue' | 'onChange' | 'alpha'>) => {
  const withAlpha = Boolean(alpha);

  const [hsva, setHsvaState] = useState<HsvaColor>(() => {
    const fallbackRgba = parseHexColor(DEFAULT_COLOR_HEX)!;
    const initialRgba = parseHexColor(value ?? defaultValue ?? DEFAULT_COLOR_HEX) ?? fallbackRgba;
    return rgbaToHsva(initialRgba);
  });

  const rgba = useMemo(() => hsvaToRgba(hsva), [hsva]);
  const hex = useMemo(() => rgbaToHex(rgba, withAlpha), [rgba, withAlpha]);

  useEffect(() => {
    if (value === undefined) {
      return;
    }
    const parsedExternal = parseHexColor(value);
    if (!parsedExternal) {
      return;
    }
    const normalizedExternal = rgbaToHex(parsedExternal, withAlpha).toLowerCase();
    if (normalizedExternal === hex.toLowerCase()) {
      return;
    }
    setHsvaState((previous) => {
      const converted = rgbaToHsva(parsedExternal);
      return {
        ...converted,
        h: converted.s === 0 || converted.v === 0 ? previous.h : converted.h,
      };
    });
  }, [value, hex, withAlpha]);

  const commitHsva = useCallback(
    (nextHsva: HsvaColor) => {
      setHsvaState(nextHsva);
      onChange?.(rgbaToHex(hsvaToRgba(nextHsva), withAlpha));
    },
    [onChange, withAlpha],
  );

  const updateHsva = useCallback(
    (patch: Partial<HsvaColor>) => {
      commitHsva({ ...hsva, ...patch });
    },
    [commitHsva, hsva],
  );

  const setFromRgba = useCallback(
    (nextRgba: RgbaColor) => {
      const converted = rgbaToHsva(nextRgba);
      commitHsva({
        ...converted,
        h: converted.s === 0 || converted.v === 0 ? hsva.h : converted.h,
      });
    },
    [commitHsva, hsva.h],
  );

  return { hsva, rgba, hex, withAlpha, updateHsva, setFromRgba };
};

