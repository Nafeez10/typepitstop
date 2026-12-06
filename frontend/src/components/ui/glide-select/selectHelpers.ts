import type { GlideSelectOption, GlideSelectPlacement } from './types';

export const normalizeOption = (option: string | GlideSelectOption): GlideSelectOption =>
  typeof option === 'string' ? { value: option, label: option, textValue: option } : option;

export const getOptionText = (option: GlideSelectOption): string => {
  if (option.textValue) {
    return option.textValue;
  }
  return typeof option.label === 'string' ? option.label : option.value;
};

export const findTypeaheadIndex = (
  items: readonly GlideSelectOption[],
  fromIndex: number,
  character: string,
): number => {
  const loweredChar = character.toLowerCase();
  const totalCount = items.length;
  if (totalCount === 0) {
    return fromIndex;
  }

  for (let offset = 1; offset <= totalCount; offset += 1) {
    const candidateIndex = (fromIndex + offset) % totalCount;
    const candidate = items[candidateIndex];
    if (candidate && getOptionText(candidate).toLowerCase().startsWith(loweredChar)) {
      return candidateIndex;
    }
  }
  return fromIndex;
};

export const resolveMenuSide = (
  triggerRect: DOMRect,
  menuHeight: number,
  placement: GlideSelectPlacement,
  menuGapPx: number,
): GlideSelectPlacement => {
  const neededSpace = menuHeight + menuGapPx;
  if (placement === 'bottom' && triggerRect.bottom + neededSpace > window.innerHeight) {
    return 'top';
  }
  if (placement === 'top' && triggerRect.top - neededSpace < 0) {
    return 'bottom';
  }
  return placement;
};

