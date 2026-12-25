import { expect, test } from '@playwright/test';
import { analyzeFlaky } from '../ai/agents/flakyAnalyzer';
import { isLocatorFailure } from '../utils/selfHeal';

test('flaky analysis compares runs locally without AI', async () => {
  const result = await analyzeFlaky(
    {
      runId: 'previous',
      tests: {
        stable: 'passed',
        changed: 'failed',
        removed: 'passed',
      },
    },
    {
      runId: 'current',
      tests: {
        stable: 'passed',
        changed: 'passed',
        added: 'failed',
      },
    },
    false,
  );

  expect(result.counts).toEqual({ flaky: 1, failing: 1, total: 4 });
  expect(result.flaky).toEqual(['changed']);
  expect(result.summary).toBeUndefined();
});

test('locator failure helper distinguishes locator errors from other failures', () => {
  expect(isLocatorFailure(new Error('locator resolved to 0 elements'))).toBe(true);
  expect(isLocatorFailure(new Error('assertion expected 1 to equal 2'))).toBe(false);
});
