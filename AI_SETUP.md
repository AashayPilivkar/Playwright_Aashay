# Optional AI analysis and locator recovery

The custom reporter compares test results between runs without an API key. AI failure analysis, AI flaky-test summaries, and locator suggestions are opt-in and require a supported provider key.

Set these variables in the shell before running Playwright:

```powershell
$env:AI_PROVIDER = "openai"
$env:OPENAI_API_KEY = "your-key"
```

Supported `AI_PROVIDER` values are `openai`, `deepseek`, `groq`, `openrouter`, and `anthropic`. Alternatively, set `AI_API_KEY` for the selected provider. `AI_MODEL` and `AI_BASE_URL` optionally override the provider defaults.

When enabled, the reporter sends failed test titles, file names, error messages, and a short stack excerpt to the configured provider for root-cause analysis. Flaky summaries send changed test names and statuses. Do not enable this for runs containing data that must remain local.

## Locator suggestions

`healLocator` asks for candidate selectors and verifies each against the current page. It never replaces or applies a locator automatically. The DOM summary excludes page text and input values, but includes selector-related attributes such as IDs, names, roles, and test IDs.

```ts
import { healLocator } from '../utils/selfHeal';

const recovery = await healLocator(page, '#old-username', 'the username input', {
  requires: 'editable',
});

await testInfo.attach('self-heal', {
  body: JSON.stringify(recovery),
  contentType: 'application/json',
});
```

Verified and rejected candidates appear in the custom HTML report when attached as `self-heal` JSON. Review a candidate before using it in a test.
