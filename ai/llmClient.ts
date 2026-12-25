import { resolveProvider } from './config/providers';

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : undefined;
}

function getModelText(payload: unknown, dialect: 'openai' | 'anthropic'): string {
  const root = asRecord(payload);
  if (!root) {
    throw new Error('AI provider returned an invalid response.');
  }

  if (dialect === 'openai') {
    const choices = root.choices;
    const choice = Array.isArray(choices) ? asRecord(choices[0]) : undefined;
    const message = asRecord(choice?.message);
    if (typeof message?.content === 'string') {
      return message.content;
    }
  } else {
    const content = root.content;
    if (Array.isArray(content)) {
      const text = content
        .map(asRecord)
        .find((block) => block?.type === 'text' && typeof block.text === 'string')?.text;
      if (typeof text === 'string') {
        return text;
      }
    }
  }

  throw new Error('AI provider response did not contain text.');
}

function parseJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return JSON.parse(fenced ? fenced[1] : trimmed) as unknown;
}

export async function requestJson(
  system: string,
  prompt: string,
  maxTokens: number,
): Promise<unknown> {
  const provider = resolveProvider();
  if (!provider.apiKey) {
    throw new Error('AI analysis is disabled: configure an API key to enable it.');
  }

  const isAnthropic = provider.dialect === 'anthropic';
  const endpoint = `${provider.baseUrl}/${isAnthropic ? 'messages' : 'chat/completions'}`;
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    ...(isAnthropic
      ? {
          'x-api-key': provider.apiKey,
          'anthropic-version': '2023-06-01',
        }
      : { authorization: `Bearer ${provider.apiKey}` }),
  };
  const body = isAnthropic
    ? {
        model: provider.model,
        max_tokens: maxTokens,
        system,
        messages: [{ role: 'user', content: prompt }],
      }
    : {
        model: provider.model,
        max_tokens: maxTokens,
        temperature: 0,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: prompt },
        ],
      };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const responseText = await response.text();
    if (!response.ok) {
      throw new Error(
        `AI provider request failed (${response.status}): ${responseText.slice(0, 300)}`,
      );
    }

    let payload: unknown;
    try {
      payload = JSON.parse(responseText) as unknown;
    } catch {
      throw new Error('AI provider returned a non-JSON response.');
    }
    return parseJson(getModelText(payload, provider.dialect));
  } finally {
    clearTimeout(timeout);
  }
}
