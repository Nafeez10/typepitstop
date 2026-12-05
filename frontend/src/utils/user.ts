export const getInitials = (displayName: string): string => {
  const trimmed = displayName.trim();
  if (!trimmed) {
    return 'TP';
  }
  const segments = trimmed.split(/[\s_-]+/).filter((part) => part.length > 0);
  if (segments.length >= 2) {
    const first = segments[0]?.[0] ?? 'T';
    const second = segments[1]?.[0] ?? 'P';
    return `${first}${second}`.toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
};

export const formatTypingDuration = (durationMs: number): string => {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
};

