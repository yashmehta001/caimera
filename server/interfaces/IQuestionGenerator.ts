import { Difficulty } from '../../src/types/shared';
import { GeneratedQuestion } from '../types';

export interface IQuestionGenerator {
  generate(difficulty: Difficulty): GeneratedQuestion;
  generateRandom(): GeneratedQuestion;
}
