'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface CyberCardProps {
  children:      React.ReactNode;
  className?:    string;
  glowColor?:    'blue' | 'pink' | 'green' | 'none';
  hover?:        boolean;
  onClick?:      () => void;
}

const glowStyles: Record<string, string> = {
  blue:  'hover:shadow-[0_0_20px_rgba(0,212,255,0.15)] hover:border-cyber-blue/50',
  pink:  'hover:shadow-[0_0_20px_rgba(255,45,120,0.15)] hover:border-cyber-pink/50',
  green: 'hover:shadow-[0_0_20px_rgba(0,255,136,0.15)] hover:border-cyber-green/50',
  none:  '',
};

export function CyberCard({ children, className, glowColor = 'blue', hover = false, onClick }: CyberCardProps) {
  return (
    <motion.div
      onClick={onClick}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'cyber-card p-4',
        hover && 'cursor-pointer transition-all duration-300',
        hover && glowStyles[glowColor],
        className,
      )}
    >
      {/* Corner accents */}
      <span className="absolute top-0 left-0 w-3 h-3 border-t border-l border-current opacity-60" />
      <span className="absolute top-0 right-0 w-3 h-3 border-t border-r border-current opacity-60" />
      <span className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-current opacity-60" />
      {children}
    </motion.div>
  );
}
