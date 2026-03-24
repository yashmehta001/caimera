"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LeaderboardRepository = void 0;
const UserEntity_1 = require("../db/entities/UserEntity");
/**
 * PostgreSQL-backed leaderboard repository using TypeORM.
 * Used by the ScoreWriteWorker for async persistence.
 * The InMemoryLeaderboardRepository remains the hot read layer during gameplay.
 */
class LeaderboardRepository {
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async recordWin(userId, username) {
        const repo = this.dataSource.getRepository(UserEntity_1.UserEntity);
        await repo.upsert({
            userId,
            username,
            wins: () => '"wins" + 1',
            streak: () => '"streak" + 1',
            totalAttempts: () => '"totalAttempts" + 1',
        }, {
            conflictPaths: ['userId'],
            skipUpdateIfNoValuesChanged: false,
        });
    }
    async recordAttempt(userId, username) {
        const repo = this.dataSource.getRepository(UserEntity_1.UserEntity);
        await repo.upsert({
            userId,
            username,
            streak: 0,
            totalAttempts: () => '"totalAttempts" + 1',
        }, {
            conflictPaths: ['userId'],
            skipUpdateIfNoValuesChanged: false,
        });
    }
    async getSorted() {
        const repo = this.dataSource.getRepository(UserEntity_1.UserEntity);
        const rows = await repo
            .createQueryBuilder('u')
            .orderBy('u.wins', 'DESC')
            .addOrderBy('u.streak', 'DESC')
            .getMany();
        return rows.map(this.toEntry);
    }
    async getEntry(userId) {
        const repo = this.dataSource.getRepository(UserEntity_1.UserEntity);
        const row = await repo.findOneBy({ userId });
        return row ? this.toEntry(row) : null;
    }
    toEntry(row) {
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
exports.LeaderboardRepository = LeaderboardRepository;
//# sourceMappingURL=LeaderboardRepository.js.map