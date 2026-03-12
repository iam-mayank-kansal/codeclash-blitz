import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

const resolveWsUrl = (): string => {
  if (process.env.NEXT_PUBLIC_WS_URL) return process.env.NEXT_PUBLIC_WS_URL;
  if (process.env.NEXT_PUBLIC_BACKEND_URL) return process.env.NEXT_PUBLIC_BACKEND_URL;
  if (typeof window !== 'undefined') {
    return window.location.port === '3100' ? 'http://localhost:4100' : 'http://localhost:4000';
  }
  return 'http://localhost:4000';
};

function getStoredToken(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const authRaw = localStorage.getItem('codeclash-auth');
    if (authRaw) {
      const parsed = JSON.parse(authRaw);
      const t = parsed?.state?.token;
      if (typeof t === 'string' && t.length > 0) return t;
    }
  } catch {
    // ignore
  }
  const legacy = localStorage.getItem('codeclash-token');
  return legacy || undefined;
}

export function getSocket(token?: string): Socket {
  if (!socket || !socket.connected) {
    socket = io(resolveWsUrl(), {
      auth: { token: token || getStoredToken() },
      transports:         ['websocket', 'polling'],
      reconnection:       true,
      reconnectionDelay:  1000,
      reconnectionAttempts: 5,
    });

    socket.on('connect',         ()  => console.log('[WS] Connected', socket!.id));
    socket.on('disconnect',      (r) => console.log('[WS] Disconnected:', r));
    socket.on('connect_error',   (e) => console.error('[WS] Error:', e.message));
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) { socket.disconnect(); socket = null; }
}
