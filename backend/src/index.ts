import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';

import { authRouter } from './routes/auth';
import { matchRouter } from './routes/match';
import { problemRouter } from './routes/problem';
import { rankingRouter } from './routes/ranking';
import { userRouter } from './routes/user';
import { registerSocketHandlers } from './socket';
import { redisClient } from './services/redis';
import { prisma } from './services/prisma';

dotenv.config();

const app = express();
const httpServer = createServer(app);

  // ── Socket.io Setup ───────────────────────────────────────────────────────────
export const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// ── Express Middleware ────────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true,
}));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Global rate limiter
app.use(rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
}));

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/match', matchRouter);
app.use('/api/problem', problemRouter);
app.use('/api/ranking', rankingRouter);
app.use('/api/user', userRouter);

app.get('/health', (_req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

// ── Socket Handlers ───────────────────────────────────────────────────────────
registerSocketHandlers(io);

// ── Boot ──────────────────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT || '4000', 10);

async function main() {
  try {
    await prisma.$connect();
    console.log('[DB] PostgreSQL connected');

    await redisClient.ping();
    console.log('[Cache] Redis connected');

    httpServer.listen(PORT, () => {
      console.log(`\n🚀 CodeClash backend running on port ${PORT}`);
      console.log(`   REST  → http://localhost:${PORT}/api`);
      console.log(`   WS    → ws://localhost:${PORT}\n`);
    });
  } catch (err) {
    console.error('Fatal startup error:', err);
    process.exit(1);
  }
}

main();
