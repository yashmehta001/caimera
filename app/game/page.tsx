'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSocket } from '../../src/hooks/useSocket';
import { useGameState } from '../../src/hooks/useGameState';
import { useLeaderboard } from '../../src/hooks/useLeaderboard';
import { QuestionDisplay } from '../../src/components/game/QuestionDisplay';
import { AnswerInput } from '../../src/components/game/AnswerInput';
import { WinnerBanner } from '../../src/components/game/WinnerBanner';
import { CountdownTimer } from '../../src/components/game/CountdownTimer';
import { Leaderboard } from '../../src/components/leaderboard/Leaderboard';
import { ConnectionStatus } from '../../src/components/ui/ConnectionStatus';
import { UsernameModal } from '../../src/components/ui/UsernameModal';
import {
  clearIdentity,
  getStoredUserId,
  getStoredUsername,
  saveIdentity,
} from '../../src/lib/identity';
import { SOCKET_EVENTS, SubmitAnswerPayload } from '../../src/types/shared';

export default function GamePage() {
  const [username, setUsername] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Load identity from localStorage on mount
  useEffect(() => {
    const stored = getStoredUsername();
    if (stored) {
      setUsername(stored);
    } else {
      setShowModal(true);
    }
  }, []);

  const handleUsernameConfirm = (name: string) => {
    const userId = getStoredUserId() ?? crypto.randomUUID();
    saveIdentity(userId, name);
    setUsername(name);
    setShowModal(false);
  };

  const handleLeave = () => {
    clearIdentity();
    setUsername(null);
    setShowModal(true);
  };

  const { socket, connectionState } = useSocket(username);
  const gameState = useGameState(socket);
  const { leaderboard, isCurrentUser } = useLeaderboard(socket);

  const handleSubmit = useCallback(
    (answer: number) => {
      if (!gameState.question) return;
      const payload: SubmitAnswerPayload = {
        questionId: gameState.question.id,
        answer,
      };
      socket.emit(SOCKET_EVENTS.SUBMIT_ANSWER, payload);
    },
    [socket, gameState.question],
  );

  const isAnswerDisabled =
    gameState.phase !== 'question_active';

  const currentUserId = getStoredUserId();

  return (
    <div
      style={{
        maxWidth: '960px',
        margin: '0 auto',
        padding: '24px',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      {showModal && <UsernameModal onConfirm={handleUsernameConfirm} />}

      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
        }}
      >
        <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Math Quiz</h1>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <span style={{ fontSize: '0.9rem', color: '#555' }}>
            {gameState.connectedCount} player{gameState.connectedCount !== 1 ? 's' : ''} online
          </span>
          <ConnectionStatus state={connectionState} />
          <button
            onClick={handleLeave}
            style={{
              fontSize: '0.85rem',
              padding: '4px 12px',
              cursor: 'pointer',
              borderRadius: '4px',
              border: '1px solid #ccc',
              background: 'transparent',
            }}
          >
            Leave
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '32px' }}>
        {/* Game area */}
        <div style={{ flex: 1 }}>
          {gameState.phase === 'waiting' && (
            <p style={{ color: '#888', textAlign: 'center', marginTop: '60px' }}>
              Waiting for players...
            </p>
          )}

          {gameState.question && (
            <QuestionDisplay question={gameState.question} />
          )}

          {(gameState.phase === 'answered' || gameState.phase === 'next_question') &&
            gameState.currentWinner && (
              <WinnerBanner
                winner={gameState.currentWinner}
                isCurrentUser={gameState.currentWinner.userId === currentUserId}
              />
          )}

          {gameState.phase === 'next_question' && gameState.nextQuestionIn !== null && (
            <CountdownTimer startsIn={gameState.nextQuestionIn} />
          )}

          {gameState.question && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '24px' }}>
              <AnswerInput
                questionId={gameState.question.id}
                onSubmit={handleSubmit}
                disabled={isAnswerDisabled}
              />
            </div>
          )}
        </div>

        {/* Leaderboard sidebar */}
        <div
          style={{
            width: '280px',
            flexShrink: 0,
            background: '#f9f9f9',
            borderRadius: '8px',
            padding: '16px',
          }}
        >
          <Leaderboard entries={leaderboard} isCurrentUser={isCurrentUser} />
        </div>
      </div>
    </div>
  );
}
