const IPV4_PATTERN = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

const isPrivateOrLoopbackHostname = (rawHostname: string): boolean => {
  const hostname = rawHostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
    return true;
  }
  if (hostname.endsWith('.local') && !hostname.includes('..')) {
    return true;
  }

  const ipv4Match = IPV4_PATTERN.exec(hostname);
  if (!ipv4Match) {
    return false;
  }

  const octets = ipv4Match.slice(1, 5).map((segment) => Number(segment));
  if (octets.some((octet) => Number.isNaN(octet) || octet < 0 || octet > 255)) {
    return false;
  }

  const firstOctet = octets[0]!;
  const secondOctet = octets[1]!;

  if (firstOctet === 10 || firstOctet === 127) {
    return true;
  }
  if (firstOctet === 192 && secondOctet === 168) {
    return true;
  }
  if (firstOctet === 172 && secondOctet >= 16 && secondOctet <= 31) {
    return true;
  }
  return false;
};

const resolveUrlPort = (parsedUrl: URL): string => {
  if (parsedUrl.port) {
    return parsedUrl.port;
  }
  return parsedUrl.protocol === 'https:' ? '443' : '80';
};

export const isOriginAllowed = (
  rawOrigin: string | undefined,
  allowedOrigins: readonly string[],
  allowDevPrivateOrigins = false,
): boolean => {
  if (!rawOrigin) {
    return false;
  }

  const normalizedOrigin = rawOrigin.replace(/\/$/, '');
  const exactMatch = allowedOrigins.some(
    (allowed) => allowed.replace(/\/$/, '') === normalizedOrigin,
  );
  if (exactMatch) {
    return true;
  }

  if (!allowDevPrivateOrigins) {
    return false;
  }

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(normalizedOrigin);
  } catch {
    return false;
  }

  if (parsedOrigin.protocol !== 'http:' && parsedOrigin.protocol !== 'https:') {
    return false;
  }

  const allowedPorts = new Set<string>();
  for (const allowedEntry of allowedOrigins) {
    try {
      allowedPorts.add(resolveUrlPort(new URL(allowedEntry)));
    } catch {
      // Ignore malformed origin config entry
    }
  }

  const incomingPort = resolveUrlPort(parsedOrigin);
  if (!allowedPorts.has(incomingPort)) {
    return false;
  }

  return isPrivateOrLoopbackHostname(parsedOrigin.hostname);
};

