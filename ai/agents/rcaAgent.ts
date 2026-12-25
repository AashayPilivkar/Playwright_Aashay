import { requestJson } from '../llmClient';

export interface RcaVerdict {
  severity: 'critical' | 'high' | 'medium' | 'low';
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  rootCause: string;
  fixes: string[];
}

export interface FailureInput {
  title: string;
  file: string;
  error: string;
  stack?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function analyzeFailure(input: FailureInput): Promise<RcaVerdict> {
  const result = await requestJson(
    'You are a senior test automation engineer. Return only a JSON object; do not recommend skipping or deleting tests.',
    [
      'Analyze this Playwright test failure. Give a concrete root cause and actionable fixes.',
      `Test: ${input.title}`,
      `File: ${input.file}`,
      `Error: ${input.error}`,
      input.stack ? `Stack:\n${input.stack.split('\n').slice(0, 12).join('\n')}` : '',
      'Return JSON with severity (critical|high|medium|low), priority (P0|P1|P2|P3), rootCause (string), and fixes (string array).',
    ]
      .filter(Boolean)
      .join('\n'),
    700,
  );

  if (
    !isRecord(result) ||
    !['critical', 'high', 'medium', 'low'].includes(String(result.severity)) ||
    !['P0', 'P1', 'P2', 'P3'].includes(String(result.priority)) ||
    typeof result.rootCause !== 'string' ||
    !Array.isArray(result.fixes) ||
    !result.fixes.every((fix) => typeof fix === 'string')
  ) {
    throw new Error('AI RCA response did not match the expected verdict shape.');
  }

  return {
    severity: result.severity as RcaVerdict['severity'],
    priority: result.priority as RcaVerdict['priority'],
    rootCause: result.rootCause,
    fixes: result.fixes.slice(0, 5),
  };
}
