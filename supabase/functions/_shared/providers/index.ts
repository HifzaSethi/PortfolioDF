import { validateExternalHttpsUrl } from '../crypto.ts';
import { anthropicAdapter } from './anthropic.ts';
import { geminiAdapter } from './gemini.ts';
import { openaiAdapter } from './openai.ts';
import { createOpenAiCompatibleAdapter } from './openaiCompatible.ts';
import { getProviderRegistryItem } from './registry.ts';
import { ProviderCallError, type ProviderAdapter } from './types.ts';

export * from './types.ts';
export * from './registry.ts';

export function getProviderAdapter(
  providerId: string,
  customLabel?: string | null
): ProviderAdapter {
  const registryItem = getProviderRegistryItem(providerId);
  if (!registryItem) {
    throw new ProviderCallError({
      category: 'bad_request',
      adminMessage: `Unknown provider "${providerId}".`,
    });
  }

  if (registryItem.id === 'gemini') return geminiAdapter;
  if (registryItem.id === 'openai') return openaiAdapter;
  if (registryItem.id === 'anthropic') return anthropicAdapter;

  const displayLabel = customLabel?.trim() || registryItem.label;
  return createOpenAiCompatibleAdapter(displayLabel);
}

export function resolveEffectiveBaseUrl(
  providerId: string,
  savedBaseUrl: string | null | undefined
): string | null {
  const item = getProviderRegistryItem(providerId);
  if (!item) return null;

  const trimmed = (savedBaseUrl ?? '').trim();
  const candidate = item.allowsBaseUrlEdit
    ? trimmed || item.defaultBaseUrl || ''
    : item.defaultBaseUrl || '';

  if (!candidate) return null;
  const validated = validateExternalHttpsUrl(candidate);
  if (!validated.ok) {
    throw new ProviderCallError({
      category: 'bad_request',
      adminMessage: `${item.label}: ${validated.error}`,
    });
  }
  return validated.normalizedUrl;
}
