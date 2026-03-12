import { create } from 'zustand';
import type {
  RoomState, Problem, TestResult, ClashScoreBreakdown,
  AIComment, PowerUpType, Language, MatchEndPayload,
} from '@/types';

interface MatchProgress {
  userId:      string;
  testsPassed: number;
  totalTests:  number;
  isPlayer1:   boolean;
}

interface ActivePowerUp {
  type:      PowerUpType;
  expiresAt: number;
}

interface MatchState {
  // Room
  roomState:          RoomState | null;
  setRoomState:       (r: RoomState) => void;
  updateRoomPlayer2:  (player: RoomState['player2']) => void;
  setReadyState:      (p1: boolean, p2: boolean) => void;

  // Problem
  problem:     Problem | null;
  setProblem:  (p: Problem | null) => void;

  // Code editor
  code:        string;
  language:    Language;
  setCode:     (c: string) => void;
  setLanguage: (l: Language) => void;

  // Match
  matchStartedAt:    number | null;
  matchEndPayload:   MatchEndPayload | null;
  setMatchStarted:   (ts: number) => void;
  setMatchEnd:       (p: MatchEndPayload) => void;

  // Progress
  opponentProgress:  MatchProgress | null;
  myProgress:        MatchProgress | null;
  setProgress:       (p: MatchProgress, myUserId: string) => void;

  // Submission
  isJudging:         boolean;
  lastTestResults:   TestResult[];
  setJudging:        (j: boolean) => void;
  setTestResults:    (r: TestResult[]) => void;

  // Power-ups
  myPowerUp:         PowerUpType | null;
  activePowerUp:     ActivePowerUp | null;
  setMyPowerUp:      (t: PowerUpType | null) => void;
  applyOpponentPowerUp: (t: PowerUpType, durationMs: number) => void;
  clearActivePowerUp: () => void;

  // Screen shake
  shakeScreen:       boolean;
  triggerShake:      () => void;

  // AI Commentary
  aiComments:        AIComment[];
  addAIComment:      (c: AIComment) => void;

  // Reset
  resetMatch:        () => void;
}

const initialState = {
  roomState:         null,
  problem:           null,
  code:              '',
  language:          'javascript' as Language,
  matchStartedAt:    null,
  matchEndPayload:   null,
  opponentProgress:  null,
  myProgress:        null,
  isJudging:         false,
  lastTestResults:   [],
  myPowerUp:         null,
  activePowerUp:     null,
  shakeScreen:       false,
  aiComments:        [],
};

export const useMatchStore = create<MatchState>()((set, get) => ({
  ...initialState,

  setRoomState:      (r) => set({ roomState: r }),
  updateRoomPlayer2: (player) => set((s) => ({ roomState: s.roomState ? { ...s.roomState, player2: player } : null })),
  setReadyState:     (p1, p2) => set((s) => {
    if (!s.roomState) return {};
    return {
      roomState: {
        ...s.roomState,
        player1: { ...s.roomState.player1, ready: p1 },
        player2: s.roomState.player2 ? { ...s.roomState.player2, ready: p2 } : null,
      },
    };
  }),

  setProblem:        (p) => set({ problem: p }),
  setCode:           (c) => set({ code: c }),
  setLanguage:       (l) => set({ language: l }),

  setMatchStarted:   (ts) => set({ matchStartedAt: ts }),
  setMatchEnd:       (p)  => set({ matchEndPayload: p }),

  setProgress: (progress, myUserId) => {
    if (progress.userId === myUserId) {
      set({ myProgress: progress });
    } else {
      set({ opponentProgress: progress });
    }
  },

  setJudging:        (j) => set({ isJudging: j }),
  setTestResults:    (r) => set({ lastTestResults: r }),

  setMyPowerUp:       (t) => set({ myPowerUp: t }),
  applyOpponentPowerUp: (t, dur) => set({ activePowerUp: { type: t, expiresAt: Date.now() + dur } }),
  clearActivePowerUp: () => set({ activePowerUp: null }),

  triggerShake: () => {
    set({ shakeScreen: true });
    setTimeout(() => set({ shakeScreen: false }), 500);
  },

  addAIComment: (c) => set((s) => ({
    aiComments: [...s.aiComments.slice(-49), c],
  })),

  resetMatch: () => set(initialState),
}));
