"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gameEvents = void 0;
const events_1 = require("events");
class GameEventEmitter extends events_1.EventEmitter {
    emitWinner(event) {
        this.emit('winner', event);
    }
    onWinner(listener) {
        return this.on('winner', listener);
    }
}
exports.gameEvents = new GameEventEmitter();
//# sourceMappingURL=GameEventEmitter.js.map