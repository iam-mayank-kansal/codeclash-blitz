import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { POWER_UP_DEFS, type RankTier, type Difficulty } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export function formatMs(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export const RANK_CONFIG: Record<RankTier, { color: string; bg: string; border: string; label: string }> = {
  BRONZE:   { color: '#cd7f32', bg: 'rgba(205,127,50,0.1)',  border: 'rgba(205,127,50,0.4)',  label: 'Bronze'   },
  SILVER:   { color: '#c0c0c0', bg: 'rgba(192,192,192,0.1)', border: 'rgba(192,192,192,0.4)', label: 'Silver'   },
  GOLD:     { color: '#ffd700', bg: 'rgba(255,215,0,0.1)',   border: 'rgba(255,215,0,0.4)',   label: 'Gold'     },
  PLATINUM: { color: '#00d4ff', bg: 'rgba(0,212,255,0.1)',   border: 'rgba(0,212,255,0.4)',   label: 'Platinum' },
  DIAMOND:  { color: '#9b59ff', bg: 'rgba(155,89,255,0.1)',  border: 'rgba(155,89,255,0.4)',  label: 'Diamond'  },
  MASTER:   { color: '#ff2d78', bg: 'rgba(255,45,120,0.1)',  border: 'rgba(255,45,120,0.4)',  label: 'Master'   },
};

export const DIFFICULTY_CONFIG: Record<Difficulty, { color: string; label: string }> = {
  EASY:   { color: '#00ff88', label: 'Easy'   },
  MEDIUM: { color: '#ffe600', label: 'Medium' },
  HARD:   { color: '#ff2d78', label: 'Hard'   },
};

export const DSA_TOPICS = [
  'Arrays', 'Strings', 'Linked Lists', 'Trees', 'Graphs',
  'Dynamic Programming', 'Recursion', 'Sorting', 'Binary Search',
  'Greedy', 'Backtracking', 'Stacks & Queues', 'Hash Maps', 'Heaps',
  'Trie', 'Bit Manipulation', 'Math', 'Two Pointers', 'Sliding Window',
] as const;

export const LANGUAGES = [
  { id: 'javascript', label: 'JavaScript', ext: 'js'  },
  { id: 'typescript', label: 'TypeScript', ext: 'ts'  },
  { id: 'python',     label: 'Python',     ext: 'py'  },
  { id: 'java',       label: 'Java',       ext: 'java'},
  { id: 'cpp',        label: 'C++',        ext: 'cpp' },
  { id: 'go',         label: 'Go',         ext: 'go'  },
] as const;

export function getRankIcon(rank: RankTier): string {
  const icons: Record<RankTier, string> = {
    BRONZE: '🥉', SILVER: '🥈', GOLD: '🥇',
    PLATINUM: '💎', DIAMOND: '💠', MASTER: '👑',
  };
  return icons[rank];
}

export function winRate(wins: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((wins / total) * 100);
}

export { POWER_UP_DEFS };
