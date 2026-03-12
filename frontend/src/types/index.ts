// ── User & Auth ────────────────────────────────────────────────────────────────
export type RankTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND' | 'MASTER';

export interface User {
  id:           string;
  username:     string;
  email:        string;
  avatar?:      string;
  bio?:         string;
  elo:          number;
  rank:         RankTier;
  totalMatches: number;
  wins:         number;
  losses:       number;
  winStreak:    number;
  maxWinStreak: number;
  createdAt?:   string;
}

// ── Match & Room ────────────────────────────────────────────────────────────────
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type MatchStatus = 'WAITING' | 'READY_CHECK' | 'ACTIVE' | 'COMPLETED' | 'ABANDONED';

export interface RoomPlayer {
  userId:   string;
  username: string;
  ready:    boolean;
}

export interface RoomState {
  matchId:      string;
  roomCode:     string;
  hostId:       string;
  player1:      RoomPlayer;
  player2:      RoomPlayer | null;
  difficulty:   Difficulty;
  topics:       string[];
  durationSecs: number;
  totalProblems?: number;
  problemIds?: string[];
  solvedProblemIndexes?: number[];
  currentProblemIndex?: number;
  executionProvider?: 'PISTON' | 'JUDGE0';
  problemId:    string | null;
  status:       MatchStatus;
  spectators:   { userId: string; username: string }[];
  startedAt?:   number;
}

// ── Problem ────────────────────────────────────────────────────────────────────
export interface ProblemExample {
  input:       string;
  output:      string;
  explanation?: string;
}

export interface Problem {
  id:           string;
  slug:         string;
  title:        string;
  description:  string;
  difficulty:   Difficulty;
  topics:       string[];
  examples:     ProblemExample[];
  constraints:  string[];
  starterCode:  Record<string, string>;
  timeLimitMs:  number;
}

// ── Code Execution ─────────────────────────────────────────────────────────────
export type Language = 'javascript' | 'typescript' | 'python' | 'java' | 'cpp' | 'go' | 'rust';

export interface TestResult {
  passed:         boolean;
  input:          string;
  expectedOutput: string;
  actualOutput:   string;
  wallTimeMs:     number;
  error?:         string;
}

// ── Scoring ────────────────────────────────────────────────────────────────────
export interface ClashScoreBreakdown {
  correctness: number;
  efficiency:  number;
  speed:       number;
  penalty:     number;
  total:       number;
}

export interface MatchEndPayload {
  winnerId: string | null;
  matchId:  string;
  scores: {
    player1: ClashScoreBreakdown;
    player2: ClashScoreBreakdown | null;
  };
}

// ── Power-Ups ─────────────────────────────────────────────────────────────────
export type PowerUpType = 'FREEZE_5S' | 'HIDE_SYNTAX' | 'EXTRA_TIME_30S' | 'BLUR_EDITOR';

export interface PowerUp {
  type:     PowerUpType;
  label:    string;
  icon:     string;
  color:    string;
  duration: number;
}

export const POWER_UP_DEFS: Record<PowerUpType, Omit<PowerUp, 'type'>> = {
  FREEZE_5S:       { label: 'Screen Freeze',     icon: '❄️',  color: '#00d4ff', duration: 5000 },
  HIDE_SYNTAX:     { label: 'Blind Code',        icon: '🙈',  color: '#9b59ff', duration: 8000 },
  EXTRA_TIME_30S:  { label: '+30s Time',         icon: '⏱️',  color: '#00ff88', duration: 0    },
  BLUR_EDITOR:     { label: 'Blur Editor',       icon: '🌀',  color: '#ff2d78', duration: 6000 },
};

// ── Ranking ────────────────────────────────────────────────────────────────────
export interface RankedUser {
  position:  number;
  id:        string;
  username:  string;
  avatar?:   string;
  elo:       number;
  wins:      number;
  losses:    number;
  rank:      RankTier;
  winStreak: number;
}

// ── AI Commentator ────────────────────────────────────────────────────────────
export interface AIComment {
  comment:   string;
  timestamp: number;
  userId:    string;
}
