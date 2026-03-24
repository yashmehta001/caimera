import { LeaderboardEntry } from '../../src/types/shared';
import { ILeaderboardRepository } from '../interfaces/ILeaderboardRepository';

/**
 * In-memory leaderboard store.
 * Used as the hot read layer during a game session.
 * For persistence, LeaderboardRepository wraps TypeORM and syncs to PostgreSQL.
 */
export class InMemoryLeaderboardRepository implements ILeaderboardRepository {
  private readonly scores = new Map<string, LeaderboardEntry>();

  async recordWin(userId: string, username: string): Promise<void> {
    const entry = this.getOrCreate(userId, username);
    entry.wins += 1;
    entry.streak += 1;
    entry.totalAttempts += 1;
    entry.winRate = entry.wins / entry.totalAttempts; // totalAttempts always ≥ 1 here
  }

  /**
   * Called for all players who did NOT win a round (question was answered by someone else).
   * Increments totalAttempts and resets streak.
   */
  async recordAttempt(userId: string, username: string): Promise<void> {
    const entry = this.getOrCreate(userId, username);
    entry.streak = 0;
    entry.totalAttempts += 1;
    entry.winRate = entry.wins / entry.totalAttempts;
  }

  async getSorted(): Promise<LeaderboardEntry[]> {
    return Array.from(this.scores.values()).sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.streak - a.streak;
    });
  }

  async getEntry(userId: string): Promise<LeaderboardEntry | null> {
    return this.scores.get(userId) ?? null;
  }

  private getOrCreate(userId: string, username: string): LeaderboardEntry {
    if (!this.scores.has(userId)) {
      this.scores.set(userId, {
        userId,
        username,
        wins: 0,
        streak: 0,
        totalAttempts: 0,
        winRate: 0,
      });
    }
    return this.scores.get(userId)!;
  }
}
