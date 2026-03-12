'use client';

import { motion, HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

type Variant = 'blue' | 'pink' | 'green' | 'ghost';

interface CyberButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: Variant;
  size?:    'sm' | 'md' | 'lg';
  loading?: boolean;
  glow?:    boolean;
  children?: React.ReactNode;
}

const variantClasses: Record<Variant, string> = {
  blue:  'border-cyber-blue  text-cyber-blue  hover:bg-cyber-blue  hover:text-cyber-bg hover:shadow-[0_0_24px_rgba(0,212,255,0.7)]',
  pink:  'border-cyber-pink  text-cyber-pink  hover:bg-cyber-pink  hover:text-white    hover:shadow-[0_0_24px_rgba(255,45,120,0.7)]',
  green: 'border-cyber-green text-cyber-green hover:bg-cyber-green hover:text-cyber-bg hover:shadow-[0_0_24px_rgba(0,255,136,0.7)]',
  ghost: 'border-gray-700    text-gray-400    hover:border-gray-500 hover:text-gray-200',
};

const sizeClasses = {
  sm:  'px-4 py-1.5 text-xs',
  md:  'px-6 py-2.5 text-sm',
  lg:  'px-8 py-3.5 text-base',
};

export function CyberButton({
  variant = 'blue', size = 'md', loading = false, glow = false,
  className, children, disabled, ...props
}: CyberButtonProps) {
  return (
    <motion.button
      whileHover={{ scale: disabled || loading ? 1 : 1.03 }}
      whileTap={{   scale: disabled || loading ? 1 : 0.97 }}
      disabled={disabled || loading}
      className={cn(
        'relative inline-flex items-center justify-center gap-2',
        'font-display font-semibold tracking-[0.15em] uppercase',
        'border bg-transparent transition-all duration-200 clip-corner',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        glow && variant === 'blue' && 'animate-glow-pulse',
        className,
      )}
      {...props}
    >
      {loading && (
        <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      )}
      {children}
    </motion.button>
  );
}
