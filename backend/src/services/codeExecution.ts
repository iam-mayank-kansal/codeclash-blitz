import axios from 'axios';

const PISTON_URL = process.env.PISTON_API_URL || 'https://emkc.org/api/v2/piston';
const JUDGE0_URL = process.env.JUDGE0_API_URL || 'https://ce.judge0.com';

export type ExecutionProvider = 'piston' | 'judge0';

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  wallTimeMs: number;
  memoryKb: number;
  timedOut: boolean;
  compilationError: boolean;
  compilationMessage: string;
}

export interface TestResult {
  passed: boolean;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  wallTimeMs: number;
  error?: string;
}

const LANGUAGE_MAP: Record<string, { language: string; version: string; extension: string }> = {
  javascript: { language: 'javascript', version: '18.15.0', extension: 'js' },
  typescript: { language: 'typescript', version: '5.0.3', extension: 'ts' },
  python:     { language: 'python',     version: '3.10.0', extension: 'py' },
  java:       { language: 'java',       version: '15.0.2', extension: 'java' },
  cpp:        { language: 'c++',        version: '10.2.0', extension: 'cpp' },
  go:         { language: 'go',         version: '1.16.2', extension: 'go' },
  rust:       { language: 'rust',       version: '1.50.0', extension: 'rs' },
};

const JUDGE0_LANGUAGE_MAP: Record<string, number> = {
  javascript: 63,
  typescript: 74,
  python: 71,
  java: 62,
  cpp: 54,
  go: 60,
  rust: 73,
};

export async function executeCode(
  code: string,
  language: string,
  stdin: string,
  timeLimitMs = 2000,
): Promise<ExecutionResult> {
  const lang = LANGUAGE_MAP[language];
  if (!lang) throw new Error(`Unsupported language: ${language}`);

  const start = Date.now();
  try {
    const { data } = await axios.post(
      `${PISTON_URL}/execute`,
      {
        language: lang.language,
        version: lang.version,
        files: [{ name: `solution.${lang.extension}`, content: code }],
        stdin,
        run_timeout: timeLimitMs,
        compile_timeout: 10000,
      },
      { timeout: timeLimitMs + 15000 },
    );

    const wallTimeMs = Date.now() - start;
    const run = data.run || {};
    const compile = data.compile || {};

    return {
      stdout:             (run.stdout || '').trim(),
      stderr:             (run.stderr || '').trim(),
      exitCode:           run.code ?? 0,
      wallTimeMs,
      memoryKb:           0,
      timedOut:           run.signal === 'SIGKILL' || wallTimeMs > timeLimitMs,
      compilationError:   !!compile.code && compile.code !== 0,
      compilationMessage: (compile.stderr || '').trim(),
    };
  } catch (err: unknown) {
    return {
      stdout:             '',
      stderr:             err instanceof Error ? err.message : String(err),
      exitCode:           -1,
      wallTimeMs:         Date.now() - start,
      memoryKb:           0,
      timedOut:           false,
      compilationError:   false,
      compilationMessage: '',
    };
  }
}

export async function executeCodeJudge0(
  code: string,
  language: string,
  stdin: string,
  timeLimitMs = 2000,
): Promise<ExecutionResult> {
  const languageId = JUDGE0_LANGUAGE_MAP[language];
  if (!languageId) throw new Error(`Unsupported language for Judge0: ${language}`);

  const start = Date.now();
  try {
    const headers: Record<string, string> = {};
    if (process.env.JUDGE0_API_KEY) {
      headers['X-Auth-Token'] = process.env.JUDGE0_API_KEY;
    }

    const { data } = await axios.post(
      `${JUDGE0_URL}/submissions?base64_encoded=false&wait=true`,
      {
        source_code: code,
        language_id: languageId,
        stdin,
        cpu_time_limit: Math.max(1, Math.ceil(timeLimitMs / 1000)),
        wall_time_limit: Math.max(1, Math.ceil(timeLimitMs / 1000)),
      },
      { headers, timeout: timeLimitMs + 20000 },
    );

    const wallTimeMs = Date.now() - start;
    const statusDesc = String(data?.status?.description || '');
    const compileOutput = String(data?.compile_output || '').trim();
    const stderr = String(data?.stderr || '').trim();
    const message = String(data?.message || '').trim();

    return {
      stdout: (String(data?.stdout || '')).trim(),
      stderr: [stderr, message].filter(Boolean).join('\n').trim(),
      exitCode: Number.isInteger(data?.exit_code) ? Number(data.exit_code) : 0,
      wallTimeMs,
      memoryKb: Number(data?.memory || 0),
      timedOut: statusDesc.toLowerCase().includes('time limit exceeded'),
      compilationError: !!compileOutput,
      compilationMessage: compileOutput,
    };
  } catch (err: unknown) {
    return {
      stdout: '',
      stderr: err instanceof Error ? err.message : String(err),
      exitCode: -1,
      wallTimeMs: Date.now() - start,
      memoryKb: 0,
      timedOut: false,
      compilationError: false,
      compilationMessage: '',
    };
  }
}

export async function runAgainstTestCases(
  code: string,
  language: string,
  testCases: Array<{ input: string; expectedOutput: string }>,
  timeLimitMs = 2000,
  provider: ExecutionProvider = 'piston',
): Promise<{ results: TestResult[]; passed: number; total: number }> {
  const results: TestResult[] = [];

  for (const tc of testCases) {
    let exec = provider === 'judge0'
      ? await executeCodeJudge0(code, language, tc.input, timeLimitMs)
      : await executeCode(code, language, tc.input, timeLimitMs);

    if (
      provider === 'piston' &&
      exec.exitCode === -1 &&
      /401|unauthorized|forbidden/i.test(exec.stderr)
    ) {
      exec = await executeCodeJudge0(code, language, tc.input, timeLimitMs);
    }

    if (
      provider === 'judge0' &&
      exec.exitCode === -1 &&
      /401|unauthorized|forbidden/i.test(exec.stderr)
    ) {
      exec = await executeCode(code, language, tc.input, timeLimitMs);
    }

    const actual = exec.stdout.trim();
    const expected = tc.expectedOutput.trim();
    const passed = !exec.compilationError && !exec.timedOut && exec.exitCode === 0 && actual === expected;

    results.push({
      passed,
      input:          tc.input,
      expectedOutput: expected,
      actualOutput:   actual,
      wallTimeMs:     exec.wallTimeMs,
      error: exec.compilationError
        ? exec.compilationMessage
        : exec.timedOut
          ? 'Time Limit Exceeded'
          : exec.exitCode !== 0
            ? exec.stderr
            : undefined,
    });
  }

  return {
    results,
    passed: results.filter(r => r.passed).length,
    total:  results.length,
  };
}
