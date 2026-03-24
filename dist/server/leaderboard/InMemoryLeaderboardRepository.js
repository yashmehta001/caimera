"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InMemoryLeaderboardRepository = void 0;
/**
 * In-memory leaderboard store.
 * Used as the hot read layer during a game session.
 * For persistence, LeaderboardRepository wraps TypeORM and syncs to PostgreSQL.
 */
class InMemoryLeaderboardRepository {
    constructor() {
        this.scores = new Map();
    }
    async recordWin(userId, username) {
        const entry = this.getOrCreate(userId, username);
        entry.wins += 1;
        entry.streak += 1;
        entry.totalAttempts += 1;
        entry.winRate = entry.wins / entry.totalAttempts;
    }
    /**
     * Called for all players who did NOT win a round (question was answered by someone else).
     * Increments totalAttempts and resets streak.
     */
    async recordAttempt(userId, username) {
        const entry = this.getOrCreate(userId, username);
        entry.streak = 0;
        entry.totalAttempts += 1;
        entry.winRate = entry.wins / entry.totalAttempts;
    }
    async getSorted() {
        return Array.from(this.scores.values()).sort((a, b) => {
            if (b.wins !== a.wins)
                return b.wins - a.wins;
            return b.streak - a.streak;
        });
    }
    async getEntry(userId) {
        return this.scores.get(userId) ?? null;
    }
    getOrCreate(userId, username) {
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
        return this.scores.get(userId);
    }
}
exports.InMemoryLeaderboardRepository = InMemoryLeaderboardRepository;
//# sourceMappingURL=InMemoryLeaderboardRepository.js.map