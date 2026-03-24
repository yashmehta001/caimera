"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = void 0;
class AppError extends Error {
    constructor(code, message) {
        super(message);
        this.code = code;
        this.name = 'AppError';
        Object.setPrototypeOf(this, AppError.prototype);
    }
    toClientPayload() {
        return { code: this.code, message: this.message };
    }
}
exports.AppError = AppError;
//# sourceMappingURL=AppError.js.map