'use client';

import { cn } from '@/lib/utils';
import type { RankTier, Difficulty } from '@/types';
import { RANK_CONFIG, DIFFICULTY_CONFIG, getRankIcon } from '@/lib/utils';

interface RankBadgeProps {
  rank:      RankTier;
  showIcon?: boolean;
  className?: string;
}

export function RankBadge({ rank, showIcon = true, className }: RankBadgeProps) {
  const cfg = RANK_CONFIG[rank];
  return (
    <span
      className={cn('rank-badge', className)}
      style={{ color: cfg.color, background: cfg.bg, border: `1px solid ${cfg.border}` }}
    >
      {showIcon && <span>{getRankIcon(rank)}</span>}
      {cfg.label}
    </span>
  );
}

interface DifficultyBadgeProps {
  difficulty: Difficulty;
  className?: string;
}

export function DifficultyBadge({ difficulty, className }: DifficultyBadgeProps) {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  return (
    <span
      className={cn('rank-badge', className)}
      style={{ color: cfg.color, background: `${cfg.color}15`, border: `1px solid ${cfg.color}40` }}
    >
      {cfg.label}
    </span>
  );
}

interface NeonTextProps {
  children: React.ReactNode;
  color?:   'blue' | 'pink' | 'green' | 'yellow';
  className?: string;
}

export function NeonText({ children, color = 'blue', className }: NeonTextProps) {
  const colorClass = {
    blue:   'text-glow-blue  text-cyber-blue',
    pink:   'text-glow-pink  text-cyber-pink',
    green:  'text-glow-green text-cyber-green',
    yellow: 'text-yellow-300',
  }[color];
  return <span className={cn(colorClass, className)}>{children}</span>;
}
