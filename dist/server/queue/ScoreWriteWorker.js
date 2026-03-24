"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scoreQueue = exports.SCORE_WRITE_QUEUE = void 0;
exports.createScoreWriteWorker = createScoreWriteWorker;
const bullmq_1 = require("bullmq");
const ScoreEntity_1 = require("../db/entities/ScoreEntity");
const dataSource_1 = require("../db/dataSource");
exports.SCORE_WRITE_QUEUE = 'score-writes';
// BullMQ bundles its own ioredis — pass connection options, not our Redis instance
function getRedisConnection() {
    const url = process.env.REDIS_URL ?? 'redis://localhost:6379';
    const parsed = new URL(url);
    return {
        host: parsed.hostname,
        port: parseInt(parsed.port || '6379', 10),
        password: parsed.password || undefined,
        maxRetriesPerRequest: null,
    };
}
exports.scoreQueue = new bullmq_1.Queue(exports.SCORE_WRITE_QUEUE, {
    connection: getRedisConnection(),
    defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: true,
        removeOnFail: false,
    },
});
/**
 * BullMQ worker that processes async PostgreSQL score writes.
 * Decouples the real-time game loop from DB I/O latency.
 */
function createScoreWriteWorker(persistentLeaderboard) {
    const worker = new bullmq_1.Worker(exports.SCORE_WRITE_QUEUE, async (job) => {
        const { userId, username, questionId, solveTimeMs, isWinner } = job.data;
        if (isWinner) {
            await persistentLeaderboard.recordWin(userId, username);
            const scoreRepo = dataSource_1.AppDataSource.getRepository(ScoreEntity_1.ScoreEntity);
            await scoreRepo.save({ userId, questionId, solveTimeMs });
        }
        else {
            await persistentLeaderboard.recordAttempt(userId, username);
        }
    }, {
        connection: getRedisConnection(),
        concurrency: 5,
    });
    worker.on('failed', (job, err) => {
        console.error(`[ScoreWriteWorker] job ${job?.id} failed:`, err.message);
    });
    return worker;
}
//# sourceMappingURL=ScoreWriteWorker.js.map