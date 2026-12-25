import type {
  FullConfig,
  FullResult,
  Reporter,
  TestCase,
  TestResult,
  TestStep,
} from '@playwright/test/reporter';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { analyzeFlaky, type BuildSummary, type FlakyResult } from '../ai/agents/flakyAnalyzer';
import { analyzeFailure, type RcaVerdict } from '../ai/agents/rcaAgent';
import { hasApiKey } from '../ai/config/providers';
import type { HealReport } from './selfHeal';

interface ReportEntry {
  title: string;
  fullTitle: string;
  file: string;
  line: number;
  status: string;
  duration: number;
  retry: number;
  steps: TestStep[];
  output: string[];
  error?: string;
  stack?: string;
  verdict?: RcaVerdict;
  healReport?: HealReport;
}

class CustomReporter implements Reporter {
  private readonly tests: ReportEntry[] = [];
  private outputFile = '';
  private startedAt = new Date();
  private flakyResult?: FlakyResult;

  onBegin(_config: FullConfig): void {
    this.startedAt = new Date();
    this.outputFile = path.join(process.cwd(), 'playwright-report', 'custom-report.html');
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const file = path.relative(process.cwd(), test.location.file).replace(/\\/g, '/');
    for (const chunk of result.stdout) {
      process.stdout.write(typeof chunk === 'string' ? chunk : chunk.toString('utf8'));
    }
    for (const chunk of result.stderr) {
      process.stderr.write(typeof chunk === 'string' ? chunk : chunk.toString('utf8'));
    }
    this.tests.push({
      title: test.title,
      fullTitle: `${file} › ${test.titlePath().join(' › ')}`,
      file,
      line: test.location.line,
      status: result.status,
      duration: result.duration,
      retry: result.retry,
      steps: result.steps,
      output: [...result.stdout, ...result.stderr].map((chunk) =>
        typeof chunk === 'string' ? chunk : chunk.toString('utf8'),
      ),
      error: result.error?.message,
      stack: result.error?.stack,
      healReport: this.readHealReport(result),
    });
  }

  async onEnd(_result: FullResult): Promise<void> {
    await this.addAiAnalysis();
    const passed = this.tests.filter((test) => test.status === 'passed').length;
    const failed = this.tests.filter(
      (test) =>
        test.status === 'failed' ||
        test.status === 'timedOut' ||
        test.status === 'interrupted',
    ).length;
    const skipped = this.tests.filter((test) => test.status === 'skipped').length;
    const totalDuration = this.tests.reduce((duration, test) => duration + test.duration, 0);
    const runStatus =
      failed > 0
        ? 'failed'
        : this.tests.length > 0 && skipped === this.tests.length
          ? 'skipped'
          : this.tests.length > 0
            ? 'passed'
            : 'empty';
    const rows = this.tests.map((test) => this.renderTest(test)).join('\n');
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Playwright Custom Report</title>
  <style>
    :root {
      color-scheme: light;
      font: 14px/1.5 Inter, "Segoe UI", Arial, sans-serif;
      color: #172033;
      background: #f3f6fb;
      font-synthesis: none;
      text-rendering: optimizeLegibility;
      --muted: #64748b;
      --line: #e2e8f0;
      --surface: #fff;
      --green: #16845b;
      --red: #c24148;
      --amber: #a16207;
      --blue: #3659c9;
    }
    * { box-sizing: border-box; }
    body { min-width: 320px; margin: 0; background: #f3f6fb; }
    button, input, select { font: inherit; }
    .hero {
      color: #fff;
      background: radial-gradient(ellipse at 85% 0, #354f94 0, transparent 38%), #111c35;
      padding: 30px 24px 62px;
    }
    .hero-inner, main { width: min(1120px, calc(100% - 40px)); margin: 0 auto; }
    .hero-inner { display: flex; align-items: flex-start; justify-content: space-between; gap: 24px; }
    .eyebrow { margin: 0 0 5px; color: #9fb3df; font-size: 11px; font-weight: 700; letter-spacing: .14em; }
    h1 { margin: 0; font-size: clamp(24px, 3vw, 32px); line-height: 1.2; letter-spacing: -.03em; }
    .run-meta { display: flex; align-items: flex-end; flex-direction: column; gap: 8px; color: #cbd5e1; text-align: right; }
    .run-badge { border: 1px solid #ffffff2e; border-radius: 999px; padding: 4px 11px; color: #d7e8ff; background: #ffffff12; font-size: 12px; font-weight: 700; }
    .run-badge.failed { color: #ffd8d8; background: #8b303b55; }
    .run-badge.skipped { color: #ffe8b0; background: #8a641c55; }
    .run-date { font-size: 12px; }
    main { padding-bottom: 48px; }
    .summary-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-top: -34px; }
    .summary-card {
      min-height: 112px; padding: 17px 19px; border: 1px solid var(--line); border-radius: 12px;
      background: var(--surface); box-shadow: 0 5px 16px #13254a0d;
    }
    .summary-label { display: block; color: var(--muted); font-size: 12px; font-weight: 600; }
    .summary-value { display: block; margin-top: 6px; color: #172033; font-size: 29px; font-weight: 750; line-height: 1.15; }
    .summary-note { display: block; margin-top: 5px; color: #8793a7; font-size: 11px; }
    .summary-card.passed .summary-value { color: var(--green); }
    .summary-card.failed .summary-value { color: var(--red); }
    .summary-card.skipped .summary-value { color: var(--amber); }
    .section-heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin: 30px 0 13px; }
    h2 { margin: 0; color: #18243a; font-size: 18px; letter-spacing: -.015em; }
    .results-count { color: var(--muted); font-size: 12px; }
    .filters { display: flex; gap: 9px; }
    .filters input, .filters select {
      min-height: 38px; border: 1px solid #d5deeb; border-radius: 8px; padding: 0 11px;
      color: #263248; background: #fff; outline: none;
    }
    .filters input { width: min(280px, 42vw); }
    .filters input:focus, .filters select:focus { border-color: #6984dc; box-shadow: 0 0 0 3px #6984dc25; }
    .test-list { display: grid; gap: 12px; }
    .test-card {
      --status: #94a3b8;
      overflow: hidden; border: 1px solid var(--line); border-left: 4px solid var(--status);
      border-radius: 10px; background: var(--surface); box-shadow: 0 3px 12px #13254a08;
    }
    .test-card.status-passed { --status: #24a477; }
    .test-card.status-failed, .test-card.status-timedout, .test-card.status-interrupted { --status: #d24c55; }
    .test-card.status-skipped { --status: #d29a32; }
    .test-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; padding: 17px 19px 13px; }
    .test-title-line { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; }
    h3 { margin: 0; color: #172033; font-size: 15px; font-weight: 700; overflow-wrap: anywhere; }
    .status-badge { display: inline-flex; align-items: center; border-radius: 999px; padding: 3px 9px; background: #f1f5f9; color: #475569; font-size: 10px; font-weight: 800; letter-spacing: .045em; text-transform: uppercase; }
    .status-passed .status-badge { color: #08734c; background: #e8f7f0; }
    .status-failed .status-badge, .status-timedout .status-badge, .status-interrupted .status-badge { color: #a72d38; background: #fff0f0; }
    .status-skipped .status-badge { color: #875506; background: #fff7e6; }
    .test-location { margin: 7px 0 0; color: var(--muted); font-size: 11px; overflow-wrap: anywhere; }
    .duration { flex: 0 0 auto; color: #475569; font-size: 12px; font-weight: 650; white-space: nowrap; }
    .test-meta { display: flex; flex-wrap: wrap; gap: 7px 18px; padding: 0 19px 14px; color: #718096; font-size: 11px; }
    .details-list { border-top: 1px solid #edf1f6; }
    details { border-bottom: 1px solid #edf1f6; }
    details:last-child { border-bottom: 0; }
    summary { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 11px 19px; color: #34425a; cursor: pointer; font-size: 12px; font-weight: 650; list-style: none; }
    summary::-webkit-details-marker { display: none; }
    summary::after { content: "+"; color: #8793a7; font-size: 16px; font-weight: 400; }
    details[open] > summary::after { content: "−"; }
    .detail-content { padding: 0 19px 14px; color: #475569; font-size: 12px; }
    .detail-content ul { margin: 0; padding-left: 19px; }
    .detail-content li { padding: 2px 0; }
    .detail-content li.failed { color: var(--red); }
    .detail-content li.passed { color: #475569; }
    pre { max-height: 320px; overflow: auto; margin: 0; border: 1px solid #e6ebf2; border-radius: 7px; padding: 12px; color: #263248; background: #f7f9fc; font: 12px/1.55 Consolas, "Courier New", monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
    .error-output { border-color: #f2c9cb; color: #8e2630; background: #fff8f8; }
    .flaky-panel { margin-top: 20px; border: 1px solid #dfe6f2; border-radius: 10px; padding: 17px 19px; background: #fff; }
    .flaky-panel h2 { font-size: 15px; }
    .flaky-panel p { margin: 8px 0 0; color: var(--muted); font-size: 12px; }
    .flaky-panel ul { margin: 8px 0 0; padding-left: 20px; color: #475569; font-size: 12px; }
    .empty-state { border: 1px dashed #cbd5e1; border-radius: 10px; padding: 28px; color: var(--muted); background: #fff; text-align: center; }
    .footer { margin-top: 25px; color: #94a3b8; font-size: 11px; text-align: center; }
    [hidden] { display: none !important; }
    @media (max-width: 720px) {
      .hero { padding: 24px 0 54px; }
      .hero-inner { flex-direction: column; }
      .run-meta { align-items: flex-start; text-align: left; }
      .summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
      .summary-card { min-height: 96px; padding: 14px; }
      .section-heading { align-items: flex-start; flex-direction: column; }
      .filters { width: 100%; }
      .filters input { flex: 1; width: auto; min-width: 0; }
      .test-heading { padding: 14px; }
      .test-meta { padding: 0 14px 12px; }
      summary { padding-right: 14px; padding-left: 14px; }
      .detail-content { padding-right: 14px; padding-left: 14px; }
    }
    @media (max-width: 390px) {
      .summary-grid { grid-template-columns: 1fr 1fr; }
      .summary-value { font-size: 24px; }
      .test-heading { flex-direction: column; gap: 7px; }
    }
  </style>
</head>
<body>
  <header class="hero">
    <div class="hero-inner">
      <div>
        <p class="eyebrow">TEST AUTOMATION REPORT</p>
        <h1>Playwright Test Report</h1>
      </div>
      <div class="run-meta">
        <span class="run-badge ${runStatus}">${runStatus === 'empty' ? 'No tests recorded' : `Run ${runStatus}`}</span>
        <span class="run-date">Started ${this.escape(this.startedAt.toLocaleString())}</span>
      </div>
    </div>
  </header>
  <main>
    <section class="summary-grid" aria-label="Run summary">
      <article class="summary-card">
        <span class="summary-label">Total tests</span>
        <strong class="summary-value">${this.tests.length}</strong>
        <span class="summary-note">Run time ${this.formatDuration(totalDuration)}</span>
      </article>
      <article class="summary-card passed">
        <span class="summary-label">Passed</span>
        <strong class="summary-value">${passed}</strong>
        <span class="summary-note">${this.tests.length ? `${Math.round((passed / this.tests.length) * 100)}% pass rate` : 'No results yet'}</span>
      </article>
      <article class="summary-card failed">
        <span class="summary-label">Failed</span>
        <strong class="summary-value">${failed}</strong>
        <span class="summary-note">Failed, timed out, or interrupted</span>
      </article>
      <article class="summary-card skipped">
        <span class="summary-label">Skipped</span>
        <strong class="summary-value">${skipped}</strong>
        <span class="summary-note">Not executed</span>
      </article>
    </section>
    ${this.renderFlakyResult()}
    <section aria-labelledby="results-heading">
      <div class="section-heading">
        <div>
          <h2 id="results-heading">Test results</h2>
          <span class="results-count" id="results-count">Showing ${this.tests.length} tests</span>
        </div>
        <div class="filters">
          <input id="test-search" type="search" placeholder="Search tests..." aria-label="Search tests">
          <select id="status-filter" aria-label="Filter by status">
            <option value="all">All statuses</option>
            <option value="passed">Passed</option>
            <option value="failed">Failed</option>
            <option value="timedOut">Timed out</option>
            <option value="skipped">Skipped</option>
            <option value="interrupted">Interrupted</option>
          </select>
        </div>
      </div>
      <div class="test-list" id="test-list">${rows || '<p class="empty-state">No tests were recorded for this run.</p>'}</div>
      <p class="empty-state" id="no-matches" hidden>No tests match these filters.</p>
    </section>
    <footer class="footer">Generated by the Playwright custom reporter</footer>
  </main>
  <script>
    const searchInput = document.getElementById('test-search');
    const statusFilter = document.getElementById('status-filter');
    const testCards = Array.from(document.querySelectorAll('.test-card'));
    const resultsCount = document.getElementById('results-count');
    const noMatches = document.getElementById('no-matches');
    function filterTests() {
      const query = searchInput.value.trim().toLowerCase();
      const status = statusFilter.value;
      let visible = 0;
      for (const card of testCards) {
        const matchesQuery = card.textContent.toLowerCase().includes(query);
        const matchesStatus = status === 'all' || card.dataset.status === status.toLowerCase();
        card.hidden = !(matchesQuery && matchesStatus);
        if (!card.hidden) visible += 1;
      }
      resultsCount.textContent = 'Showing ' + visible + ' of ' + testCards.length + ' tests';
      noMatches.hidden = visible > 0 || testCards.length === 0;
    }
    searchInput.addEventListener('input', filterTests);
    statusFilter.addEventListener('change', filterTests);
  </script>
</body>
</html>`;

    fs.mkdirSync(path.dirname(this.outputFile), { recursive: true });
    fs.writeFileSync(this.outputFile, html, 'utf8');
    console.log(`Custom HTML report: ${this.outputFile}`);
  }

  private async addAiAnalysis(): Promise<void> {
    const current: BuildSummary = {
      runId: this.startedAt.toISOString().replace(/[:.]/g, '-'),
      tests: Object.fromEntries(this.tests.map((test) => [test.fullTitle, test.status])),
    };
    const previous = this.saveBuildSnapshot(current);
    let aiEnabled = false;
    try {
      aiEnabled = hasApiKey();
    } catch (error) {
      console.warn('AI reporting configuration error:', this.errorMessage(error));
    }

    if (aiEnabled) {
      for (const test of this.tests.filter(
        (entry) => entry.status === 'failed' || entry.status === 'timedOut',
      )) {
        try {
          test.verdict = await analyzeFailure({
            title: test.fullTitle,
            file: `${test.file}:${test.line}`,
            error: test.error || 'Unknown test failure',
            stack: test.stack,
          });
        } catch (error) {
          console.warn(`RCA analysis failed for "${test.title}":`, this.errorMessage(error));
        }
      }
    }

    if (previous) {
      try {
        this.flakyResult = await analyzeFlaky(previous, current, aiEnabled);
      } catch (error) {
        console.warn('Flaky analysis failed:', this.errorMessage(error));
      }
    }
  }

  private saveBuildSnapshot(current: BuildSummary): BuildSummary | undefined {
    const runsDirectory = path.join(path.dirname(this.outputFile), 'runs');
    try {
      fs.mkdirSync(runsDirectory, { recursive: true });
      const previousFile = fs
        .readdirSync(runsDirectory)
        .filter((name) => name.endsWith('.json'))
        .sort()
        .pop();
      let previous: BuildSummary | undefined;

      if (previousFile) {
        try {
          const parsed: unknown = JSON.parse(
            fs.readFileSync(path.join(runsDirectory, previousFile), 'utf8'),
          );
          if (this.isBuildSummary(parsed)) {
            previous = parsed;
          } else {
            console.warn(`Ignoring invalid AI run snapshot: ${previousFile}`);
          }
        } catch (error) {
          console.warn(
            `Could not read AI run snapshot "${previousFile}":`,
            this.errorMessage(error),
          );
        }
      }

      fs.writeFileSync(
        path.join(runsDirectory, `run-${current.runId}.json`),
        JSON.stringify(current, null, 2),
        'utf8',
      );
      return previous;
    } catch (error) {
      console.warn('Could not save AI run snapshot:', this.errorMessage(error));
      return undefined;
    }
  }

  private isBuildSummary(value: unknown): value is BuildSummary {
    if (typeof value !== 'object' || value === null || !('runId' in value) || !('tests' in value)) {
      return false;
    }
    const tests = value.tests;
    return (
      typeof value.runId === 'string' &&
      typeof tests === 'object' &&
      tests !== null &&
      Object.values(tests).every((status) => typeof status === 'string')
    );
  }

  private readHealReport(result: TestResult): HealReport | undefined {
    const attachment = result.attachments.find(
      (item) => item.name === 'self-heal' && item.contentType === 'application/json',
    );
    if (!attachment) {
      return undefined;
    }

    try {
      const body = attachment.body
        ? attachment.body.toString('utf8')
        : attachment.path
          ? fs.readFileSync(attachment.path, 'utf8')
          : '';
      const parsed: unknown = JSON.parse(body);
      return this.isHealReport(parsed) ? parsed : undefined;
    } catch (error) {
      console.warn('Could not read self-heal attachment:', this.errorMessage(error));
      return undefined;
    }
  }

  private isHealReport(value: unknown): value is HealReport {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const isCandidate = (candidate: unknown): candidate is Record<string, unknown> =>
      typeof candidate === 'object' &&
      candidate !== null &&
      'selector' in candidate &&
      typeof candidate.selector === 'string' &&
      'reason' in candidate &&
      typeof candidate.reason === 'string';
    return (
      'failedSelector' in value &&
      typeof value.failedSelector === 'string' &&
      'intent' in value &&
      typeof value.intent === 'string' &&
      'verified' in value &&
      Array.isArray(value.verified) &&
      value.verified.every(
        (candidate) =>
          isCandidate(candidate) &&
          typeof candidate.matchCount === 'number' &&
          typeof candidate.visible === 'boolean',
      ) &&
      'rejected' in value &&
      Array.isArray(value.rejected) &&
      value.rejected.every(isCandidate) &&
      (!('unavailableReason' in value) || typeof value.unavailableReason === 'string')
    );
  }

  private renderFlakyResult(): string {
    if (!this.flakyResult) {
      return '';
    }
    const tests = this.flakyResult.flaky.length
      ? `<ul>${this.flakyResult.flaky
          .map((test) => `<li>${this.escape(test)}</li>`)
          .join('')}</ul>`
      : '';
    const summary = this.flakyResult.summary
      ? `<p>${this.escape(this.flakyResult.summary)}</p>`
      : '';
    return `<section class="flaky-panel">
      <h2>Flaky test comparison</h2>
      <p>Changed status: ${this.flakyResult.counts.flaky} · Current failures: ${this.flakyResult.counts.failing} · Compared: ${this.flakyResult.counts.total}</p>
      ${summary}${tests}</section>`;
  }

  private renderTest(test: ReportEntry): string {
    const steps = this.renderSteps(test.steps);
    const statusClass = test.status.toLowerCase().replace(/[^a-z0-9-]/g, '-');
    const statusLabel = test.status.replace(/([A-Z])/g, ' $1');
    const output = test.output.length
      ? `<details><summary>Test output</summary><div class="detail-content"><pre>${this.escape(test.output.join('\n'))}</pre></div></details>`
      : '';
    const error = test.error
      ? `<details open><summary>Error</summary><div class="detail-content"><pre class="error-output">${this.escape(
          [test.error, test.stack].filter(Boolean).join('\n\n'),
        )}</pre></div></details>`
      : '';
    const verdict = test.verdict
      ? `<details open><summary>AI failure analysis · ${this.escape(
          test.verdict.severity,
        )} · ${this.escape(test.verdict.priority)}</summary><div class="detail-content">
        <p>${this.escape(test.verdict.rootCause)}</p>
        <ul>${test.verdict.fixes.map((fix) => `<li>${this.escape(fix)}</li>`).join('')}</ul></div>
      </details>`
      : '';
    const healReport = test.healReport ? this.renderHealReport(test.healReport) : '';

    return `<article class="test-card status-${this.escape(statusClass)}" data-status="${this.escape(test.status.toLowerCase())}">
  <div class="test-heading">
    <div>
      <div class="test-title-line">
        <span class="status-badge">${this.escape(statusLabel)}</span>
        <h3>${this.escape(test.title)}</h3>
      </div>
      <p class="test-location">${this.escape(test.file)}:${test.line}</p>
    </div>
    <span class="duration">${this.formatDuration(test.duration)}</span>
  </div>
  <div class="test-meta"><span>Retry ${test.retry}</span><span>${test.steps.length} top-level steps</span></div>
  <div class="details-list">
    ${steps ? `<details><summary>Steps <span>${test.steps.length}</span></summary><div class="detail-content"><ul>${steps}</ul></div></details>` : ''}
    ${error}
    ${verdict}
    ${healReport}
    ${output}
  </div>
</article>`;
  }

  private renderHealReport(report: HealReport): string {
    const verified = report.verified
      .map(
        (candidate) =>
          `<li><code>${this.escape(candidate.selector)}</code> — ${this.escape(candidate.reason)} (matched ${candidate.matchCount}, visible: ${candidate.visible})</li>`,
      )
      .join('');
    const rejected = report.rejected
      .map(
        (candidate) =>
          `<li><code>${this.escape(candidate.selector)}</code> — ${this.escape(candidate.reason)}</li>`,
      )
      .join('');
    const unavailable = report.unavailableReason
      ? `<p>${this.escape(report.unavailableReason)}</p>`
      : '';
    return `<details><summary>Self-heal suggestions for ${this.escape(report.intent)}</summary>
      <div class="detail-content"><p>Original selector: <code>${this.escape(report.failedSelector)}</code></p>
      ${unavailable}
      ${verified ? `<h4>Verified candidates</h4><ul>${verified}</ul>` : ''}
      ${rejected ? `<h4>Rejected candidates</h4><ul>${rejected}</ul>` : ''}</div>
    </details>`;
  }

  private renderSteps(steps: TestStep[]): string {
    return steps
      .map((step) => {
        const status = step.error ? 'failed' : 'passed';
        const nested = this.renderSteps(step.steps);
        return `<li class="${status}">${this.escape(step.title)} <small>(${step.duration} ms)</small>${
          nested ? `<ul>${nested}</ul>` : ''
        }</li>`;
      })
      .join('');
  }

  private escape(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };
      return entities[character];
    });
  }

  private formatDuration(milliseconds: number): string {
    return milliseconds < 1000
      ? `${Math.round(milliseconds)} ms`
      : `${(milliseconds / 1000).toFixed(1)} s`;
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}

export default CustomReporter;
