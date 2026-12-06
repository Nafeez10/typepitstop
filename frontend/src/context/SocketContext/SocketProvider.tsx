import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AuthAPI } from '@/api/routes/AuthAPI';
import { useAuth } from '@/context/AuthContext';
import {
  SocketContext,
  type IncomingWsEvent,
  type OutgoingWsCommand,
  type SocketContextValue,
  type WsConnectionStatus,
  type WsEventListener,
} from './SocketContext';

interface Props {
  children: ReactNode;
}

const resolveWsBaseUrl = (): string => {
  const configured = import.meta.env.VITE_WS_URL as string | undefined;
  if (configured && configured.trim().length > 0) {
    return configured.replace(/\/$/, '');
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
};

export const SocketProvider = ({ children }: Props) => {
  const { isAuthenticated } = useAuth();
  const [status, setStatus] = useState<WsConnectionStatus>('disconnected');
  const socketRef = useRef<WebSocket | null>(null);
  const connectPromiseRef = useRef<Promise<void> | null>(null);
  const listenersRef = useRef<Set<WsEventListener>>(new Set());
  const pendingQueueRef = useRef<OutgoingWsCommand[]>([]);
  const heartbeatIntervalRef = useRef<number | null>(null);
  const manualClosedSocketsRef = useRef<WeakSet<WebSocket>>(new WeakSet());

  const clearHeartbeat = useCallback(() => {
    if (heartbeatIntervalRef.current !== null) {
      window.clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = null;
    }
  }, []);

  const closeSocket = useCallback(() => {
    clearHeartbeat();
    const existing = socketRef.current;
    socketRef.current = null;
    connectPromiseRef.current = null;
    if (existing && (existing.readyState === WebSocket.OPEN || existing.readyState === WebSocket.CONNECTING)) {
      manualClosedSocketsRef.current.add(existing);
      existing.close(1000, 'Client closing');
    }
    setStatus('disconnected');
  }, [clearHeartbeat]);

  useEffect(() => {
    return () => {
      closeSocket();
    };
  }, [closeSocket]);

  // Reconnect cleanly if authentication identity changes (guest <-> logged in user)
  useEffect(() => {
    closeSocket();
  }, [isAuthenticated, closeSocket]);

  const openSingleConnection = useCallback(async (): Promise<void> => {
    setStatus('connecting');
    let wsUrl = resolveWsBaseUrl();

    if (isAuthenticated) {
      const ticketResponse = await AuthAPI.issueWsTicket();
      const separator = wsUrl.includes('?') ? '&' : '?';
      wsUrl = `${wsUrl}${separator}ticket=${encodeURIComponent(ticketResponse.ticket)}`;
    }

    await new Promise<void>((resolve, reject) => {
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        setStatus('connected');
        clearHeartbeat();
        heartbeatIntervalRef.current = window.setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: 'PING' }));
          }
        }, 25_000);

        while (pendingQueueRef.current.length > 0 && socket.readyState === WebSocket.OPEN) {
          const nextCommand = pendingQueueRef.current.shift();
          if (nextCommand) {
            socket.send(JSON.stringify(nextCommand));
          }
        }
        resolve();
      };

      socket.onmessage = (messageEvent) => {
        try {
          const parsed = JSON.parse(String(messageEvent.data)) as IncomingWsEvent;
          for (const listener of listenersRef.current) {
            listener(parsed);
          }
        } catch {
          // Ignore unparseable server frames
        }
      };

      socket.onerror = () => {
        if (manualClosedSocketsRef.current.has(socket)) {
          return;
        }
        if (socket.readyState !== WebSocket.OPEN) {
          setStatus('disconnected');
          reject(new Error('WebSocket connection failed'));
        }
      };

      socket.onclose = () => {
        clearHeartbeat();
        if (socketRef.current === socket) {
          socketRef.current = null;
        }
        setStatus('disconnected');
        if (manualClosedSocketsRef.current.has(socket)) {
          reject(new Error('WebSocket connection replaced'));
        }
      };
    });
  }, [clearHeartbeat, isAuthenticated]);

  const ensureConnected = useCallback(async (): Promise<void> => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      return;
    }
    if (connectPromiseRef.current) {
      return connectPromiseRef.current;
    }

    const promise = (async () => {
      try {
        await openSingleConnection();
      } catch {
        await new Promise<void>((resolveDelay) => {
          window.setTimeout(resolveDelay, 250);
        });
        await openSingleConnection();
      }
    })().finally(() => {
      connectPromiseRef.current = null;
    });

    connectPromiseRef.current = promise;
    return promise;
  }, [openSingleConnection]);

  const sendCommand = useCallback((command: OutgoingWsCommand) => {
    const socket = socketRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(command));
      return;
    }
    if (command.type === 'ROOM_JOIN') {
      pendingQueueRef.current = pendingQueueRef.current.filter(
        (queued) => !(queued.type === 'ROOM_JOIN' && queued.roomCode === command.roomCode),
      );
    }
    pendingQueueRef.current.push(command);
  }, []);

  const subscribe = useCallback((listener: WsEventListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const value = useMemo<SocketContextValue>(
    () => ({
      status,
      ensureConnected,
      sendCommand,
      subscribe,
    }),
    [status, ensureConnected, sendCommand, subscribe],
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

