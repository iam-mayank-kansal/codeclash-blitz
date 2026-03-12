# CodeClash.ai

CodeClash.ai is a full-stack competitive coding platform with real-time 1v1 matches, lobby creation, live ready-state flow, code submission, rankings, and a cyber-style frontend.

---

## 1. Project Overview

This project has 4 main parts:

- **Frontend**: Next.js app for auth, lobby, arena, results, and leaderboard
- **Backend**: Express + Socket.IO API server for auth, matches, rankings, and live gameplay
- **PostgreSQL**: stores users, matches, and problems
- **Redis**: stores fast-changing live room state

Main folders:

- [frontend](frontend)
- [backend](backend)
- [docker-compose.yml](docker-compose.yml)

---

## 2. Tech Stack

### Frontend
- Next.js 14
- React
- TypeScript
- Zustand
- Framer Motion
- Tailwind CSS
- Monaco Editor
- Socket.IO client

### Backend
- Node.js
- Express
- TypeScript
- Prisma ORM
- Socket.IO
- Zod
- JWT auth
- bcrypt

### Infrastructure
- Docker Compose
- PostgreSQL
- Redis

---

## 3. Folder Structure

```text
codeclash/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── index.ts
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── socket/
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/
│   │   └── types/
│   ├── next.config.js
│   └── package.json
└── docker-compose.yml
```

---

## 4. How the App Works

## 4.1 Authentication Flow

1. User opens auth page
2. User registers or logs in
3. Backend validates data
4. Backend creates/fetches user in PostgreSQL
5. Backend returns JWT token
6. Frontend stores token and user state

Main files:
- [backend/src/index.ts](backend/src/index.ts)
- [backend/src/middleware/auth.ts](backend/src/middleware/auth.ts)
- [frontend/src/app/auth/page.tsx](frontend/src/app/auth/page.tsx)
- [frontend/src/lib/stores/authStore.ts](frontend/src/lib/stores/authStore.ts)

## 4.2 Lobby Flow

1. Host selects difficulty, topics, and duration
2. Frontend sends `POST /api/match/create`
3. Backend validates payload with Zod
4. Backend selects a problem from DB
5. Backend creates a match in PostgreSQL
6. Backend stores live room state in Redis
7. Host shares room code
8. Another player joins using room code
9. Both players toggle ready
10. Socket event starts countdown
11. Match starts and both clients move to arena

Main files:
- [frontend/src/app/lobby/page.tsx](frontend/src/app/lobby/page.tsx)
- [frontend/src/hooks/useSocket.ts](frontend/src/hooks/useSocket.ts)
- [backend/src/routes/match.ts](backend/src/routes/match.ts)
- [backend/src/socket/index.ts](backend/src/socket/index.ts)
- [backend/src/services/redis.ts](backend/src/services/redis.ts)

## 4.3 Arena Flow

1. Client enters arena route
2. Frontend loads problem using `roomState.problemId`
3. Problem details are fetched from backend
4. Starter code is loaded into editor
5. User writes code and submits
6. Backend loads hidden test cases
7. Backend sends code to execution/judging flow
8. Results are emitted back over sockets
9. Match progress, power-ups, commentary, and end state are updated live

Main files:
- [frontend/src/app/arena/[roomId]/page.tsx](frontend/src/app/arena/[roomId]/page.tsx)
- [backend/src/routes/problem.ts](backend/src/routes/problem.ts)
- [backend/src/socket/index.ts](backend/src/socket/index.ts)

## 4.4 Leaderboard Flow

1. Frontend requests global ranking list
2. Backend returns top users ordered by ELO
3. Frontend renders global ranking table

Main files:
- [frontend/src/app/leaderboard/page.tsx](frontend/src/app/leaderboard/page.tsx)
- [backend/src/routes/ranking.ts](backend/src/routes/ranking.ts)

---

## 5. Database Design

Prisma schema is in [backend/prisma/schema.prisma](backend/prisma/schema.prisma).

### Main models

#### `User`
Stores:
- username
- email
- password hash
- avatar / bio
- elo
- wins / losses
- streaks
- rank

#### `Match`
Stores:
- room code
- player1 and player2
- winner
- difficulty
- topics
- duration
- selected problem
- status
- scores and match stats

#### `Problem`
Stores:
- title
- slug
- description
- difficulty
- topics
- examples
- constraints
- hidden test cases
- starter code
- time limit

#### `MatchSpectator`
Stores spectator membership for matches.

#### `GlobalRanking`
Additional ranking table model exists, though current leaderboard logic reads directly from `User` ordered by `elo`.

---

## 6. Redis Usage

Redis is used for fast live room state.

Stored data includes:
- current room code
- host id
- player1 / player2 state
- readiness flags
- selected problem id
- spectators
- room status
- timer-related live state

Reason:
- Room state changes often
- Redis is faster for temporary/live state than SQL for every socket event

---

## 7. API Summary

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Match
- `POST /api/match/create`
- `POST /api/match/join`
- `GET /api/match/:id`
- `GET /api/match/history/:userId`

### Problem
- `GET /api/problem`
- `GET /api/problem/by-id/:id`
- `GET /api/problem/:slug`

### Ranking
- `GET /api/ranking/global`
- `GET /api/ranking/user/:userId`

---

## 8. Socket Events Summary

### Room events
- `room:join`
- `room:player_joined`
- `room:state`
- `room:ready_toggle`
- `room:ready_state`
- `room:countdown_start`

### Match events
- `match:start`
- `match:submit`
- `match:judging_start`
- `match:submission_result`
- `match:progress_update`
- `match:end`
- `match:powerup_earned`
- `match:powerup_applied`
- `match:ai_comment`

Main socket logic:
- [backend/src/socket/index.ts](backend/src/socket/index.ts)
- [frontend/src/hooks/useSocket.ts](frontend/src/hooks/useSocket.ts)

---

## 9. Local Development

## 9.1 Start with Docker

From project root:

```bash
docker compose up -d --build
```

Because of host port conflicts, the working mapped ports used during debugging were:

- Frontend: `3100`
- Backend: `4100`
- PostgreSQL: `55432`
- Redis: `56379`

See [docker-compose.yml](docker-compose.yml).

## 9.2 Seed problems

From [backend](backend):

```bash
npm run prisma:seed
```

Seed file:
- [backend/prisma/seed.js](backend/prisma/seed.js)

## 9.3 Useful backend setup steps

Typical Prisma steps:

```bash
npm run prisma:generate
npx prisma db push
npm run prisma:seed
```

---

## 10. Environment Notes

Important backend values were configured in:
- [backend/.env](backend/.env)

Important frontend values were configured in:
- [frontend/.env.local](frontend/.env.local)

Examples of important config:
- `DATABASE_URL`
- `REDIS_URL`
- `JWT_SECRET`
- `FRONTEND_URL`
- `NEXT_PUBLIC_BACKEND_URL`
- `NEXT_PUBLIC_WS_URL`

---

## 11. Problems Found During Debugging and How They Were Solved

This section explains the full process flow from first error to final fixes.

## 11.1 Prisma `P1001` database connection error

### Error
Backend failed with Prisma database connection error.

### Cause
PostgreSQL was not reachable from the backend environment.

### What was checked
- Docker/container health
- compose services
- backend startup logs

### Fix
- Started and verified Docker services
- Ensured PostgreSQL and Redis containers were up

---

## 11.2 Port conflicts

### Error
Containers could not bind to ports because host ports were already in use.

### Cause
Common dev ports were occupied by local services.

### Fix
Changed host ports in [docker-compose.yml](docker-compose.yml):
- frontend → `3100`
- backend → `4100`
- postgres → `55432`
- redis → `56379`

### Result
All containers could run together.

---

## 11.3 Backend container crash due to OpenSSL / Prisma runtime issue

### Error
Backend image started but Prisma native engine failed.

### Cause
The Alpine-based image was missing the OpenSSL setup Prisma needed.

### Fix
Changed backend image to Debian slim and installed OpenSSL in:
- [backend/Dockerfile](backend/Dockerfile)

### Result
Backend connected properly to PostgreSQL and Redis.

---

## 11.4 Frontend Docker build issue

### Error
Frontend standalone build output was not aligned with Docker setup.

### Fix
Added standalone output in:
- [frontend/next.config.js](frontend/next.config.js)

### Result
Frontend container build became consistent.

---

## 11.5 CORS error on register

### Error
Browser showed CORS error when trying to register.

### Real cause
There were actually 2 issues:

1. Invalid CORS setup
2. Backend crash caused by missing DB schema/tables

### CORS problem
Using wildcard origin with credentials is invalid.

### Fix
Updated CORS logic in:
- [backend/src/index.ts](backend/src/index.ts)

Used allowlist-based origin handling and added frontend origin config through:
- [backend/.env](backend/.env)
- [docker-compose.yml](docker-compose.yml)

### Result
Preflight requests started returning proper CORS headers.

---

## 11.6 Missing `users` table / schema not pushed

### Error
Register route failed because table `public.users` did not exist.

### Cause
Database schema was not yet created in PostgreSQL.

### Fix
Ran Prisma schema sync.

### Result
Register route returned `201 Created` successfully.

---

## 11.7 1-minute duration validation issue

### Error
UI allowed 1 minute, but backend still acted like minimum duration was 300 seconds.

### Cause
Backend code had already been changed to allow `60`, but the running backend had stale code.

### Fix
Rebuilt backend container.

Relevant file:
- [backend/src/routes/match.ts](backend/src/routes/match.ts)

### Result
1-minute matches worked.

---

## 11.8 Ready state worked but arena did not open

### Error
Both players became ready, but match did not move into the arena screen correctly.

### Cause
Frontend lobby socket hook was created without the active room code, so navigation on `match:start` did not happen correctly.

### Fix
Passed current room code into socket hook in:
- [frontend/src/app/lobby/page.tsx](frontend/src/app/lobby/page.tsx)

### Result
After countdown, clients moved into the arena.

---

## 11.9 No question/problem in match

### Error
Match started without a question.

### Cause
Problem selection originally only used exact difficulty + topic match. If no exact match existed, room could be created without a problem.

### Fix
Updated [backend/src/routes/match.ts](backend/src/routes/match.ts) so selection falls back in this order:
1. exact difficulty + topics
2. same difficulty
3. any problem

Also seeded problems using:
- [backend/prisma/seed.js](backend/prisma/seed.js)

### Result
Newly created matches get a problem.

---

## 11.10 Leaderboard issues

### Errors
- Rank numbers were recalculated incorrectly after filtering
- Username linked to a missing profile page

### Fix
Updated [frontend/src/app/leaderboard/page.tsx](frontend/src/app/leaderboard/page.tsx):
- use backend `position`
- remove broken profile link

### Result
Leaderboard behaves more reliably.

---

## 12. Current Known Limitations

- Only a small number of seed problems currently exist
- Topic-specific matching is limited by available problem data
- Profile page route is not implemented
- Leaderboard currently reads from users directly rather than a separate ranking sync process

---

## 13. Recommended Next Improvements

1. Add many more seeded problems across all topic groups
2. Add a real profile page
3. Add proper migrations workflow
4. Add test coverage for match creation and socket events
5. Add better error reporting in frontend UI
6. Add production-ready deployment docs
7. Add leaderboard caching if traffic grows

---

## 14. Quick Troubleshooting Guide

### If Docker backend does not start
Check:
- container logs
- DB connection string
- OpenSSL availability in backend image

### If register shows CORS error
Check:
- backend logs
- allowed frontend origins
- whether backend is crashing for another reason

### If no problem appears in arena
Check:
- whether the match was created before problem seeding/fallback fix
- whether `problemId` exists in room state
- whether `/api/problem/by-id/:id` returns data

### If leaderboard looks wrong
Check:
- `/api/ranking/global`
- frontend rendering logic
- backend ordering by `elo`

---

## 15. Important Files to Read First

### Backend
- [backend/src/index.ts](backend/src/index.ts)
- [backend/src/routes/match.ts](backend/src/routes/match.ts)
- [backend/src/routes/problem.ts](backend/src/routes/problem.ts)
- [backend/src/routes/ranking.ts](backend/src/routes/ranking.ts)
- [backend/src/socket/index.ts](backend/src/socket/index.ts)
- [backend/prisma/schema.prisma](backend/prisma/schema.prisma)
- [backend/prisma/seed.js](backend/prisma/seed.js)

### Frontend
- [frontend/src/app/auth/page.tsx](frontend/src/app/auth/page.tsx)
- [frontend/src/app/lobby/page.tsx](frontend/src/app/lobby/page.tsx)
- [frontend/src/app/arena/[roomId]/page.tsx](frontend/src/app/arena/[roomId]/page.tsx)
- [frontend/src/app/results/[matchId]/page.tsx](frontend/src/app/results/[matchId]/page.tsx)
- [frontend/src/app/leaderboard/page.tsx](frontend/src/app/leaderboard/page.tsx)
- [frontend/src/hooks/useSocket.ts](frontend/src/hooks/useSocket.ts)
- [frontend/src/lib/stores/matchStore.ts](frontend/src/lib/stores/matchStore.ts)

---

## 16. Final Summary

Main issues fixed during the debugging process:
- database connectivity
- Docker port conflicts
- Prisma runtime image issue
- invalid CORS configuration
- missing DB schema
- stale backend rebuild issue
- lobby navigation on match start
- missing fallback problem selection
- leaderboard UI inconsistencies

After fixes:
- registration works
- services run together
- 1-minute matches work
- ready flow starts the arena
- new matches get a problem
- leaderboard works more cleanly

---

## 17. Maintenance Note

If a room was created before the latest problem-selection fix, create a **new room** instead of reusing the old one. Old room state may still not contain a valid `problemId`.
