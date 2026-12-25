# Playwright Framework

This repository is a collection of Playwright and TypeScript learning examples. It covers browser and context setup, locators, forms, tables, dropdowns, frames, alerts, SVGs, Shadow DOM, session storage, and optional AI-assisted reporting and locator suggestions.

Most browser tests visit public practice websites. They depend on those websites being available and their pages/selectors remaining unchanged; they are examples rather than a guaranteed-passing end-to-end suite.

## Requirements and setup

- Node.js and npm
- Chromium for the configured Playwright project
- Network access to the practice websites used by the examples

Install dependencies and the browser:

```bash
npm ci
npx playwright install chromium
```

Run the configured suite:

```bash
npx playwright test
```

Run a test file or list discovered tests:

```bash
npx playwright test tests/14_SVG/38_SVG_Advance.spec.ts
npx playwright test --list
```

The project does not define npm scripts, so commands are invoked with `npx`.

### Interactive and standalone scripts

Several examples call `page.pause()` and are intended for interactive debugging. Resume them in Playwright Inspector, or remove/disable the pause before an unattended run. For example:

```powershell
$env:PWDEBUG = "1"
npx playwright test tests/12_iFrame_windows/29_iFrame.spec.ts
```

`02_MultipleContext.ts`, `03_normal.ts`, and `tests/07_Session_Storage/SessionStorage.ts` are standalone scripts rather than files matching Playwright Test's default `*.spec.ts`/`*.test.ts` discovery pattern. Run them directly with `npx ts-node <path-to-file>`.

`SessionStorage.ts` expects `VWO_USER` and `VWO_PWD` in the project-root `.env` file, logs into Wingify/VWO, and writes `user-session.json`. The dashboard tests use that saved session. Both `.env` and `user-session.json` are ignored by Git; provide your own credentials and do not commit either file.

## Playwright configuration

`playwright.config.ts` sets `tests/` as the test directory and configures one Chromium desktop project. Tests run fully in parallel by default. On CI, the config forbids `test.only`, retries failed tests twice, and uses one worker. The default Playwright test timeout applies (30 seconds unless overridden).

The shared browser settings enable headed mode, use a 1920 x 1080 viewport, collect screenshots and video, and record a trace on the first retry. The configuration uses both the Allure reporter and `utils/CustomReporter.ts`; `--list` switches to the list reporter.

Because headed mode is enabled globally, a CI runner without a display may need a virtual display or a headless configuration override.

## Test examples

The numbered folders group examples by topic. The files below describe what each script currently does; some scripts demonstrate an API without asserting a result, and some intentionally include pauses, skipped/fixme tests, or expected failures.

### `tests/01_PlaywrightBasics/`

| File | Purpose |
| --- | --- |
| `01_example.spec.ts` | Checks that Playwright's website title contains "Playwright", then opens "Get started" and checks for the Installation heading. |
| `02_MultipleContext.ts` | Standalone browser script that creates separate admin and viewer contexts, opens the VWO login page in each, then closes both contexts and the browser. |
| `03_normal.ts` | Standalone example of launching Chromium, creating a context and page, visiting `example.com`, printing the title, and closing resources. |
| `04_Verify.spec.ts` | Minimal test that navigates to Google; it currently has no assertion. |

### `tests/02_TestAnnotations/`

| File | Purpose |
| --- | --- |
| `06_TTA_Annotations.spec.ts` | Demonstrates an empty test, skipped and fixme tests, an expected-failure assertion with `test.fail`, a slow test with an extended timeout, and a browser-specific fixme example. |
| `07_TTA_Describe.spec.ts` | Groups Testing Academy navigation examples in `test.describe`; also demonstrates `test.fixme` and `test.skip`. |

### `tests/03_Playwright_CodeGen/`

| File | Purpose |
| --- | --- |
| `05_CodeGen.spec.ts` | Visits the Testing Academy cart/login pages, fills a username and invalid password, and checks the invalid-credentials message. |

### `tests/04_BCP_BrowserContestPage/`

| File | Purpose |
| --- | --- |
| `08_BCP_Example.spec.ts` | Empty placeholder file; it currently contains no test. |
| `09_TC_TTA_Cart_FullHD_Iphone.spec.ts` | Creates a desktop browser context with a 1920 x 1080 viewport, French locale, Paris timezone/geolocation, and geolocation permission; also creates an iPhone-like mobile context. Both visit the VWO login page. |

### `tests/05_locator_Commands/`

| File | Purpose |
| --- | --- |
| `10_TC_Navigation.spec.ts` | Navigates to the Testing Academy multiple-element page with custom timeout, load wait condition, and referer. |
| `11_Project_VWO.spec.ts` | Submits invalid credentials to Wingify/VWO, reads the notification, and checks the invalid-login message. |
| `12_project_VWO_FreeTrail.spec.ts` | Exercises the Wingify free-trial form with an invalid email, checks consent boxes, submits, and checks the validation message. |
| `Assignment_1.spec.ts` | Uses the CURA demo appointment flow, enters the demo login values, and checks that the appointment page opens. |
| `Assignment_2.spec.ts` | Fills the Testing Academy login form and checks a checkbox; it currently makes no result assertion. |

### `tests/06_Playwright_locators/`

| File | Purpose |
| --- | --- |
| `13_Plawrgt_locators_winify.spec.ts` | Uses accessible role locators to submit invalid VWO credentials; ends with an interactive pause. |
| `14_Plawrght_locators_CURA.spec.ts` | Uses label/role locators to demonstrate a failed CURA login followed by a successful demo login and appointment-heading assertion. |
| `15_TTA_Cart_login.spec.ts` | Logs in with the cart application's locked-out demo user and checks the alert text. |

### `tests/07_Session_Storage/`

| File | Purpose |
| --- | --- |
| `16_TestWingifyDashboard.spec.ts` | Uses `user-session.json` as Playwright storage state and opens a VWO dashboard URL in three tests. The first test pauses interactively; the other two wait three seconds. |
| `SessionStorage.ts` | Standalone helper that reads `VWO_USER` and `VWO_PWD` from `.env`, logs in to VWO, and saves browser storage state to `user-session.json`. |

### `tests/09_Multiple_Element_Filter/`

| File | Purpose |
| --- | --- |
| `18_ME.spec.ts` | Reads and prints a group of links, opens the "Forgotten Password" link, and prints the links' `href` attributes. |
| `19_ME_Footer.spec.ts` | Collects footer links, prints their count, and resolves each `href` to an absolute URL. |
| `20_ME_Filter.spec.ts` | Demonstrates filtering a locator collection by text and reading its `href`; it currently uses a misspelled filter string and pauses for inspection. |

### `tests/10_WebTabels/`

| File | Purpose |
| --- | --- |
| `21_WT.spec.ts` | Iterates through a customer table with dynamically constructed XPath selectors and prints the country for Helen Bennett. |
| `22_WT_PW_Filter.spec.ts` | Filters the customer-table row for Helen Bennett and asserts that the country cell is UK. |
| `23_WT.spec.ts` | Reads and prints cell text from each row of a sample table. |
| `24_WT_CheckBox.spec.ts` | Finds the row for Rohan.Mehta and clicks its first checkbox. |
| `25_WT_Pagination.spec.ts` | Traverses employee-table pages until it finds Luca Greco, then prints the employee's email and country; throws if the final page is reached without a match. |
| `26_WT_Pagination_Function.spec.ts` | Extracts pagination into `findRowByName`, searches for Olivia Brown, and prints the matching row, email, and country. |

### `tests/11_WebSelec_DropDown/`

| File | Purpose |
| --- | --- |
| `27_DropDown.spec.ts` | Selects Option 2 from the Internet Herokuapp dropdown and pauses for inspection. |
| `28_L1_DropDown.spec.ts` | Uses custom dropdown controls to select JavaScript and a mid-level experience range; pauses for inspection. |
| `29_L2_DropDown.spec.ts` | Demonstrates searchable single-select, multi-select, and async searchable dropdowns; selects Cypress, Pytest/JUnit, and Delhi, then pauses. |

### `tests/12_iFrame_windows/`

| File | Purpose |
| --- | --- |
| `29_iFrame.spec.ts` | Uses a frame locator to fill vehicle details, select SUV, and submit the frame form; pauses for inspection. |
| `30_FrameSet.spec.ts` | Reads a header from the main frame, lists frame names and URLs, and clicks a link in the side frame. |
| `31_NestediFrames.spec.ts` | Locates three nested frames, fills fields in each, and prints a header from the first frame. |
| `32_Windows_Switch.spec.ts` | Opens a popup window, checks its heading, closes it, and verifies the parent page heading. |

### `tests/13_JS_Alerts/`

| File | Purpose |
| --- | --- |
| `33_JA_Alerts.spec.ts` | Registers a one-time JavaScript alert handler, logs its type/message, accepts it, and accesses the result element. |
| `34_Comfirmation_Alet.spec.ts` | Accepts a JavaScript confirmation dialog and checks that the page reports "You clicked: Ok". |
| `35_Prompt_Alert.spec.ts` | Accepts a JavaScript prompt with the text "Shaurya" and checks the displayed result. |

### `tests/14_SVG/`

| File | Purpose |
| --- | --- |
| `36_SVG_Basic.spec.ts` | Searches Flipkart for "macmini", clicks the first SVG, and prints product titles found by a data-attribute selector. |
| `37_SVG_Advance.spec.ts` | Clicks the blue circle in the Testing Academy SVG widget and checks that the output mentions "Blue circle"; pauses for inspection. |
| `38_SVG_Advance.spec.ts` | Clicks the Q3 bar by accessible label and selects the "3 stars" radio option; pauses for inspection. |
| `39_SVG_MAP_Advance.spec.ts` | Iterates SVG map paths for India, prints their classes, and clicks paths whose class contains `INTR`; pauses for inspection. |
| `40_SVG_Optimized_MAP_Advance.spec.ts` | Iterates SVG paths for India and clicks paths with a class ending in `UP`; pauses for inspection. |

### `tests/15_Shadow_DOM/`

| File | Purpose |
| --- | --- |
| `41_Shadow_DOM.spec.ts` | Uses test IDs and locators to fill a Shadow DOM account card, check its status, increment a cart counter twice and verify its value, then fill and submit a nested card; pauses for inspection. |

### `tests/ai-support.spec.ts`

Contains two local tests that do not launch a browser: one checks the status comparison and counts returned by `analyzeFlaky`, and one checks how `isLocatorFailure` classifies locator errors versus assertion errors.

## AI helpers and reporting

AI functionality is optional. Without a provider API key, the custom reporter still creates a local HTML report and compares test results between runs; AI root-cause analysis, AI flaky summaries, and selector suggestions are disabled.

Configure an AI provider by setting `AI_PROVIDER` and its API key in the shell. Supported providers are `openai`, `deepseek`, `groq`, `openrouter`, and `anthropic`. Use `AI_API_KEY` for a provider-independent key variable, or the provider-specific key such as `OPENAI_API_KEY`. `AI_MODEL` and `AI_BASE_URL` can override defaults. See [AI_SETUP.md](./AI_SETUP.md) for setup and data-handling details.

| File | Responsibility |
| --- | --- |
| `ai/config/providers.ts` | Defines supported providers, API dialects, endpoints, default models, and environment-variable lookup. |
| `ai/llmClient.ts` | Sends JSON requests to the configured provider, applies a 45-second timeout, and validates/parses the text response. |
| `ai/agents/flakyAnalyzer.ts` | Compares test status maps between runs, counts current failures/timeouts, and optionally asks AI to summarize status changes. |
| `ai/agents/rcaAgent.ts` | Requests a structured root-cause verdict for a failed test, including severity, priority, cause, and suggested fixes. |
| `ai/agents/selfHealAgent.ts` | Requests up to three candidate selectors for a locator failure; it returns suggestions rather than changing a test. |
| `utils/selfHeal.ts` | Detects common locator errors, builds a limited DOM-attribute digest, and checks proposed selectors for match count and optional visibility/editability requirements. |
| `utils/CustomReporter.ts` | Records test results and writes `playwright-report/custom-report.html`, with summary cards, search/status filters, steps, errors, output, AI analysis, and attached self-heal suggestions. It stores per-run status snapshots under `playwright-report/runs/` to compare consecutive runs. |

When AI reporting is enabled, failed test titles, file names, error messages, and a short stack excerpt may be sent to the configured provider. The locator digest contains selector-related attributes but excludes page text and input values. Do not enable AI for test runs whose data must stay local.

The Allure reporter also writes result data to `allure-results/`. Typical local commands to view Allure results are:

```bash
npx allure generate allure-results --clean -o allure-report
npx allure open allure-report
```

## Other project files

- `package.json` lists Playwright Test, TypeScript, ts-node, dotenv, and Allure dependencies. It currently has no npm scripts.
- `package-lock.json` locks the dependency tree used by `npm ci`.
- `tsconfig.json` enables strict TypeScript checking with Node 16 module resolution and ES2021 output.
- `.github/workflows/playwright.yml` runs dependency installation, installs Playwright browsers, runs the test suite on pushes and pull requests to `main` or `master`, and uploads the Playwright report.
- `.gitignore` excludes installed dependencies, generated test/report output, `.env`, and `user-session.json`.
- `.vscode/settings.json` maps the VS Code Code Runner TypeScript command to `npx ts-node`.

## Generated and local-only files

The following are runtime output or local credentials, not source files: `node_modules/`, `allure-results/`, `playwright-report/`, `test-results/`, `.env`, and `user-session.json`. Do not commit credentials, browser sessions, or test artifacts containing private data.
