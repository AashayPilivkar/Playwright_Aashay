import { requestJson } from '../llmClient';

export interface BuildSummary {
  runId: string;
  tests: Record<string, string>;
}

export interface FlakyResult {
  counts: { flaky: number; failing: number; total: number };
  flaky: string[];
  summary?: string;
}

export async function analyzeFlaky(
  previous: BuildSummary,
  current: BuildSummary,
  enableAiSummary: boolean,
): Promise<FlakyResult> {
  const names = new Set([...Object.keys(previous.tests), ...Object.keys(current.tests)]);
  const changes = Array.from(names)
    .filter((name) => previous.tests[name] && current.tests[name] && previous.tests[name] !== current.tests[name])
    .map((test) => ({
      test,
      from: previous.tests[test],
      to: current.tests[test],
    }));
  const flaky = changes.map((change) => change.test);
  const result: FlakyResult = {
    counts: {
      flaky: changes.length,
      failing: Object.values(current.tests).filter(
        (status) => status === 'failed' || status === 'timedOut',
      ).length,
      total: names.size,
    },
    flaky,
  };

  if (changes.length === 0) {
    result.summary = 'No status changes detected between these runs.';
    return result;
  }
  if (!enableAiSummary) {
    return result;
  }

  const summary = await requestJson(
    'You are a test stability engineer. Respond only with a JSON object containing a concise summary string.',
    [
      `${changes.length} of ${names.size} tests changed status from build ${previous.runId} to ${current.runId}.`,
      ...changes.map((change) => `- ${change.test}: ${change.from} -> ${change.to}`),
      'In two to four sentences, identify shared patterns, likely instability causes, and what to check first.',
      'Return {"summary":"..."} only.',
    ].join('\n'),
    500,
  );

  if (
    typeof summary === 'object' &&
    summary !== null &&
    'summary' in summary &&
    typeof summary.summary === 'string'
  ) {
    result.summary = summary.summary;
  } else {
    throw new Error('AI flaky-analysis response did not contain a summary string.');
  }
  return result;
}
