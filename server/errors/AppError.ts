import { AppErrorCode } from '../types';

export class AppError extends Error {
  constructor(
    public readonly code: AppErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
    Object.setPrototypeOf(this, AppError.prototype);
  }

  toClientPayload(): { code: string; message: string } {
    return { code: this.code, message: this.message };
  }
}
