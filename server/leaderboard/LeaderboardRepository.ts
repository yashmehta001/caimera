import { DataSource } from 'typeorm';
import { LeaderboardEntry } from '../../src/types/shared';
import { ILeaderboardRepository } from '../interfaces/ILeaderboardRepository';
import { UserEntity } from '../db/entities/UserEntity';

/**
 * PostgreSQL-backed leaderboard repository using TypeORM.
 * Used by the ScoreWriteWorker for async persistence.
 * The InMemoryLeaderboardRepository remains the hot read layer during gameplay.
 */
export class LeaderboardRepository implements ILeaderboardRepository {
  constructor(private readonly dataSource: DataSource) {}

  async recordWin(userId: string, username: string): Promise<void> {
    const repo = this.dataSource.getRepository(UserEntity);
    await repo.upsert(
      {
        userId,
        username,
        wins: () => '"wins" + 1',
        streak: () => '"streak" + 1',
        totalAttempts: () => '"totalAttempts" + 1',
      },
      {
        conflictPaths: ['userId'],
        skipUpdateIfNoValuesChanged: false,
      },
    );
  }

  async recordAttempt(userId: string, username: string): Promise<void> {
    const repo = this.dataSource.getRepository(UserEntity);
    await repo.upsert(
      {
        userId,
        username,
        streak: 0,
        totalAttempts: () => '"totalAttempts" + 1',
      },
      {
        conflictPaths: ['userId'],
        skipUpdateIfNoValuesChanged: false,
      },
    );
  }

  async getSorted(): Promise<LeaderboardEntry[]> {
    const repo = this.dataSource.getRepository(UserEntity);
    const rows = await repo
      .createQueryBuilder('u')
      .orderBy('u.wins', 'DESC')
      .addOrderBy('u.streak', 'DESC')
      .getMany();

    return rows.map(this.toEntry);
  }

  async getEntry(userId: string): Promise<LeaderboardEntry | null> {
    const repo = this.dataSource.getRepository(UserEntity);
    const row = await repo.findOneBy({ userId });
    return row ? this.toEntry(row) : null;
  }

  private toEntry(row: UserEntity): LeaderboardEntry {
    const winRate = row.totalAttempts > 0 ? row.wins / row.totalAttempts : 0;
    return {
      userId: row.userId,
      username: row.username,
      wins: row.wins,
      streak: row.streak,
      totalAttempts: row.totalAttempts,
      winRate,
    };
  }
}
