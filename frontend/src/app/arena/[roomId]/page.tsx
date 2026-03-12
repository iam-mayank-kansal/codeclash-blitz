'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import {
  Send, Bot, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Play, AlertTriangle,
  Code2, Terminal,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore }  from '@/lib/stores/authStore';
import { useMatchStore } from '@/lib/stores/matchStore';
import { useSocket }     from '@/hooks/useSocket';
import { useMatchTimer } from '@/hooks/useTimer';
import { api }           from '@/lib/api';
import { CyberButton }   from '@/components/ui/CyberButton';
import { DifficultyBadge, NeonText } from '@/components/ui/NeonBadge';
import { formatTime, LANGUAGES } from '@/lib/utils';
import type { Language, Problem } from '@/types';

// Dynamic import Monaco to avoid SSR issues
const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

const COMPLEXITY_OPTIONS = [
  'O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n^2)', 'O(n^3)', 'O(2^n)', 'unknown',
];

type HiddenScaffold = {
  suffix: string;
};

function extractVisibleStarter(language: Language, starter: string): { visible: string; scaffold: HiddenScaffold | null } {
  const markerByLanguage: Partial<Record<Language, string>> = {
    javascript: '\n\nconst fs = require("fs");',
    typescript: '\n\nimport * as fs from "fs";',
    python: '\n\nimport sys',
    cpp: '\n\nint main() {',
    go: '\n\nfunc main() {',
    rust: '\n\nfn main() {',
  };

  const marker = markerByLanguage[language];
  if (!marker) return { visible: starter, scaffold: null };

  const idx = starter.indexOf(marker);
  if (idx <= 0) return { visible: starter, scaffold: null };

  const visible = starter.slice(0, idx).trimEnd();
  const suffix = starter.slice(idx);
  return { visible, scaffold: { suffix } };
}

function toSubmissionCode(code: string, scaffold: HiddenScaffold | null): string {
  if (!scaffold) return code;
  return `${code.trimEnd()}${scaffold.suffix}`;
}

export default function ArenaPage() {
  const params   = useParams();
  const router   = useRouter();
  const roomCode = (params?.roomId as string || '').toUpperCase();

  const { user }    = useAuthStore();
  const {
    roomState, problem, setProblem,
    code, setCode, language, setLanguage,
    matchStartedAt, isJudging, lastTestResults,
    opponentProgress, myProgress,
    shakeScreen, aiComments,
    matchEndPayload,
  } = useMatchStore();

  const { submitCode, sendCodeUpdate } = useSocket(roomCode);

  const [timeComplexity,  setTimeComplexity]  = useState('O(n)');
  const [spaceComplexity, setSpaceComplexity] = useState('O(n)');
  const [showProblem,     setShowProblem]     = useState(true);
  const [showAI,          setShowAI]          = useState(true);
  const [expandedResult,  setExpandedResult]  = useState<number | null>(null);
  const [selectedProblemIndex, setSelectedProblemIndex] = useState(0);
  const [problemDrafts, setProblemDrafts] = useState<Record<string, string>>({});
  const [problemScaffolds, setProblemScaffolds] = useState<Record<string, HiddenScaffold | null>>({});
  const codeUpdateTimer = useRef<NodeJS.Timeout | null>(null);
  const lastSyncedCurrentIndex = useRef<number | null>(null);

  const problemIds = Array.isArray(roomState?.problemIds) ? roomState!.problemIds : [];
  const totalProblems = Math.max(roomState?.totalProblems ?? problemIds.length ?? 1, 1);
  const maxProblemIndex = Math.max((problemIds.length || totalProblems) - 1, 0);

  useEffect(() => {
    const roomIndex = Number(roomState?.currentProblemIndex ?? 0);
    // Only update selectedProblemIndex if the server's currentProblemIndex has actually changed
    // This allows users to manually navigate between solved problems without being forced back
    if (Number.isFinite(roomIndex) && roomIndex !== lastSyncedCurrentIndex.current) {
      lastSyncedCurrentIndex.current = roomIndex;
      const nextIndex = Math.max(0, Math.min(roomIndex, maxProblemIndex));
      if (nextIndex !== selectedProblemIndex && problem?.id) {
        const currentDraftKey = `${problem.id}:${language}`;
        setProblemDrafts((prev) => ({ ...prev, [currentDraftKey]: code }));
      }
      setSelectedProblemIndex(nextIndex);
    }
  }, [roomState?.currentProblemIndex, maxProblemIndex, selectedProblemIndex, problem?.id, language, code]);

  const durationSecs = roomState?.durationSecs ?? 1200;
  const { remaining, isCritical, isExpired } = useMatchTimer(matchStartedAt, durationSecs);

  // Redirect if match ended
  useEffect(() => {
    if (matchEndPayload) router.push(`/results/${matchEndPayload.matchId}`);
  }, [matchEndPayload, router]);

  // Fetch selected problem
  useEffect(() => {
    const selectedProblemId = problemIds[selectedProblemIndex] || roomState?.problemId || null;
    if (!selectedProblemId) return;

    if (!problem || problem.id !== selectedProblemId) {
      api.get<{ problem: Problem }>(`/api/problem/by-id/${selectedProblemId}`)
        .then(({ data }) => {
          setProblem(data.problem);
          setExpandedResult(null);
          const draftKey = `${data.problem.id}:${language}`;
          const starter = data.problem.starterCode[language] ?? '';
          const extracted = extractVisibleStarter(language, starter);
          setProblemScaffolds((prev) => ({ ...prev, [draftKey]: extracted.scaffold }));
          // Restore saved code for this problem if it exists, otherwise use starter code
          const savedCode = problemDrafts[draftKey];
          setCode(savedCode !== undefined ? savedCode : extracted.visible);
        })
        .catch(() => toast.error('Failed to load problem'));
    }
  }, [problem?.id, selectedProblemIndex, language, problemIds, roomState?.problemId, setProblem, setCode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.innerWidth < 1024) {
      setShowAI(false);
    }
    if (window.innerWidth < 768) {
      setShowProblem(false);
    }
  }, []);

  const handleCodeChange = useCallback((val: string | undefined) => {
    const newCode = val ?? '';
    setCode(newCode);
    if (problem?.id) {
      const draftKey = `${problem.id}:${language}`;
      setProblemDrafts((prev) => ({ ...prev, [draftKey]: newCode }));
    }
    // Debounce AI commentary
    if (codeUpdateTimer.current) clearTimeout(codeUpdateTimer.current);
    codeUpdateTimer.current = setTimeout(() => {
      sendCodeUpdate({
        roomCode,
        linesOfCode: newCode.split('\n').length,
        hasError:    false,
        language,
      });
    }, 2000);
  }, [setCode, sendCodeUpdate, roomCode, language]);

  const handleSubmit = () => {
    if (!code.trim()) { toast.error('Write some code first!'); return; }
    if (problem?.id) {
      const currentDraftKey = `${problem.id}:${language}`;
      setProblemDrafts((prev) => ({ ...prev, [currentDraftKey]: code }));
    }
    const draftKey = problem?.id ? `${problem.id}:${language}` : '';
    const scaffold = draftKey ? (problemScaffolds[draftKey] ?? null) : null;
    const submissionCode = toSubmissionCode(code, scaffold);
    submitCode({ roomCode, code: submissionCode, language, timeComplexity, spaceComplexity, problemIndex: selectedProblemIndex });
  };

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    if (problem?.id) {
      const draftKey = `${problem.id}:${lang}`;
      const starter = problem?.starterCode?.[lang] ?? '';
      const extracted = extractVisibleStarter(lang, starter);
      setProblemScaffolds((prev) => ({ ...prev, [draftKey]: extracted.scaffold }));
      setCode(problemDrafts[draftKey] ?? extracted.visible);
    }
  };

  const switchProblem = (nextIndex: number) => {
    const bounded = Math.max(0, Math.min(nextIndex, maxProblemIndex));
    if (bounded === selectedProblemIndex) return;

    if (problem?.id) {
      const currentDraftKey = `${problem.id}:${language}`;
      setProblemDrafts((prev) => ({ ...prev, [currentDraftKey]: code }));
    }

    setSelectedProblemIndex(bounded);
  };

  const isPlayer1 = user?.id === roomState?.player1.userId;
  const myColor   = isPlayer1 ? '#00d4ff' : '#ff2d78';
  const oppColor  = isPlayer1 ? '#ff2d78' : '#00d4ff';

  const myP   = isPlayer1 ? roomState?.player1 : roomState?.player2;
  const oppP  = isPlayer1 ? roomState?.player2 : roomState?.player1;

  return (
    <div
      className={`h-[100dvh] flex flex-col overflow-hidden bg-cyber-bg ${shakeScreen ? 'animate-shake' : ''}`}
    >
      {/* ── Top HUD ──────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 px-3 md:px-4 py-2 border-b border-cyber-border bg-cyber-surface/80 backdrop-blur-sm flex-shrink-0">
        {/* Player 1 */}
        <PlayerHUD
          name={isPlayer1 ? (myP?.username ?? '') : (oppP?.username ?? '')}
          testsPassed={isPlayer1 ? (myProgress?.testsPassed ?? 0) : (opponentProgress?.testsPassed ?? 0)}
          totalTests={isPlayer1 ? (myProgress?.totalTests ?? 5) : (opponentProgress?.totalTests ?? 5)}
          color={myColor}
          isMe={true}
        />

        {/* Timer */}
        <div className="flex flex-col items-center">
          <div className={`font-orbitron text-xl md:text-2xl font-black tabular-nums ${
            isCritical ? 'text-cyber-red animate-fire' : 'text-white'
          }`}>
            {isExpired ? '00:00' : formatTime(remaining)}
          </div>
          <div className="text-[11px] md:text-xs text-gray-500 font-mono mt-0.5">
            Problem {selectedProblemIndex + 1}/{roomState?.totalProblems ?? 1}
          </div>
          <div className="flex gap-1 mt-1">
            {Array.from({ length: 3 }, (_, i) => (
              <div
                key={i}
                className="w-1 h-3 rounded-full"
                style={{
                  background: remaining > durationSecs * ((3 - i) / 3) ? '#00d4ff' : '#1e1e2e',
                }}
              />
            ))}
          </div>
          {isCritical && (
            <span className="text-cyber-red text-xs font-mono animate-pulse mt-0.5">⚠ TIME CRITICAL</span>
          )}
          {(roomState?.totalProblems ?? 1) > 1 && (
            <div className="flex items-center gap-2 mt-1">
              <button
                onClick={() => switchProblem(selectedProblemIndex - 1)}
                disabled={selectedProblemIndex <= 0}
                className="px-2 py-0.5 text-xs font-mono border border-cyber-border text-gray-400 disabled:opacity-40"
              >
                <ChevronLeft size={12} className="inline mr-1" /> Prev
              </button>
              <button
                onClick={() => switchProblem(selectedProblemIndex + 1)}
                disabled={selectedProblemIndex >= maxProblemIndex}
                className="px-2 py-0.5 text-xs font-mono border border-cyber-border text-gray-400 disabled:opacity-40"
              >
                Next <ChevronRight size={12} className="inline ml-1" />
              </button>
            </div>
          )}
        </div>

        {/* Player 2 */}
        <PlayerHUD
          name={isPlayer1 ? (oppP?.username ?? 'Waiting...') : (myP?.username ?? '')}
          testsPassed={isPlayer1 ? (opponentProgress?.testsPassed ?? 0) : (myProgress?.testsPassed ?? 0)}
          totalTests={isPlayer1 ? (opponentProgress?.totalTests ?? 5) : (myProgress?.totalTests ?? 5)}
          color={oppColor}
          isMe={false}
          flipped
        />
      </div>

      {/* ── Main Content ─────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden flex-col md:flex-row">

        {/* ── Left: Problem Panel ───────────────────────────────────────────── */}
        <div className={`flex flex-col border-b md:border-b-0 md:border-r border-cyber-border transition-all duration-300 ${showProblem ? 'w-full md:w-80 max-h-[42dvh] md:max-h-none' : 'w-full md:w-10 max-h-10'} flex-shrink-0`}>
          <button
            onClick={() => setShowProblem((v) => !v)}
            className="flex items-center justify-between px-3 py-2 border-b border-cyber-border text-gray-500 hover:text-gray-300 text-xs font-mono uppercase tracking-wider"
          >
            {showProblem ? <><Code2 size={12} className="mr-1" /> Problem</> : <Code2 size={12} />}
            {showProblem ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>

          {showProblem && problem && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-sm">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <DifficultyBadge difficulty={problem.difficulty} />
                  {problem.topics.map((t) => (
                    <span key={t} className="text-xs text-gray-600 font-mono border border-cyber-border px-1.5 py-0.5">
                      {t}
                    </span>
                  ))}
                </div>
                <h2 className="font-display font-bold text-white text-lg">{problem.title}</h2>
              </div>

              <div
                className="text-gray-400 leading-relaxed text-sm font-mono"
                dangerouslySetInnerHTML={{ __html: problem.description.replace(/\n/g, '<br/>') }}
              />

              {problem.examples.length > 0 && (
                <div>
                  <div className="hud-label mb-2">Examples</div>
                  {problem.examples.map((ex, i) => (
                    <div key={i} className="bg-cyber-bg p-3 mb-2 clip-corner border border-cyber-border/50 font-mono text-xs">
                      <div className="text-gray-600">Input:</div>
                      <div className="text-cyber-green mb-1">{ex.input}</div>
                      <div className="text-gray-600">Output:</div>
                      <div className="text-cyber-blue">{ex.output}</div>
                      {ex.explanation && (
                        <>
                          <div className="text-gray-600 mt-1">Explanation:</div>
                          <div className="text-gray-400">{ex.explanation}</div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {problem.constraints.length > 0 && (
                <div>
                  <div className="hud-label mb-2">Constraints</div>
                  {problem.constraints.map((c, i) => (
                    <div key={i} className="font-mono text-xs text-gray-500 flex items-start gap-1">
                      <span className="text-cyber-blue mt-0.5">•</span>
                      {c}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Center: Code Editor ───────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col overflow-hidden min-h-0">
          {/* Editor toolbar */}
          <div className="flex flex-wrap items-center gap-2 md:gap-3 px-3 md:px-4 py-2 border-b border-cyber-border bg-cyber-surface/40 flex-shrink-0">
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value as Language)}
              className="bg-cyber-bg border border-cyber-border text-gray-300 text-xs font-mono px-2 py-1.5 clip-corner focus:outline-none focus:border-cyber-blue"
            >
              {LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>{l.label}</option>
              ))}
            </select>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-gray-600 font-mono">Time O:</span>
              <select
                value={timeComplexity}
                onChange={(e) => setTimeComplexity(e.target.value)}
                className="bg-cyber-bg border border-cyber-border text-cyber-blue text-xs font-mono px-2 py-1 clip-corner focus:outline-none"
              >
                {COMPLEXITY_OPTIONS.map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-gray-600 font-mono">Space O:</span>
              <select
                value={spaceComplexity}
                onChange={(e) => setSpaceComplexity(e.target.value)}
                className="bg-cyber-bg border border-cyber-border text-cyber-purple text-xs font-mono px-2 py-1 clip-corner focus:outline-none"
              >
                {COMPLEXITY_OPTIONS.map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>

            <div className="ml-auto flex items-center gap-2 md:gap-3">
              <CyberButton
                variant="green"
                size="sm"
                loading={isJudging}
                onClick={handleSubmit}
                disabled={!code.trim()}
                className="font-orbitron"
              >
                {isJudging ? (
                  <><Play size={14} className="animate-spin" /> Judging...</>
                ) : (
                  <><Send size={14} /> Submit</>
                )}
              </CyberButton>
            </div>
          </div>

          {/* Monaco Editor */}
          <div
            className="flex-1 overflow-hidden relative transition-all duration-300"
          >
            <MonacoEditor
              height="100%"
              language={language === 'cpp' ? 'cpp' : language}
              value={code}
              onChange={handleCodeChange}
              theme="vs-dark"
              options={{
                fontSize:          13,
                fontFamily:        "'JetBrains Mono', monospace",
                minimap:           { enabled: false },
                scrollBeyondLastLine: false,
                lineNumbers:       'on',
                glyphMargin:       false,
                folding:           true,
                renderLineHighlight: 'line',
                cursorStyle:       'line',
                wordWrap:          'on',
                tabSize:           2,
                readOnly:          false,
                padding:           { top: 12 },
              }}
            />
          </div>

          {/* Test Results Panel */}
          {lastTestResults.length > 0 && (
            <div className="border-t border-cyber-border bg-cyber-surface/60 p-3 max-h-56 overflow-y-auto flex-shrink-0">
              <div className="hud-label mb-2 flex items-center gap-2">
                <Terminal size={10} />
                Test Results — {lastTestResults.filter(r => r.passed).length}/{lastTestResults.length} Passed
              </div>
              <div className="flex flex-wrap gap-2">
                {lastTestResults.map((r, i) => (
                  <button
                    key={i}
                    onClick={() => setExpandedResult(expandedResult === i ? null : i)}
                    className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono clip-corner"
                    style={{
                      background: r.passed ? 'rgba(0,255,136,0.1)' : 'rgba(255,45,120,0.1)',
                      border:     `1px solid ${r.passed ? '#00ff88' : '#ff2d78'}40`,
                      color:      r.passed ? '#00ff88' : '#ff2d78',
                    }}
                  >
                    {r.passed ? '✓' : '✗'} Case {i + 1}
                    {r.wallTimeMs > 0 && <span className="text-gray-600 ml-1">{r.wallTimeMs}ms</span>}
                  </button>
                ))}
              </div>
              {expandedResult !== null && lastTestResults[expandedResult] && (
                <div className="mt-2 border border-cyber-border/60 bg-cyber-bg/60 p-2 text-xs font-mono">
                  <div className={`${lastTestResults[expandedResult].passed ? 'text-cyber-green' : 'text-cyber-red'} mb-1`}>
                    Case {expandedResult + 1}: {lastTestResults[expandedResult].passed ? 'Passed' : 'Failed'}
                  </div>
                  <div className="text-gray-500">Input</div>
                  <pre className="whitespace-pre-wrap text-gray-300 mb-1">{lastTestResults[expandedResult].input}</pre>
                  <div className="text-gray-500">Expected</div>
                  <pre className="whitespace-pre-wrap text-cyber-green mb-1">{lastTestResults[expandedResult].expectedOutput}</pre>
                  <div className="text-gray-500">Your Output</div>
                  <pre className="whitespace-pre-wrap text-cyber-blue">{lastTestResults[expandedResult].actualOutput || '(empty)'}</pre>
                  {lastTestResults[expandedResult].error && (
                    <div className="mt-2 flex items-start gap-2 text-cyber-red">
                      <AlertTriangle size={12} className="mt-0.5 flex-shrink-0" />
                      <span>{lastTestResults[expandedResult].error}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Right: AI Commentator ─────────────────────────────────────────── */}
        <div className={`flex flex-col border-t md:border-t-0 md:border-l border-cyber-border transition-all duration-300 ${showAI ? 'w-full md:w-64 max-h-[30dvh] md:max-h-none' : 'w-full md:w-10 max-h-10'} flex-shrink-0`}>
          <button
            onClick={() => setShowAI((v) => !v)}
            className="flex items-center justify-between px-3 py-2 border-b border-cyber-border text-gray-500 hover:text-gray-300 text-xs font-mono uppercase tracking-wider"
          >
            {showAI ? <><Bot size={12} className="mr-1" /> AI Cast</> : <Bot size={12} />}
            {showAI ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
          </button>

          {showAI && (
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {aiComments.length === 0 && (
                <div className="text-gray-700 text-xs font-mono text-center mt-8">
                  <Bot size={24} className="mx-auto mb-2 opacity-30" />
                  Commentary starts when players write code...
                </div>
              )}
              {[...aiComments].reverse().map((c, i) => (
                <motion.div
                  key={c.timestamp}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`text-xs p-2.5 clip-corner ${
                    i === 0
                      ? 'bg-cyber-blue/10 border border-cyber-blue/30 text-gray-300'
                      : 'text-gray-600'
                  }`}
                >
                  <div className="leading-relaxed">{c.comment}</div>
                  {i === 0 && (
                    <div className="text-gray-700 mt-1 font-mono">
                      {new Date(c.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Player HUD Component ───────────────────────────────────────────────────────
function PlayerHUD({
  name, testsPassed, totalTests, color, isMe, flipped = false,
}: {
  name: string; testsPassed: number; totalTests: number;
  color: string; isMe: boolean; flipped?: boolean;
}) {
  const pct = totalTests > 0 ? (testsPassed / totalTests) * 100 : 0;

  return (
    <div className={`flex items-center gap-3 ${flipped ? 'flex-row-reverse' : ''}`}>
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center font-orbitron font-black text-sm border-2 flex-shrink-0"
        style={{ borderColor: color, background: `${color}15`, color, boxShadow: `0 0 12px ${color}40` }}
      >
        {name[0]?.toUpperCase() ?? '?'}
      </div>
      <div className={`${flipped ? 'text-right' : ''}`}>
        <div className="font-display font-bold text-sm" style={{ color }}>
          {name} {isMe && <span className="text-gray-600 text-xs">(you)</span>}
        </div>
        <div className="flex items-center gap-1.5 mt-0.5">
          {/* Progress dots */}
          {Array.from({ length: totalTests || 5 }, (_, i) => (
            <div
              key={i}
              className="w-3 h-3 rounded-sm transition-all duration-300"
              style={{
                background: i < testsPassed ? color : '#1e1e2e',
                boxShadow:  i < testsPassed ? `0 0 4px ${color}` : 'none',
              }}
            />
          ))}
          <span className="text-xs font-mono text-gray-600 ml-1">
            {testsPassed}/{totalTests || 5}
          </span>
        </div>
      </div>
    </div>
  );
}
