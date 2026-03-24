import { QuestionGenerator } from '../../server/game/QuestionGenerator';
import { Difficulty } from '../../src/types/shared';

describe('QuestionGenerator', () => {
  const generator = new QuestionGenerator();
  const ITERATIONS = 1000;

  describe.each<[Difficulty]>([['easy'], ['medium'], ['hard']])(
    'generate("%s")',
    (difficulty) => {
      test(`all ${ITERATIONS} generated answers are finite integers`, () => {
        for (let i = 0; i < ITERATIONS; i++) {
          const q = generator.generate(difficulty);
          expect(Number.isFinite(q.answer)).toBe(true);
          expect(Number.isInteger(q.answer)).toBe(true);
        }
      });

      test(`all ${ITERATIONS} displays end with "= ?"`, () => {
        for (let i = 0; i < ITERATIONS; i++) {
          const q = generator.generate(difficulty);
          expect(q.display.trim().length).toBeGreaterThan(0);
          expect(q.display.endsWith('= ?')).toBe(true);
        }
      });

      test('difficulty tag matches the requested tier', () => {
        const q = generator.generate(difficulty);
        expect(q.difficulty).toBe(difficulty);
      });
    },
  );

  describe('generateRandom()', () => {
    test('returns valid questions across all difficulty tiers over 300 calls', () => {
      const seen = new Set<string>();
      for (let i = 0; i < 300; i++) {
        const q = generator.generateRandom();
        seen.add(q.difficulty);
        expect(['easy', 'medium', 'hard']).toContain(q.difficulty);
        expect(Number.isInteger(q.answer)).toBe(true);
        expect(q.display.endsWith('= ?')).toBe(true);
      }
      // Statistically, all three tiers should appear within 300 calls
      expect(seen.size).toBe(3);
    });
  });

  describe('division safety', () => {
    test('÷ operations always produce integer answers over 500 medium questions', () => {
      for (let i = 0; i < 500; i++) {
        const q = generator.generate('medium');
        if (q.display.includes('÷')) {
          expect(Number.isInteger(q.answer)).toBe(true);
        }
      }
    });
  });
});
