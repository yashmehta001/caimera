'use client';

import { useEffect, useRef, useState } from 'react';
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

  // Keep latest username in a ref so the connect handler always uses it
  // without needing to be in the dependency array (which would re-register listeners)
  const usernameRef = useRef(username);
  useEffect(() => {
    usernameRef.current = username;
  }, [username]);

  useEffect(() => {
    const userId = getOrCreateUserId();

    const onConnect = () => {
      setConnectionState('connected');
      // If a stored username exists this user has connected before — rejoin to restore session.
      // Otherwise emit join as a new player.
      const storedUsername = getStoredUsername();
      const resolvedUsername = usernameRef.current ?? storedUsername ?? 'Player';
      const event = storedUsername ? SOCKET_EVENTS.REJOIN : SOCKET_EVENTS.JOIN;
      socket.emit(event, { userId, username: resolvedUsername });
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket]); // socket singleton never changes; username read via ref

  return { socket, connectionState };
}
