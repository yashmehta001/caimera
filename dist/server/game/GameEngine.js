"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameEngine = void 0;
const crypto_1 = require("crypto");
const shared_1 = require("../../src/types/shared");
const NEXT_QUESTION_DELAY_MS = parseInt(process.env.NEXT_QUESTION_DELAY_MS ?? '5000', 10);
const ANSWERED_DISPLAY_MS = 2000; // show winner banner before countdown starts
const PLAYER_GRACE_MS = 30000;
class GameEngine {
    constructor(questionGenerator, leaderboard, broadcast) {
        this.questionGenerator = questionGenerator;
        this.leaderboard = leaderboard;
        this.broadcast = broadcast;
        this.state = {
            phase: 'waiting',
            currentQuestion: null,
            nextQuestionTimeout: null,
            countdownInterval: null,
        };
        this.players = new Map();
        this.currentWinner = null;
        this.nextQuestionIn = null;
    }
    // ─── Public API ────────────────────────────────────────────────────────────
    onPlayerJoin(session) {
        const existing = this.players.get(session.userId);
        if (existing?.disconnectTimer) {
            clearTimeout(existing.disconnectTimer);
        }
        this.players.set(session.userId, { ...session, disconnectTimer: null });
        this.broadcast(shared_1.SOCKET_EVENTS.PLAYER_COUNT_UPDATE, { count: this.players.size });
        if (this.state.phase === 'waiting') {
            this.startNextQuestion();
        }
        this.broadcastState(session.socketId);
    }
    onPlayerDisconnect(userId) {
        const session = this.players.get(userId);
        if (!session)
            return;
        const timer = setTimeout(() => {
            this.players.delete(userId);
            this.broadcast(shared_1.SOCKET_EVENTS.PLAYER_COUNT_UPDATE, { count: this.players.size });
            if (this.players.size === 0) {
                this.transitionTo('waiting');
            }
        }, PLAYER_GRACE_MS);
        this.players.set(userId, { ...session, disconnectTimer: timer });
    }
    onWinner(event) {
        if (this.state.phase !== 'question_active')
            return;
        this.transitionTo('answered');
        this.currentWinner = {
            userId: event.userId,
            username: event.username,
            correctAnswer: event.correctAnswer,
            solveTimeMs: event.solveTimeMs,
        };
        // Fire-and-forget leaderboard update
        void this.leaderboard.recordWin(event.userId, event.username);
        this.broadcast(shared_1.SOCKET_EVENTS.QUESTION_ANSWERED, {
            winner: this.currentWinner,
            correctAnswer: event.correctAnswer,
        });
        // Show winner banner briefly, then begin the countdown
        setTimeout(() => this.scheduleNextQuestion(), ANSWERED_DISPLAY_MS);
    }
    getClientState() {
        return {
            phase: this.state.phase,
            question: this.state.currentQuestion
                ? this.toClientQuestion(this.state.currentQuestion)
                : null,
            currentWinner: this.currentWinner,
            connectedCount: this.players.size,
            nextQuestionIn: this.nextQuestionIn,
        };
    }
    getConnectedCount() {
        return this.players.size;
    }
    getCurrentQuestion() {
        return this.state.currentQuestion;
    }
    getPlayerUsername(userId) {
        return this.players.get(userId)?.username ?? 'Unknown';
    }
    broadcastState(toSocketId) {
        this.broadcast(shared_1.SOCKET_EVENTS.STATE_SYNC, this.getClientState(), toSocketId);
    }
    // ─── Private helpers ──────────────────────────────────────────────────────
    startNextQuestion() {
        const generated = this.questionGenerator.generateRandom();
        const question = {
            id: (0, crypto_1.randomUUID)(),
            display: generated.display,
            difficulty: generated.difficulty,
            answer: generated.answer,
            issuedAt: Date.now(),
            answered: false,
            answeredBy: null,
        };
        this.state.currentQuestion = question;
        this.currentWinner = null;
        this.nextQuestionIn = null;
        this.transitionTo('question_active');
        this.broadcast(shared_1.SOCKET_EVENTS.NEW_QUESTION, this.toClientQuestion(question));
    }
    scheduleNextQuestion() {
        this.transitionTo('next_question');
        let remaining = NEXT_QUESTION_DELAY_MS;
        this.state.countdownInterval = setInterval(() => {
            remaining -= 1000;
            this.nextQuestionIn = remaining;
            this.broadcast(shared_1.SOCKET_EVENTS.NEXT_QUESTION_COUNTDOWN, { startsIn: remaining });
            if (remaining <= 0) {
                clearInterval(this.state.countdownInterval);
                this.state.countdownInterval = null;
            }
        }, 1000);
        this.state.nextQuestionTimeout = setTimeout(() => {
            if (this.players.size > 0) {
                this.startNextQuestion();
            }
            else {
                this.transitionTo('waiting');
            }
        }, NEXT_QUESTION_DELAY_MS);
    }
    transitionTo(phase) {
        if (phase === 'waiting') {
            this.clearTimers();
            this.state.currentQuestion = null;
            this.currentWinner = null;
            this.nextQuestionIn = null;
        }
        this.state.phase = phase;
        this.broadcast(shared_1.SOCKET_EVENTS.STATE_SYNC, this.getClientState());
    }
    clearTimers() {
        if (this.state.nextQuestionTimeout) {
            clearTimeout(this.state.nextQuestionTimeout);
            this.state.nextQuestionTimeout = null;
        }
        if (this.state.countdownInterval) {
            clearInterval(this.state.countdownInterval);
            this.state.countdownInterval = null;
        }
    }
    toClientQuestion(q) {
        return {
            id: q.id,
            display: q.display,
            difficulty: q.difficulty,
            issuedAt: q.issuedAt,
        };
    }
}
exports.GameEngine = GameEngine;
//# sourceMappingURL=GameEngine.js.map