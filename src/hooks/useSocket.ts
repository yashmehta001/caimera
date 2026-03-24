'use client';

import { useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';
import { getSocket } from '../lib/socket';
import { getOrCreateUserId, getStoredUsername } from '../lib/identity';
import { SOCKET_EVENTS } from '../types/shared';

export type ConnectionState = 'connected' | 'connecting' | 'disconnected';

export function useSocket(username: string | null): {
  socket: Socket;
  connectionState: ConnectionState;
} {
  const socket = getSocket();
  const [connectionState, setConnectionState] = useState<ConnectionState>(
    socket.connected ? 'connected' : 'disconnected',
  );

  useEffect(() => {
    const userId = getOrCreateUserId();

    const onConnect = () => {
      setConnectionState('connected');
      // Determine join vs rejoin: if we had a prior session, rejoin
      const storedUsername = getStoredUsername();
      const event = storedUsername && username ? SOCKET_EVENTS.REJOIN : SOCKET_EVENTS.JOIN;
      socket.emit(event, { userId, username: username ?? storedUsername ?? 'Player' });
    };

    const onDisconnect = () => setConnectionState('disconnected');
    const onReconnectAttempt = () => setConnectionState('connecting');

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.io.on('reconnect_attempt', onReconnectAttempt);

    if (!socket.connected) {
      socket.connect();
    } else {
      onConnect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.io.off('reconnect_attempt', onReconnectAttempt);
      // Do NOT disconnect — socket persists across re-renders for seamless reconnection
    };
  }, [socket, username]);

  return { socket, connectionState };
}
