"use strict";
// ─── Difficulty ──────────────────────────────────────────────────────────────
Object.defineProperty(exports, "__esModule", { value: true });
exports.SOCKET_EVENTS = void 0;
// ─── Socket Event Names (typed constants) ────────────────────────────────────
exports.SOCKET_EVENTS = {
    // client → server
    JOIN: 'join',
    REJOIN: 'rejoin',
    SUBMIT_ANSWER: 'submit_answer',
    REQUEST_STATE: 'request_state',
    // server → client
    STATE_SYNC: 'state_sync',
    NEW_QUESTION: 'new_question',
    QUESTION_ANSWERED: 'question_answered',
    NEXT_QUESTION_COUNTDOWN: 'next_question_countdown',
    LEADERBOARD_UPDATE: 'leaderboard_update',
    SUBMISSION_ACK: 'submission_ack',
    PLAYER_COUNT_UPDATE: 'player_count_update',
    ERROR: 'error',
};
//# sourceMappingURL=shared.js.map