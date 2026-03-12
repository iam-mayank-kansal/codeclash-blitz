'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Zap, Shield, Trophy, Code2, Users, Cpu, ChevronRight, GitBranch } from 'lucide-react';
import { CyberButton } from '@/components/ui/CyberButton';
import { Navbar } from '@/components/shared/Navbar';

const FEATURES = [
  { icon: Zap,      color: '#00d4ff', title: 'Real-Time Combat',   desc: 'WebSocket-powered 1v1 arenas with zero perceptible lag. Every keystroke matters.' },
  { icon: Code2,    color: '#ff2d78', title: 'Monaco Editor',       desc: 'Full IDE experience with syntax highlighting, IntelliSense, and multi-language support.' },
  { icon: Cpu,      color: '#00ff88', title: 'Piston Judge',         desc: 'Sandboxed code execution against hidden system test cases. Secure and instant verdict.' },
  { icon: Shield,   color: '#9b59ff', title: 'Power-Ups',           desc: 'Sabotage mechanics — freeze screens, hide syntax highlighting, or steal clock time.' },
  { icon: Users,    color: '#ffe600', title: 'Spectator Mode',      desc: 'Watch friends battle live. Cheer them on with real-time code streaming.' },
  { icon: Trophy,   color: '#ff2d78', title: 'Elo Rankings',        desc: 'Dynamic Elo-based matchmaking. Climb from Bronze to Master tier.' },
];

const STATS = [
  { value: '50K+',  label: 'Matches Played' },
  { value: '12K+',  label: 'Active Players' },
  { value: '200+',  label: 'Problems' },
  { value: '15ms',  label: 'Avg Latency' },
];

export default function LandingPage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef });
  const heroY = useTransform(scrollYProgress, [0, 1], ['0%', '20%']);

  return (
    <div className="min-h-screen bg-cyber-bg">
      <Navbar />

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section
        ref={heroRef}
        className="relative min-h-screen flex flex-col items-center justify-center pt-24 pb-16 overflow-hidden"
      >
        {/* Ambient orbs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-cyber-blue/5 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-cyber-pink/5 blur-[100px] pointer-events-none" />

        <motion.div style={{ y: heroY }} className="relative z-10 text-center max-w-5xl mx-auto px-6">
          {/* Pre-title */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 border border-cyber-blue/30 bg-cyber-blue/5 rounded-full mb-8"
          >
            <span className="w-2 h-2 rounded-full bg-cyber-green animate-pulse" />
            <span className="text-cyber-blue text-sm font-display tracking-widest uppercase">
              Live Arenas Online
            </span>
          </motion.div>

          {/* Main heading */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="font-orbitron font-black leading-none mb-6"
          >
            <span className="block text-5xl md:text-7xl lg:text-8xl text-white">
              CODE
            </span>
            <span className="block text-5xl md:text-7xl lg:text-8xl text-cyber-pink text-glow-pink animate-neon-flicker">
              CLASH
            </span>
            <span className="block text-2xl md:text-3xl text-cyber-blue text-glow-blue mt-2">
              .AI
            </span>
          </motion.h1>

          {/* Tagline */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-xl md:text-2xl text-gray-400 font-display max-w-2xl mx-auto mb-12 tracking-wide"
          >
            Real-time 1v1 competitive coding.{' '}
            <span className="text-cyber-blue">E-sports grade arena</span> for developers.
            <br />
            <span className="text-cyber-pink">Outcode. Outrank. Outplay.</span>
          </motion.p>

          {/* CTA buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45 }}
            className="flex flex-wrap items-center justify-center gap-4"
          >
            <Link href="/lobby">
              <CyberButton variant="blue" size="lg" glow className="font-orbitron">
                <Zap size={18} />
                Enter Arena
              </CyberButton>
            </Link>
            <Link href="/auth">
              <CyberButton variant="pink" size="lg">
                Create Account
                <ChevronRight size={16} />
              </CyberButton>
            </Link>
          </motion.div>

          {/* Keyboard hint */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            transition={{ delay: 1 }}
            className="mt-8 text-xs text-gray-600 font-mono tracking-widest uppercase"
          >
            No downloads • Browser-based • Multiple languages
          </motion.p>
        </motion.div>

        {/* Animated code preview */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="relative z-10 mt-16 mx-6 max-w-4xl w-full"
        >
          <div className="absolute -inset-px bg-gradient-to-r from-cyber-blue/20 via-cyber-pink/20 to-cyber-purple/20 rounded-sm blur-lg" />
          <div className="relative cyber-card p-0 overflow-hidden">
            {/* Terminal title bar */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-cyber-border bg-cyber-bg/60">
              <span className="w-3 h-3 rounded-full bg-cyber-red/80" />
              <span className="w-3 h-3 rounded-full bg-cyber-yellow/80" />
              <span className="w-3 h-3 rounded-full bg-cyber-green/80" />
              <span className="ml-3 text-xs text-gray-600 font-mono">arena_match_#CC4A1F.js</span>
            </div>
            <div className="grid md:grid-cols-2 divide-x divide-cyber-border">
              {/* Player 1 */}
              <CodePreviewPanel
                player="NEXUS_77"
                color="blue"
                code={`// Two Sum — O(n) solution
function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (map.has(complement)) {
      return [map.get(complement), i];
    }
    map.set(nums[i], i);
  }
}`}
                testsPassed={5}
                totalTests={5}
              />
              {/* Player 2 */}
              <CodePreviewPanel
                player="CYPH3R_X"
                color="pink"
                code={`// Two Sum — brute force O(n²)
function twoSum(nums, target) {
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] + nums[j] === target) {
        return [i, j];
      }
    }
  }
  return [];
}`}
                testsPassed={3}
                totalTests={5}
              />
            </div>
          </div>
        </motion.div>
      </section>

      {/* ── Stats ──────────────────────────────────────────────────────────── */}
      <section className="py-16 border-y border-cyber-border bg-cyber-surface/30">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-6">
          {STATS.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="text-center"
            >
              <div className="font-orbitron font-black text-4xl text-cyber-blue text-glow-blue">
                {stat.value}
              </div>
              <div className="text-gray-500 text-sm uppercase tracking-widest mt-1 font-display">
                {stat.label}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Features ──────────────────────────────────────────────────────── */}
      <section className="py-24 max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="font-orbitron font-bold text-3xl md:text-4xl text-white mb-4">
            Built for <span className="text-cyber-blue text-glow-blue">Serious Coders</span>
          </h2>
          <p className="text-gray-500 font-display text-lg max-w-xl mx-auto">
            Every feature engineered for low-latency, high-stakes competition.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ y: -4 }}
              className="cyber-card p-6 group cursor-default"
              style={{ '--glow-color': f.color } as React.CSSProperties}
            >
              <div
                className="w-12 h-12 flex items-center justify-center mb-4 clip-corner"
                style={{ background: `${f.color}15`, border: `1px solid ${f.color}40` }}
              >
                <f.icon size={22} style={{ color: f.color }} />
              </div>
              <h3 className="font-display font-bold text-lg text-white mb-2 tracking-wide">
                {f.title}
              </h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                {f.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── How It Works ──────────────────────────────────────────────────── */}
      <section className="py-24 border-t border-cyber-border bg-cyber-surface/20">
        <div className="max-w-4xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-orbitron font-bold text-3xl text-white mb-4">
              <span className="text-cyber-pink text-glow-pink">How</span> It Works
            </h2>
          </motion.div>

          <div className="relative">
            {/* Connecting line */}
            <div className="absolute left-6 top-0 bottom-0 w-px bg-gradient-to-b from-cyber-blue via-cyber-pink to-cyber-green hidden md:block" />

            {[
              { step: '01', title: 'Create or Join',  desc: 'Host a room choosing difficulty, topics, and duration — or paste a 6-digit room code to join a friend.',     color: '#00d4ff' },
              { step: '02', title: 'Ready Up',         desc: 'Both players toggle Ready. When both are set, a 3-second countdown triggers the match.',                     color: '#ff2d78' },
              { step: '03', title: 'Battle Live',      desc: 'Solve the DSA problem in your preferred language. Track opponent progress in real-time via ghost indicators.', color: '#00ff88' },
              { step: '04', title: 'Score & Rank',     desc: 'ClashScore = Correctness + Efficiency + Speed − Penalties. Elo updates. Climb the global leaderboard.',      color: '#9b59ff' },
            ].map((step, i) => (
              <motion.div
                key={step.step}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="flex gap-8 mb-12 md:pl-16"
              >
                <div
                  className="hidden md:flex absolute left-0 w-12 h-12 items-center justify-center font-orbitron font-black text-sm clip-corner"
                  style={{ color: step.color, background: `${step.color}15`, border: `1px solid ${step.color}40` }}
                >
                  {step.step}
                </div>
                <div className="md:ml-4">
                  <h3 className="font-display font-bold text-xl text-white mb-2" style={{ color: step.color }}>
                    {step.title}
                  </h3>
                  <p className="text-gray-500 leading-relaxed">{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ─────────────────────────────────────────────────────── */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-cyber-blue/5 via-transparent to-cyber-pink/5 pointer-events-none" />
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto text-center px-6"
        >
          <h2 className="font-orbitron font-black text-4xl md:text-5xl text-white mb-6">
            Ready to{' '}
            <span className="text-cyber-blue text-glow-blue">Clash?</span>
          </h2>
          <p className="text-gray-400 font-display text-lg mb-10">
            No setup. No installs. Just open a browser and start coding.
          </p>
          <Link href="/lobby">
            <CyberButton variant="pink" size="lg" glow className="font-orbitron text-base">
              <Zap size={20} />
              Start a Match Now
            </CyberButton>
          </Link>
        </motion.div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <footer className="border-t border-cyber-border py-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-gray-600 text-sm font-mono">
          <span>
            <span className="text-cyber-blue">CODE</span>
            <span className="text-cyber-pink">CLASH</span>
            <span>.ai</span>
            {' '}— © {new Date().getFullYear()}
          </span>
          <div className="flex items-center gap-2">
            <GitBranch size={12} />
            <span>v1.0.0</span>
            <span className="w-2 h-2 rounded-full bg-cyber-green animate-pulse ml-2" />
            <span className="text-cyber-green">Systems Nominal</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function CodePreviewPanel({
  player, color, code, testsPassed, totalTests,
}: {
  player: string; color: 'blue' | 'pink'; code: string;
  testsPassed: number; totalTests: number;
}) {
  const borderColor = color === 'blue' ? '#00d4ff' : '#ff2d78';
  const textColor   = color === 'blue' ? 'text-cyber-blue' : 'text-cyber-pink';

  return (
    <div className="p-4">
      {/* Player header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full"
            style={{ background: borderColor, boxShadow: `0 0 6px ${borderColor}` }}
          />
          <span className={`${textColor} font-mono text-sm font-bold`}>{player}</span>
        </div>
        <div className="flex gap-1">
          {Array.from({ length: totalTests }, (_, i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full"
              style={{
                background: i < testsPassed ? borderColor : '#1e1e2e',
                boxShadow: i < testsPassed ? `0 0 4px ${borderColor}` : 'none',
              }}
            />
          ))}
        </div>
      </div>
      {/* Code */}
      <pre
        className="text-xs font-mono text-gray-300 leading-relaxed overflow-hidden"
        style={{ maxHeight: 160 }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
