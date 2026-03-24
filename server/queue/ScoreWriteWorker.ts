import { Worker, Queue } from 'bullmq';
import { ScoreWriteJob } from '../types';
import { ILeaderboardRepository } from '../interfaces/ILeaderboardRepository';
import { ScoreEntity } from '../db/entities/ScoreEntity';
import { AppDataSource } from '../db/dataSource';

export const SCORE_WRITE_QUEUE = 'score-writes';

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

export const scoreQueue = new Queue<ScoreWriteJob, void, string>(SCORE_WRITE_QUEUE, {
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
export function createScoreWriteWorker(
  persistentLeaderboard: ILeaderboardRepository,
): Worker<ScoreWriteJob, void, string> {
  const worker = new Worker<ScoreWriteJob, void, string>(
    SCORE_WRITE_QUEUE,
    async (job) => {
      const { userId, username, questionId, questionDisplay, correctAnswer, solveTimeMs, isWinner } = job.data;

      if (isWinner) {
        await persistentLeaderboard.recordWin(userId, username);
        const scoreRepo = AppDataSource.getRepository(ScoreEntity);
        await scoreRepo.save({ userId, questionId, question: questionDisplay, correctAnswer, solveTimeMs });
      } else {
        await persistentLeaderboard.recordAttempt(userId, username);
      }
    },
    {
      connection: getRedisConnection(),
      concurrency: 5,
    },
  );

  worker.on('failed', (job, err) => {
    console.error(`[ScoreWriteWorker] job ${job?.id} failed:`, err.message);
  });

  return worker;
}
