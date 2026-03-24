import { EventEmitter } from 'events';
import { WinnerEvent } from '../types';

export interface GameEvents {
  winner: (event: WinnerEvent) => void;
}

class GameEventEmitter extends EventEmitter {
  emitWinner(event: WinnerEvent): void {
    this.emit('winner', event);
  }

  onWinner(listener: GameEvents['winner']): this {
    return this.on('winner', listener);
  }
}

export const gameEvents = new GameEventEmitter();
