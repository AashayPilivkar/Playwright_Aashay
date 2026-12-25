import type { Page } from '@playwright/test';
import {
  suggestLocators,
  type HealCandidate,
} from '../ai/agents/selfHealAgent';

export interface VerifiedCandidate extends HealCandidate {
  matchCount: number;
  visible: boolean;
  editable?: boolean;
}

export interface HealOptions {
  requires?: 'editable' | 'visible';
}

export interface HealReport {
  failedSelector: string;
  intent: string;
  verified: VerifiedCandidate[];
  rejected: { selector: string; reason: string }[];
  unavailableReason?: string;
}

const LOCATOR_FAILURE =
  /resolved to 0 elements|waiting for locator|strict mode violation|locator\.\w+: Timeout/i;

export function isLocatorFailure(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return LOCATOR_FAILURE.test(message);
}

export async function domDigest(page: Page, limit = 50): Promise<string> {
  return page.evaluate((maxItems) => {
    const selector =
      'input,button,a,select,textarea,[role],[data-test],[data-testid],[id]';
    const elements = Array.from(document.querySelectorAll(selector)).slice(0, maxItems);
    return elements
      .map((element) => {
        const attrs = ['id', 'name', 'type', 'role', 'data-test', 'data-testid', 'aria-label']
          .map((name) => {
            const value = element.getAttribute(name);
            return value ? ` ${name}="${value.slice(0, 80)}"` : '';
          })
          .join('');
        return `<${element.tagName.toLowerCase()}${attrs}>`;
      })
      .join('\n');
  }, limit);
}

export async function healLocator(
  page: Page,
  failedSelector: string,
  intent: string,
  options: HealOptions = {},
): Promise<HealReport> {
  const report: HealReport = {
    failedSelector,
    intent,
    verified: [],
    rejected: [],
  };
  const suggestion = await suggestLocators({
    failedSelector,
    intent,
    domDigest: await domDigest(page),
  });
  if (!suggestion.available) {
    report.unavailableReason = suggestion.reason;
    return report;
  }

  for (const candidate of suggestion.candidates) {
    try {
      const locator = page.locator(candidate.selector);
      const matchCount = await locator.count();
      if (matchCount !== 1) {
        report.rejected.push({
          selector: candidate.selector,
          reason: matchCount === 0 ? 'matched no elements' : `matched ${matchCount} elements`,
        });
        continue;
      }

      const element = locator.first();
      const visible = await element.isVisible();
      const editable =
        options.requires === 'editable' ? await element.isEditable() : undefined;
      if (options.requires === 'visible' && !visible) {
        report.rejected.push({ selector: candidate.selector, reason: 'element is not visible' });
      } else if (options.requires === 'editable' && !editable) {
        report.rejected.push({ selector: candidate.selector, reason: 'element is not editable' });
      } else {
        report.verified.push({ ...candidate, matchCount, visible, editable });
      }
    } catch (error) {
      report.rejected.push({
        selector: candidate.selector,
        reason: error instanceof Error ? error.message.split('\n')[0] : String(error),
      });
    }
  }

  return report;
}
