import { hasApiKey } from '../config/providers';
import { requestJson } from '../llmClient';

export interface HealCandidate {
  selector: string;
  reason: string;
}

export interface HealInput {
  failedSelector: string;
  intent: string;
  domDigest: string;
}

export type HealSuggestionResult =
  | { available: true; candidates: HealCandidate[] }
  | { available: false; reason: string };

export async function suggestLocators(input: HealInput): Promise<HealSuggestionResult> {
  try {
    if (!hasApiKey()) {
      return { available: false, reason: 'AI self-healing is disabled: no API key is configured.' };
    }

    const response = await requestJson(
      'Suggest stable Playwright CSS selectors. Return only a JSON object; never claim an unverified selector is verified.',
      [
        `Broken selector: ${input.failedSelector}`,
        `Element intent: ${input.intent}`,
        `Available page structure:\n${input.domDigest}`,
        'Return {"candidates":[{"selector":"...","reason":"..."}]}. Provide at most three distinct selectors.',
        'Prefer IDs, data-testid/data-test, and accessible stable attributes. Do not invent attributes absent from the structure.',
      ].join('\n'),
      500,
    );

    if (
      typeof response !== 'object' ||
      response === null ||
      !('candidates' in response) ||
      !Array.isArray(response.candidates)
    ) {
      throw new Error('AI self-heal response did not contain a candidates array.');
    }

    const candidates = response.candidates
      .filter(
        (candidate): candidate is Record<string, unknown> =>
          typeof candidate === 'object' && candidate !== null,
      )
      .filter(
        (candidate) =>
          typeof candidate.selector === 'string' &&
          candidate.selector.trim().length > 0 &&
          typeof candidate.reason === 'string',
      )
      .slice(0, 3)
      .map((candidate) => ({
        selector: (candidate.selector as string).trim(),
        reason: candidate.reason as string,
      }));

    return { available: true, candidates };
  } catch (error) {
    return {
      available: false,
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}
