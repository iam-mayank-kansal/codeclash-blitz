import { Router, Request, Response } from 'express';
import { prisma } from '../services/prisma';
import { requireAuth } from '../middleware/auth';

export const problemRouter = Router();

// GET /api/problem/by-id/:id — Get full problem by id (no test cases for users)
problemRouter.get('/by-id/:id', requireAuth, async (req: Request, res: Response) => {
  const problem = await prisma.problem.findUnique({
    where: { id: req.params.id },
    select: {
      id: true, slug: true, title: true, description: true,
      difficulty: true, topics: true, examples: true,
      constraints: true, starterCode: true, timeLimitMs: true,
    },
  });
  if (!problem) { res.status(404).json({ error: 'Problem not found' }); return; }
  res.json({ problem });
});

// GET /api/problem — List problems
problemRouter.get('/', requireAuth, async (req: Request, res: Response) => {
  const { difficulty, topic } = req.query;
  const where: Record<string, unknown> = {};
  if (difficulty) where.difficulty = difficulty;
  if (topic)      where.topics = { has: topic };

  const problems = await prisma.problem.findMany({
    where,
    select: { id: true, slug: true, title: true, difficulty: true, topics: true },
    orderBy: { title: 'asc' },
  });
  res.json({ problems });
});

// GET /api/problem/:slug — Get full problem (no test cases for users)
problemRouter.get('/:slug', requireAuth, async (req: Request, res: Response) => {
  const problem = await prisma.problem.findUnique({
    where: { slug: req.params.slug },
    select: {
      id: true, slug: true, title: true, description: true,
      difficulty: true, topics: true, examples: true,
      constraints: true, starterCode: true, timeLimitMs: true,
      // NEVER expose testCases to clients
    },
  });
  if (!problem) { res.status(404).json({ error: 'Problem not found' }); return; }
  res.json({ problem });
});
