import { Difficulty } from '../../src/types/shared';
import { GeneratedQuestion } from '../types';
import { IQuestionGenerator } from '../interfaces/IQuestionGenerator';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randPick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ─── Question Template Interface (Strategy Pattern) ──────────────────────────

interface IQuestionTemplate {
  generate(): { display: string; answer: number };
}

// ─── Easy Templates ──────────────────────────────────────────────────────────

class AddTemplate implements IQuestionTemplate {
  generate() {
    const a = randInt(1, 20);
    const b = randInt(1, 20);
    return { display: `${a} + ${b} = ?`, answer: a + b };
  }
}

class SubtractTemplate implements IQuestionTemplate {
  generate() {
    const a = randInt(2, 20);
    const b = randInt(1, a); // ensure non-negative result
    return { display: `${a} - ${b} = ?`, answer: a - b };
  }
}

class MultiplyEasyTemplate implements IQuestionTemplate {
  generate() {
    const a = randInt(2, 10);
    const b = randInt(2, 10);
    return { display: `${a} × ${b} = ?`, answer: a * b };
  }
}

// ─── Medium Templates ─────────────────────────────────────────────────────────

/**
 * Safe integer division: pick quotient and divisor first, compute dividend.
 * This guarantees the answer is always a whole number.
 */
class SafeDivideTemplate implements IQuestionTemplate {
  generate() {
    const divisor = randInt(2, 10);
    const quotient = randInt(2, 10);
    const dividend = divisor * quotient;
    return { display: `${dividend} ÷ ${divisor} = ?`, answer: quotient };
  }
}

class TwoOpNoParenTemplate implements IQuestionTemplate {
  generate() {
    // a OP1 b OP2 c  — compute respecting precedence (* before +/-)
    const ops = ['+', '-', '×'] as const;
    const op1 = randPick(ops);
    const op2 = randPick(ops);
    const a = randInt(1, 20);
    const b = randInt(2, 15);
    const c = randInt(1, 15);

    const left = applyOp(a, op1, b);
    const answer = applyOp(left, op2, c);
    const display = `${a} ${op1} ${b} ${op2} ${c} = ?`;
    return { display, answer };
  }
}

class ParenLeftTemplate implements IQuestionTemplate {
  generate() {
    // (a OP1 b) OP2 c
    const op1 = randPick(['+', '-'] as const);
    const op2 = randPick(['×', '+', '-'] as const);
    const a = randInt(1, 20);
    const b = randInt(1, 20);
    const c = randInt(2, 10);

    const inner = applyOp(a, op1, b);
    const answer = applyOp(inner, op2, c);
    const display = `(${a} ${op1} ${b}) ${op2} ${c} = ?`;
    return { display, answer };
  }
}

class DivideWithAddTemplate implements IQuestionTemplate {
  generate() {
    // (dividend ÷ divisor) + c  or  (dividend ÷ divisor) - c
    const divisor = randInt(2, 8);
    const quotient = randInt(2, 8);
    const dividend = divisor * quotient;
    const c = randInt(1, 15);
    const op = randPick(['+', '-'] as const);
    const answer = applyOp(quotient, op, c);
    const display = `${dividend} ÷ ${divisor} ${op} ${c} = ?`;
    return { display, answer };
  }
}

// ─── Hard Templates ──────────────────────────────────────────────────────────

class SquareTemplate implements IQuestionTemplate {
  generate() {
    // base² + c  or  base² - c
    const base = randInt(2, 9);
    const squared = base * base;
    const c = randInt(1, 20);
    const op = randPick(['+', '-'] as const);
    const answer = applyOp(squared, op, c);
    const display = `${base}² ${op} ${c} = ?`;
    return { display, answer };
  }
}

class ThreeOpNestedTemplate implements IQuestionTemplate {
  generate() {
    // (a OP1 b) OP2 (c OP3 d)
    const op1 = randPick(['+', '-', '×'] as const);
    const op2 = randPick(['×', '+', '-'] as const);
    const op3 = randPick(['+', '-'] as const);

    const a = randInt(1, 15);
    const b = randInt(1, 15);
    const c = randInt(1, 15);
    const d = randInt(1, 10);

    const left = applyOp(a, op1, b);
    const right = applyOp(c, op3, d);
    const answer = applyOp(left, op2, right);
    const display = `(${a} ${op1} ${b}) ${op2} (${c} ${op3} ${d}) = ?`;
    return { display, answer };
  }
}

class SquareWithGroupTemplate implements IQuestionTemplate {
  generate() {
    // base² OP (a + b)  or  (a + b) × base²
    const base = randInt(2, 7);
    const squared = base * base;
    const a = randInt(1, 10);
    const b = randInt(1, 10);
    const sum = a + b;
    const op = randPick(['×', '+', '-'] as const);
    const answer = applyOp(squared, op, sum);
    const display = `${base}² ${op} (${a} + ${b}) = ?`;
    return { display, answer };
  }
}

// ─── Operator Helper ─────────────────────────────────────────────────────────

type Op = '+' | '-' | '×';

function applyOp(a: number, op: Op, b: number): number {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '×': return a * b;
  }
}

// ─── QuestionGenerator ───────────────────────────────────────────────────────

export class QuestionGenerator implements IQuestionGenerator {
  private readonly easyTemplates: IQuestionTemplate[] = [
    new AddTemplate(),
    new SubtractTemplate(),
    new MultiplyEasyTemplate(),
  ];

  private readonly mediumTemplates: IQuestionTemplate[] = [
    new SafeDivideTemplate(),
    new TwoOpNoParenTemplate(),
    new ParenLeftTemplate(),
    new DivideWithAddTemplate(),
  ];

  private readonly hardTemplates: IQuestionTemplate[] = [
    new SquareTemplate(),
    new ThreeOpNestedTemplate(),
    new SquareWithGroupTemplate(),
  ];

  private readonly difficulties: Difficulty[] = ['easy', 'medium', 'hard'];

  generate(difficulty: Difficulty): GeneratedQuestion {
    const templates = this.getTemplates(difficulty);
    const template = randPick(templates);
    const { display, answer } = template.generate();
    return { display, answer, difficulty };
  }

  generateRandom(): GeneratedQuestion {
    const difficulty = randPick(this.difficulties);
    return this.generate(difficulty);
  }

  private getTemplates(difficulty: Difficulty): IQuestionTemplate[] {
    switch (difficulty) {
      case 'easy':   return this.easyTemplates;
      case 'medium': return this.mediumTemplates;
      case 'hard':   return this.hardTemplates;
    }
  }
}
