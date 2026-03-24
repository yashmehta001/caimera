'use client';

import { useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';
import {
  GameState,
  ClientQuestion,
  WinnerInfo,
  SOCKET_EVENTS,
  QuestionAnsweredPayload,
  QuestionTimeoutPayload,
  CountdownPayload,
  PlayerCountPayload,
} from '../types/shared';

const INITIAL_STATE: GameState = {
  phase: 'waiting',
  question: null,
  currentWinner: null,
  timedOutAnswer: null,
  connectedCount: 0,
  nextQuestionIn: null,
};

export function useGameState(socket: Socket): GameState {
  const [state, setState] = useState<GameState>(INITIAL_STATE);

  useEffect(() => {
    const onStateSync = (data: GameState) => setState(data);

    const onNewQuestion = (question: ClientQuestion) =>
      setState((prev) => ({
        ...prev,
        phase: 'question_active',
        question,
        currentWinner: null,
        timedOutAnswer: null,
        nextQuestionIn: null,
      }));

    const onQuestionAnswered = (payload: QuestionAnsweredPayload) =>
      setState((prev) => ({
        ...prev,
        phase: 'answered',
        currentWinner: payload.winner,
      }));

    const onTimeout = (payload: QuestionTimeoutPayload) =>
      setState((prev) => ({
        ...prev,
        phase: 'answered',
        currentWinner: null,
        timedOutAnswer: payload.correctAnswer,
      }));

    const onCountdown = (payload: CountdownPayload) =>
      setState((prev) => {
        // Guard: if a new question has already arrived (phase = question_active),
        // ignore stale countdown ticks that arrive out of order.
        if (prev.phase === 'question_active') return prev;
        return { ...prev, phase: 'next_question', nextQuestionIn: payload.startsIn };
      });

    const onPlayerCount = (payload: PlayerCountPayload) =>
      setState((prev) => ({ ...prev, connectedCount: payload.count }));

    socket.on(SOCKET_EVENTS.STATE_SYNC, onStateSync);
    socket.on(SOCKET_EVENTS.NEW_QUESTION, onNewQuestion);
    socket.on(SOCKET_EVENTS.QUESTION_ANSWERED, onQuestionAnswered);
    socket.on(SOCKET_EVENTS.QUESTION_TIMEOUT, onTimeout);
    socket.on(SOCKET_EVENTS.NEXT_QUESTION_COUNTDOWN, onCountdown);
    socket.on(SOCKET_EVENTS.PLAYER_COUNT_UPDATE, onPlayerCount);

    // Request full state on mount (handles page reload / reconnect)
    socket.emit(SOCKET_EVENTS.REQUEST_STATE);

    return () => {
      socket.off(SOCKET_EVENTS.STATE_SYNC, onStateSync);
      socket.off(SOCKET_EVENTS.NEW_QUESTION, onNewQuestion);
      socket.off(SOCKET_EVENTS.QUESTION_ANSWERED, onQuestionAnswered);
      socket.off(SOCKET_EVENTS.QUESTION_TIMEOUT, onTimeout);
      socket.off(SOCKET_EVENTS.NEXT_QUESTION_COUNTDOWN, onCountdown);
      socket.off(SOCKET_EVENTS.PLAYER_COUNT_UPDATE, onPlayerCount);
    };
  }, [socket]);

  return state;
}
