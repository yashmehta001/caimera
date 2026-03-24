'use client';

import { io, Socket } from 'socket.io-client';
import { SOCKET_RECONNECTION } from './constants';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const url = process.env.NEXT_PUBLIC_SERVER_URL ?? '';
    socket = io(url, {
      ...SOCKET_RECONNECTION,
      autoConnect: false,
    });
  }
  return socket;
}
