import { InMemoryLeaderboardRepository } from '../../server/leaderboard/InMemoryLeaderboardRepository';

describe('InMemoryLeaderboardRepository', () => {
  let repo: InMemoryLeaderboardRepository;

  beforeEach(() => {
    repo = new InMemoryLeaderboardRepository();
  });

  describe('recordWin()', () => {
    test('increments wins and streak for a new user', async () => {
      await repo.recordWin('u-1', 'Alice');
      const entry = await repo.getEntry('u-1');

      expect(entry?.wins).toBe(1);
      expect(entry?.streak).toBe(1);
      expect(entry?.totalAttempts).toBe(1);
    });

    test('accumulates wins across multiple rounds', async () => {
      await repo.recordWin('u-1', 'Alice');
      await repo.recordWin('u-1', 'Alice');
      const entry = await repo.getEntry('u-1');

      expect(entry?.wins).toBe(2);
      expect(entry?.streak).toBe(2);
    });

    test('winRate is computed correctly', async () => {
      await repo.recordWin('u-1', 'Alice');
      await repo.recordAttempt('u-1', 'Alice'); // a loss (question answered by someone else)
      await repo.recordWin('u-1', 'Alice');
      const entry = await repo.getEntry('u-1');

      // 2 wins, 3 total attempts
      expect(entry?.winRate).toBeCloseTo(2 / 3);
    });
  });

  describe('recordAttempt() — loss', () => {
    test('resets streak to 0', async () => {
      await repo.recordWin('u-1', 'Alice');
      await repo.recordWin('u-1', 'Alice');
      await repo.recordAttempt('u-1', 'Alice'); // loss
      const entry = await repo.getEntry('u-1');

      expect(entry?.streak).toBe(0);
      expect(entry?.wins).toBe(2); // wins unchanged
    });

    test('increments totalAttempts even on loss', async () => {
      await repo.recordAttempt('u-1', 'Alice');
      const entry = await repo.getEntry('u-1');

      expect(entry?.totalAttempts).toBe(1);
      expect(entry?.wins).toBe(0);
    });
  });

  describe('getSorted()', () => {
    test('returns entries sorted by wins descending', async () => {
      await repo.recordWin('u-1', 'Alice');
      await repo.recordWin('u-2', 'Bob');
      await repo.recordWin('u-2', 'Bob');

      const sorted = await repo.getSorted();
      expect(sorted[0].userId).toBe('u-2');
      expect(sorted[1].userId).toBe('u-1');
    });

    test('uses streak as tiebreaker when wins are equal', async () => {
      await repo.recordWin('u-1', 'Alice');
      await repo.recordAttempt('u-1', 'Alice'); // breaks streak
      await repo.recordWin('u-1', 'Alice');     // 2 wins, streak=1

      await repo.recordWin('u-2', 'Bob');
      await repo.recordWin('u-2', 'Bob');       // 2 wins, streak=2

      const sorted = await repo.getSorted();
      expect(sorted[0].userId).toBe('u-2'); // higher streak wins tiebreak
    });

    test('returns empty array when no users have played', async () => {
      const sorted = await repo.getSorted();
      expect(sorted).toEqual([]);
    });
  });

  describe('getEntry()', () => {
    test('returns null for unknown userId', async () => {
      const entry = await repo.getEntry('nonexistent');
      expect(entry).toBeNull();
    });
  });
});
