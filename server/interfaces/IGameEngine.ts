import { GameState, LeaderboardEntry } from '../../src/types/shared';
import { PlayerSession, WinnerEvent } from '../types';

export interface IGameEngine {
  onPlayerJoin(session: PlayerSession): void;
  onPlayerDisconnect(userId: string): void;
  onWinner(event: WinnerEvent): void;
  getClientState(): GameState;
  getConnectedCount(): number;
  broadcastState(toSocketId?: string): void;
}
