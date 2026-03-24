# Competitive Math Quiz

A real-time multiplayer math quiz where users race to be the first to answer dynamically generated math problems. Built as an interview project.

---

## Tech Stack

| Layer              | Technology                                    |
| ------------------ | --------------------------------------------- |
| Frontend           | Next.js 16 (App Router), React 19, TypeScript |
| Backend            | Node.js, Express (custom server), Socket.io   |
| Cache / Race guard | Redis (SETNX + BullMQ queue)                  |
| Database           | PostgreSQL 16 + TypeORM (migrations)          |
| Reverse proxy      | Nginx                                         |
| Containerisation   | Docker + Docker Compose                       |
| Testing            | Jest, ts-jest, React Testing Library (TDD)    |

---

## Running Locally

### With Docker (recommended)

```bash
cp .env.example .env        # configure credentials
docker compose up --build   # starts app, postgres, redis, nginx
```

App is served at **http://localhost** (port 80 via Nginx).

### Without Docker (dev mode)

Requires a local PostgreSQL and Redis instance matching the values in `.env`.

```bash
npm install
npm run dev     # starts the custom Express + Socket.io server
```

App runs at **http://localhost:3000**.

### Run tests

```bash
npm test              # run all tests once
npm run test:watch    # watch mode
```

---

## Environment Variables

| Variable                 | Default              | Description                                |
| ------------------------ | -------------------- | ------------------------------------------ |
| `PORT`                   | `3000`               | Port the Node.js server listens on         |
| `DB_HOST`                | `postgres`           | PostgreSQL host                            |
| `DB_PORT`                | `5432`               | PostgreSQL port                            |
| `DB_USER`                | `caimera`            | PostgreSQL user                            |
| `DB_PASSWORD`            | —                    | PostgreSQL password (required)             |
| `DB_NAME`                | `caimera`            | PostgreSQL database name                   |
| `REDIS_URL`              | `redis://redis:6379` | Redis connection URL                       |
| `NEXT_QUESTION_DELAY_MS` | `5000`               | Countdown between questions (ms)           |
| `NEXT_PUBLIC_SERVER_URL` | `""`                 | Socket.io server URL (empty = same origin) |

---

## Architecture Overview

```
Browser (React)
    │  WebSocket / HTTP long-poll (Socket.io)
    ▼
Nginx (port 80)
    │  reverse proxy — WebSocket upgrade headers
    ▼
Express + Next.js + Socket.io  (port 3000)
    ├── Next.js handles all page routes (/  /game)
    └── Socket.io handles all real-time events
            │
            ├── GameEngine          (state machine)
            ├── SubmissionHandler   (Redis SETNX race guard)
            ├── QuestionGenerator   (algorithmic questions)
            ├── InMemoryLeaderboard (hot read layer)
            └── ScoreWriteWorker    (BullMQ → PostgreSQL)
                        │
                ┌───────┴────────┐
             Redis              PostgreSQL
         (SETNX locks,       (users, scores
          BullMQ queue,        tables via
          leaderboard cache)   TypeORM)
```

---

## Game Flow

### 1. User joins

- First visit: `UsernameModal` prompts for a nickname.
- A UUID is generated via `crypto.randomUUID()` and saved to `localStorage` along with the nickname (`caimera_user_id`, `caimera_nickname`).
- Socket connects and emits a `join` event `{ userId, username }`.
- On reconnect (page reload, network blip): socket emits `rejoin` with the same UUID — the server restores the session and sends a full `state_sync` so the client re-enters mid-game seamlessly.
- **Leave Game** button calls `clearIdentity()` which removes both keys from `localStorage`. The server retains the score record (orphaned — no one can reclaim it), so the leaderboard history is preserved.

### 2. Question lifecycle

```
waiting ──► question_active ──► answered ──► next_question ──► question_active ──► ...
                                                 ▲                    │
                                                 └────────────────────┘
```

| Phase             | Meaning                                 |
| ----------------- | --------------------------------------- |
| `waiting`         | No players connected                    |
| `question_active` | Question is live, accepting submissions |
| `answered`        | Winner banner shown (2 s)               |
| `next_question`   | 5-second countdown before next question |

`GameEngine` owns all phase transitions and fires them via the `broadcast` function, which calls `io.emit()` (all clients) or `io.to(socketId).emit()` (single client).

### 3. Question generation

`QuestionGenerator` produces three difficulty tiers, all with guaranteed integer answers:

| Tier   | Operations                        | Range | Example             |
| ------ | --------------------------------- | ----- | ------------------- |
| Easy   | `+` `-` `×`                       | 1–20  | `14 + 7 = ?`        |
| Medium | `+` `-` `×` `÷` (safe), two ops   | 1–50  | `(8 + 12) × 3 = ?`  |
| Hard   | Three ops, nested parens, squares | 1–30  | `4² + (10 - 7) = ?` |

Division is always generated backwards (pick quotient → pick divisor → compute dividend) so the result is always a whole number. Each difficulty tier uses a **strategy pattern** (`IQuestionTemplate`) making it easy to add new question types without touching existing code.

### 4. Concurrency — detecting the first correct answer

This is the core challenge. Two players can submit simultaneously and only one should win.

**Solution: Redis `SET NX EX` (atomic first-write)**

```
SET question:{questionId}:winner {userId} EX 60 NX
```

- `NX` — only sets the key if it does **not** already exist. Redis guarantees this is atomic.
- `EX 60` — key auto-expires after 60 seconds as a safety cleanup.
- Returns `"OK"` if this process claimed the slot, `null` if already taken.

**Full submission flow in `SubmissionHandler`:**

```
Client submits answer
        │
        ▼
[Guard] Is phase === 'question_active'?         NO  → reject INVALID_PHASE
[Guard] Does questionId match current question? NO  → reject QUESTION_MISMATCH
[Guard] Is answer a finite integer?             NO  → reject INVALID_ANSWER
        │
        ▼
redis.set(key, userId, 'EX', 60, 'NX')
        │
   null ◄─────────────── "OK"
    │                      │
    ▼                      ▼
reject TOO_SLOW     Validate answer
                         │
                   wrong ◄──── correct
                    │              │
                    ▼              ▼
              redis.del(key)   emit winner event
              reject WRONG     GameEngine.onWinner()
```

The Redis lock is released (`DEL`) on a wrong answer so that other players can still claim the slot. This is safe across multiple Node.js processes (horizontal scaling) without any application-level mutex.

### 5. Write architecture — decoupling game loop from DB

The game loop must never block on a slow database write. The pattern used:

```
SubmissionHandler
    └── GameEventEmitter.emit('winner', event)
            │
            ├── GameEngine.onWinner()        ← synchronous, updates in-memory state, broadcasts to all clients
            └── scoreQueue.add(job)          ← BullMQ enqueues to Redis
                        │
                        ▼
                ScoreWriteWorker (BullMQ)
                        │
                        ├── LeaderboardRepository.recordWin()  → PostgreSQL upsert
                        └── ScoreEntity.save()                 → append win history row
```

- `InMemoryLeaderboardRepository` is always the read source during gameplay (fast, no I/O).
- `LeaderboardRepository` (TypeORM) is write-only during a game, called asynchronously by the BullMQ worker.
- BullMQ handles retries (3 attempts, exponential backoff) if the DB write fails.

### 6. Network resilience

Socket.io is configured with:

- `reconnectionAttempts: Infinity` — keeps trying forever
- Delay: 500 ms → 3000 ms (exponential backoff)
- Automatic transport fallback: WebSocket → HTTP long-polling

On reconnect the client emits `rejoin`. The server:

1. Cancels the 30-second grace timer (streak is preserved)
2. Re-registers the session with the new socket ID
3. Emits `state_sync` with the full current game state to that socket only

The `ConnectionStatus` component shows a green/yellow/red indicator so users always know their connection state.

---

## Project Structure

```
caimera/
├── server/                        # Node.js server (compiled separately from Next.js)
│   ├── index.ts                   # Bootstrap: Express + Next.js + Socket.io
│   ├── socket/socketHandler.ts    # All Socket.io event listeners
│   ├── game/
│   │   ├── GameEngine.ts          # State machine + round lifecycle
│   │   ├── QuestionGenerator.ts   # Algorithmic question factory (strategy pattern)
│   │   ├── SubmissionHandler.ts   # Redis SETNX race condition guard
│   │   └── GameEventEmitter.ts    # Internal event bus (Node EventEmitter)
│   ├── leaderboard/
│   │   ├── InMemoryLeaderboardRepository.ts   # Hot read layer
│   │   └── LeaderboardRepository.ts           # TypeORM PostgreSQL writes
│   ├── queue/ScoreWriteWorker.ts  # BullMQ worker for async DB writes
│   ├── user/UserRepository.ts     # TypeORM user upsert
│   ├── db/
│   │   ├── entities/              # TypeORM entities (UserEntity, ScoreEntity)
│   │   ├── migrations/            # SQL migrations (run automatically on start)
│   │   └── dataSource.ts          # TypeORM DataSource config
│   ├── redis/redisClient.ts       # ioredis singleton
│   ├── interfaces/                # Service/repository interfaces (SOLID DIP)
│   └── errors/AppError.ts         # Typed error hierarchy
│
├── src/
│   ├── app/
│   │   ├── page.tsx               # Landing page
│   │   └── game/page.tsx          # Game room (single shared URL for all players)
│   ├── components/
│   │   ├── game/                  # QuestionDisplay, AnswerInput, WinnerBanner, CountdownTimer
│   │   ├── leaderboard/           # Leaderboard, LeaderboardRow
│   │   └── ui/                    # ConnectionStatus, UsernameModal
│   ├── hooks/
│   │   ├── useSocket.ts           # Socket singleton + join/rejoin lifecycle
│   │   ├── useGameState.ts        # Derived game state from socket events
│   │   └── useLeaderboard.ts      # Leaderboard from socket events
│   ├── lib/
│   │   ├── identity.ts            # localStorage UUID + nickname helpers
│   │   ├── socket.ts              # Client socket singleton
│   │   └── constants.ts           # Reconnection config
│   └── types/shared.ts            # Types shared between client and server (NO answer field)
│
├── __tests__/
│   ├── server/                    # QuestionGenerator, SubmissionHandler, GameEngine, LeaderboardService
│   └── client/                    # AnswerInput component
│
├── Dockerfile                     # Multi-stage build (deps → builder → runner)
├── docker-compose.yml             # app + postgres + redis + nginx
├── nginx.conf                     # Reverse proxy with WebSocket upgrade headers
└── tsconfig.server.json           # Separate TS config for server (decorators, commonjs)
```

---

## Socket.io Event Reference

### Client → Server

| Event           | Payload                  | When                                       |
| --------------- | ------------------------ | ------------------------------------------ |
| `join`          | `{ userId, username }`   | First connection                           |
| `rejoin`        | `{ userId, username }`   | Reconnection with existing identity        |
| `submit_answer` | `{ questionId, answer }` | Player submits an answer                   |
| `request_state` | `{}`                     | Request full state snapshot (on reconnect) |

### Server → Client

| Event                     | Payload                      | When                                   |
| ------------------------- | ---------------------------- | -------------------------------------- |
| `state_sync`              | Full `GameState`             | On join, rejoin, or state request      |
| `new_question`            | `ClientQuestion` (no answer) | New round starts                       |
| `question_answered`       | `{ winner, correctAnswer }`  | Broadcast to all when someone wins     |
| `next_question_countdown` | `{ startsIn: ms }`           | Ticked every second during countdown   |
| `leaderboard_update`      | `LeaderboardEntry[]`         | After each round                       |
| `submission_ack`          | `{ accepted, message }`      | Private reply to the submitting player |
| `player_count_update`     | `{ count }`                  | When anyone joins or leaves            |

---

## Database Schema

### `users` table

Aggregate win/streak record per player. Upserted by the BullMQ worker after each round.

| Column                    | Type           | Description                    |
| ------------------------- | -------------- | ------------------------------ |
| `userId`                  | VARCHAR(36) PK | Client-generated UUID          |
| `username`                | VARCHAR(50)    | Display name                   |
| `wins`                    | INT            | Total wins                     |
| `streak`                  | INT            | Current consecutive win streak |
| `totalAttempts`           | INT            | Total rounds participated in   |
| `createdAt` / `updatedAt` | TIMESTAMPTZ    | Managed by TypeORM             |

### `scores` table

One row per win event — immutable history log.

| Column        | Type        | Description                            |
| ------------- | ----------- | -------------------------------------- |
| `id`          | UUID PK     | Auto-generated                         |
| `userId`      | VARCHAR(36) | FK to users                            |
| `questionId`  | VARCHAR(36) | The question that was answered         |
| `solveTimeMs` | INT         | How fast the answer was submitted (ms) |
| `createdAt`   | TIMESTAMPTZ | Timestamp of the win                   |

---

## Design Principles

- **SOLID**: Each class has one responsibility. `GameEngine` manages state, `SubmissionHandler` manages validation, `QuestionGenerator` manages question creation. All depend on interfaces, not concrete classes.
- **DRY**: Socket event names defined once in `src/types/shared.ts` and imported on both client and server.
- **KISS**: Single in-memory flag per question (Redis key) rather than complex locking mechanisms. BullMQ over a custom retry queue.
- **Type boundary**: `server/types.ts` contains `ServerQuestion` with the `answer` field. `src/types/shared.ts` contains `ClientQuestion` without it. TypeScript prevents the answer from ever being sent to a client.
- **TDD**: All core server modules (`QuestionGenerator`, `SubmissionHandler`, `GameEngine`, `LeaderboardService`) had tests written before implementation. 46 tests, all passing.
