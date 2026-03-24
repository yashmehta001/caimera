import { LeaderboardEntry } from '../../src/types/shared';

export interface ILeaderboardRepository {
  recordWin(userId: string, username: string): Promise<void>;
  recordAttempt(userId: string, username: string): Promise<void>;
  getSorted(): Promise<LeaderboardEntry[]>;
  getEntry(userId: string): Promise<LeaderboardEntry | null>;
}
