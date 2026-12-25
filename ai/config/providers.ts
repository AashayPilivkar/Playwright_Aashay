export type ProviderName = 'openai' | 'deepseek' | 'groq' | 'openrouter' | 'anthropic';

export interface ProviderConfig {
  name: ProviderName;
  dialect: 'openai' | 'anthropic';
  baseUrl: string;
  model: string;
  apiKey?: string;
}

interface ProviderDefaults {
  dialect: ProviderConfig['dialect'];
  baseUrl: string;
  model: string;
  keyVariable: string;
}

const PROVIDERS: Record<ProviderName, ProviderDefaults> = {
  openai: {
    dialect: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    keyVariable: 'OPENAI_API_KEY',
  },
  deepseek: {
    dialect: 'openai',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-chat',
    keyVariable: 'DEEPSEEK_API_KEY',
  },
  groq: {
    dialect: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    keyVariable: 'GROQ_API_KEY',
  },
  openrouter: {
    dialect: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-4o-mini',
    keyVariable: 'OPENROUTER_API_KEY',
  },
  anthropic: {
    dialect: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    model: 'claude-3-5-haiku-latest',
    keyVariable: 'ANTHROPIC_API_KEY',
  },
};

function isProviderName(value: string): value is ProviderName {
  return Object.prototype.hasOwnProperty.call(PROVIDERS, value);
}

export function resolveProvider(): ProviderConfig {
  const requested = (process.env.AI_PROVIDER || 'openai').trim().toLowerCase();
  if (!isProviderName(requested)) {
    throw new Error(
      `Unsupported AI_PROVIDER "${requested}". Choose: ${Object.keys(PROVIDERS).join(', ')}.`,
    );
  }

  const defaults = PROVIDERS[requested];
  const apiKey = (
    process.env.AI_API_KEY ||
    process.env[defaults.keyVariable] ||
    ''
  ).trim();

  return {
    name: requested,
    dialect: defaults.dialect,
    baseUrl: (process.env.AI_BASE_URL || defaults.baseUrl).replace(/\/+$/, ''),
    model: (process.env.AI_MODEL || defaults.model).trim(),
    apiKey: apiKey || undefined,
  };
}

export function hasApiKey(): boolean {
  return resolveProvider().apiKey !== undefined;
}
