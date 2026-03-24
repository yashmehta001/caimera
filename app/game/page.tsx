'use client';

import { useCallback, useRef, useState } from 'react';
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
  getOrCreateUserId,
  getStoredUsername,
  saveIdentity,
} from '../../src/lib/identity';
import { SOCKET_EVENTS, SubmitAnswerPayload } from '../../src/types/shared';

// Read localStorage once at initialisation time (client only — guarded inside identity.ts)
function readInitialUsername(): string | null {
  if (typeof window === 'undefined') return null;
  return getStoredUsername();
}

export default function GamePage() {
  // Lazy initializers read localStorage once on mount, avoiding setState-in-effect
  const [username, setUsername] = useState<string | null>(readInitialUsername);
  const [showModal, setShowModal] = useState(() => readInitialUsername() === null);

  // Stable userId ref — does not need to trigger re-renders
  const currentUserIdRef = useRef<string | null>(
    typeof window !== 'undefined' ? getOrCreateUserId() : null,
  );

  const handleUsernameConfirm = (name: string) => {
    const userId = currentUserIdRef.current ?? getOrCreateUserId();
    saveIdentity(userId, name);
    currentUserIdRef.current = userId;
    setUsername(name);
    setShowModal(false);
  };

  const handleLeave = () => {
    clearIdentity();
    currentUserIdRef.current = null;
    setUsername(null);
    setShowModal(true);
  };

  const { socket, connectionState } = useSocket(username);
  const gameState = useGameState(socket);
  const { leaderboard, allTimeLeaderboard, isCurrentUser } = useLeaderboard(socket);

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

  const isAnswerDisabled = gameState.phase !== 'question_active';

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
          <span style={{ fontSize: '0.9rem', color: '#888' }}>
            {gameState.connectedCount} player{gameState.connectedCount !== 1 ? 's' : ''} online
          </span>
          <ConnectionStatus state={connectionState} />
          <button
            onClick={handleLeave}
            style={{
              fontSize: '0.85rem',
              padding: '4px 12px',
              cursor: 'pointer',
              borderRadius: '6px',
              border: '1px solid rgba(255,255,255,0.15)',
              background: 'transparent',
              color: '#aaa',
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
            <p style={{ color: '#555', textAlign: 'center', marginTop: '60px', fontSize: '0.95rem' }}>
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
                isCurrentUser={gameState.currentWinner.userId === currentUserIdRef.current}
              />
          )}

          {(gameState.phase === 'answered' || gameState.phase === 'next_question') &&
            !gameState.currentWinner && gameState.timedOutAnswer !== null && (
              <div
                style={{
                  background: 'rgba(239,68,68,0.1)',
                  border: '1px solid rgba(239,68,68,0.25)',
                  borderRadius: '10px',
                  padding: '16px 24px',
                  textAlign: 'center',
                  margin: '16px 0',
                }}
              >
                <p style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0, color: '#ef4444' }}>
                  ⏰ Time&apos;s up!
                </p>
                <p style={{ margin: '6px 0 0', color: '#aaa', fontSize: '0.9rem' }}>
                  The answer was <strong style={{ color: '#ededed' }}>{gameState.timedOutAnswer}</strong>
                </p>
              </div>
          )}

          {gameState.phase === 'next_question' && gameState.nextQuestionIn !== null && (
            <CountdownTimer startsIn={gameState.nextQuestionIn} />
          )}

          {gameState.question && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '24px' }}>
              <AnswerInput
                key={gameState.question.id}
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
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div
            style={{
              background: '#141414',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: '10px',
              padding: '16px',
            }}
          >
            <Leaderboard
              entries={leaderboard}
              isCurrentUser={isCurrentUser}
              title="This Session"
            />
          </div>
          <div
            style={{
              background: '#141414',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: '10px',
              padding: '16px',
            }}
          >
            <Leaderboard
              entries={allTimeLeaderboard}
              isCurrentUser={isCurrentUser}
              title="All Time"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
