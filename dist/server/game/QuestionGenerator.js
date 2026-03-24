"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuestionGenerator = void 0;
// ─── Helpers ─────────────────────────────────────────────────────────────────
function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}
function randPick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}
// ─── Easy Templates ──────────────────────────────────────────────────────────
class AddTemplate {
    generate() {
        const a = randInt(1, 20);
        const b = randInt(1, 20);
        return { display: `${a} + ${b} = ?`, answer: a + b };
    }
}
class SubtractTemplate {
    generate() {
        const a = randInt(2, 20);
        const b = randInt(1, a); // ensure non-negative result
        return { display: `${a} - ${b} = ?`, answer: a - b };
    }
}
class MultiplyEasyTemplate {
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
class SafeDivideTemplate {
    generate() {
        const divisor = randInt(2, 10);
        const quotient = randInt(2, 10);
        const dividend = divisor * quotient;
        return { display: `${dividend} ÷ ${divisor} = ?`, answer: quotient };
    }
}
class TwoOpNoParenTemplate {
    generate() {
        // a OP1 b OP2 c  — compute respecting precedence (* before +/-)
        const ops = ['+', '-', '×'];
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
class ParenLeftTemplate {
    generate() {
        // (a OP1 b) OP2 c
        const op1 = randPick(['+', '-']);
        const op2 = randPick(['×', '+', '-']);
        const a = randInt(1, 20);
        const b = randInt(1, 20);
        const c = randInt(2, 10);
        const inner = applyOp(a, op1, b);
        const answer = applyOp(inner, op2, c);
        const display = `(${a} ${op1} ${b}) ${op2} ${c} = ?`;
        return { display, answer };
    }
}
class DivideWithAddTemplate {
    generate() {
        // (dividend ÷ divisor) + c  or  (dividend ÷ divisor) - c
        const divisor = randInt(2, 8);
        const quotient = randInt(2, 8);
        const dividend = divisor * quotient;
        const c = randInt(1, 15);
        const op = randPick(['+', '-']);
        const answer = applyOp(quotient, op, c);
        const display = `${dividend} ÷ ${divisor} ${op} ${c} = ?`;
        return { display, answer };
    }
}
// ─── Hard Templates ──────────────────────────────────────────────────────────
class SquareTemplate {
    generate() {
        // base² + c  or  base² - c
        const base = randInt(2, 9);
        const squared = base * base;
        const c = randInt(1, 20);
        const op = randPick(['+', '-']);
        const answer = applyOp(squared, op, c);
        const display = `${base}² ${op} ${c} = ?`;
        return { display, answer };
    }
}
class ThreeOpNestedTemplate {
    generate() {
        // (a OP1 b) OP2 (c OP3 d)
        const op1 = randPick(['+', '-', '×']);
        const op2 = randPick(['×', '+', '-']);
        const op3 = randPick(['+', '-']);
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
class SquareWithGroupTemplate {
    generate() {
        // base² OP (a + b)  or  (a + b) × base²
        const base = randInt(2, 7);
        const squared = base * base;
        const a = randInt(1, 10);
        const b = randInt(1, 10);
        const sum = a + b;
        const op = randPick(['×', '+', '-']);
        const answer = applyOp(squared, op, sum);
        const display = `${base}² ${op} (${a} + ${b}) = ?`;
        return { display, answer };
    }
}
function applyOp(a, op, b) {
    switch (op) {
        case '+': return a + b;
        case '-': return a - b;
        case '×': return a * b;
    }
}
// ─── QuestionGenerator ───────────────────────────────────────────────────────
class QuestionGenerator {
    constructor() {
        this.easyTemplates = [
            new AddTemplate(),
            new SubtractTemplate(),
            new MultiplyEasyTemplate(),
        ];
        this.mediumTemplates = [
            new SafeDivideTemplate(),
            new TwoOpNoParenTemplate(),
            new ParenLeftTemplate(),
            new DivideWithAddTemplate(),
        ];
        this.hardTemplates = [
            new SquareTemplate(),
            new ThreeOpNestedTemplate(),
            new SquareWithGroupTemplate(),
        ];
        this.difficulties = ['easy', 'medium', 'hard'];
    }
    generate(difficulty) {
        const templates = this.getTemplates(difficulty);
        const template = randPick(templates);
        const { display, answer } = template.generate();
        return { display, answer, difficulty };
    }
    generateRandom() {
        const difficulty = randPick(this.difficulties);
        return this.generate(difficulty);
    }
    getTemplates(difficulty) {
        switch (difficulty) {
            case 'easy': return this.easyTemplates;
            case 'medium': return this.mediumTemplates;
            case 'hard': return this.hardTemplates;
        }
    }
}
exports.QuestionGenerator = QuestionGenerator;
//# sourceMappingURL=QuestionGenerator.js.map