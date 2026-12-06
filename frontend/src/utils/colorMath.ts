export interface HsvaColor {
  h: number;
  s: number;
  v: number;
  a: number;
}

export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface HslColor {
  h: number;
  s: number;
  l: number;
}

export type ColorFormat = 'hex' | 'rgb' | 'hsl';

export const clampNumber = (value: number, min = 0, max = 100): number =>
  Math.min(max, Math.max(min, value));

export const roundNumber = (value: number, digits = 0): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

export const hsvaToRgba = ({ h: hue, s: saturation, v: brightness, a: alphaValue }: HsvaColor): RgbaColor => {
  const normalizedHue = (((hue % 360) + 360) % 360) / 60;
  const satRatio = saturation / 100;
  const valRatio = brightness / 100;
  const chroma = valRatio * satRatio;
  const secondary = chroma * (1 - Math.abs((normalizedHue % 2) - 1));
  const matchOffset = valRatio - chroma;
  const segmentIndex = Math.floor(normalizedHue) % 6;

  const segments: readonly (readonly [number, number, number])[] = [
    [chroma, secondary, 0],
    [secondary, chroma, 0],
    [0, chroma, secondary],
    [0, secondary, chroma],
    [secondary, 0, chroma],
    [chroma, 0, secondary],
  ];

  const [redPart, greenPart, bluePart] = segments[segmentIndex] ?? [chroma, secondary, 0];

  return {
    r: Math.round((redPart + matchOffset) * 255),
    g: Math.round((greenPart + matchOffset) * 255),
    b: Math.round((bluePart + matchOffset) * 255),
    a: alphaValue,
  };
};

export const rgbaToHsva = ({ r: red, g: green, b: blue, a: alphaValue }: RgbaColor): HsvaColor => {
  const redNorm = red / 255;
  const greenNorm = green / 255;
  const blueNorm = blue / 255;
  const maxChannel = Math.max(redNorm, greenNorm, blueNorm);
  const minChannel = Math.min(redNorm, greenNorm, blueNorm);
  const delta = maxChannel - minChannel;

  let hue = 0;
  if (delta !== 0) {
    if (maxChannel === redNorm) {
      hue = 60 * (((greenNorm - blueNorm) / delta) % 6);
    } else if (maxChannel === greenNorm) {
      hue = 60 * ((blueNorm - redNorm) / delta + 2);
    } else {
      hue = 60 * ((redNorm - greenNorm) / delta + 4);
    }
  }
  if (hue < 0) {
    hue += 360;
  }

  return {
    h: roundNumber(hue, 1),
    s: maxChannel === 0 ? 0 : roundNumber((delta / maxChannel) * 100, 1),
    v: roundNumber(maxChannel * 100, 1),
    a: alphaValue,
  };
};

export const hsvaToHsl = ({ h: hue, s: saturation, v: brightness }: HsvaColor): HslColor => {
  const valRatio = brightness / 100;
  const satRatio = saturation / 100;
  const lightness = valRatio * (1 - satRatio / 2);
  const hslSaturation =
    lightness === 0 || lightness === 1
      ? 0
      : (valRatio - lightness) / Math.min(lightness, 1 - lightness);

  return {
    h: Math.round(hue),
    s: Math.round(hslSaturation * 100),
    l: Math.round(lightness * 100),
  };
};

export const hslToHsva = (
  hue: number,
  saturation: number,
  lightness: number,
  alphaValue: number,
): HsvaColor => {
  const lightRatio = lightness / 100;
  const satRatio = saturation / 100;
  const brightness = lightRatio + satRatio * Math.min(lightRatio, 1 - lightRatio);

  return {
    h: ((hue % 360) + 360) % 360,
    s: brightness === 0 ? 0 : 2 * (1 - lightRatio / brightness) * 100,
    v: brightness * 100,
    a: alphaValue,
  };
};

const toTwoDigitHex = (channelValue: number): string =>
  Math.round(clampNumber(channelValue, 0, 255))
    .toString(16)
    .padStart(2, '0');

export const rgbaToHex = ({ r: red, g: green, b: blue, a: alphaValue }: RgbaColor, withAlpha = false): string => {
  const baseHex = `#${toTwoDigitHex(red)}${toTwoDigitHex(green)}${toTwoDigitHex(blue)}`;
  if (!withAlpha || alphaValue >= 1) {
    return baseHex;
  }
  return `${baseHex}${toTwoDigitHex(alphaValue * 255)}`;
};

/** Parses `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa` (with or without `#`). */
export const parseHexColor = (input: string): RgbaColor | null => {
  const stripped = input.trim().replace(/^#/, '');
  if (!/^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(stripped)) {
    return null;
  }
  const expanded =
    stripped.length <= 4
      ? stripped
          .split('')
          .map((digit) => `${digit}${digit}`)
          .join('')
      : stripped;

  return {
    r: Number.parseInt(expanded.slice(0, 2), 16),
    g: Number.parseInt(expanded.slice(2, 4), 16),
    b: Number.parseInt(expanded.slice(4, 6), 16),
    a: expanded.length === 8 ? Number.parseInt(expanded.slice(6, 8), 16) / 255 : 1,
  };
};

/** WCAG relative luminance check, used to select readable checkmarks over swatches. */
export const isLightColor = ({ r: red, g: green, b: blue }: RgbaColor): boolean => {
  const linearize = (channel: number): number => {
    const normalized = channel / 255;
    return normalized <= 0.03928
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  };

  const luminance =
    0.2126 * linearize(red) + 0.7152 * linearize(green) + 0.0722 * linearize(blue);
  return luminance > 0.45;
};

export const hsvaToCssString = (hsva: HsvaColor, withAlpha: boolean): string => {
  const { r: red, g: green, b: blue, a: alphaValue } = hsvaToRgba(hsva);
  return withAlpha
    ? `rgba(${red}, ${green}, ${blue}, ${roundNumber(alphaValue, 2)})`
    : `rgb(${red}, ${green}, ${blue})`;
};

