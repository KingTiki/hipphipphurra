import { state, t } from './state.js';
export async function api(path, { method = 'GET', body, expected } = {}) {
  const response = await fetch(path, {
    method,
    headers: {
      'Accept-Language': state.language,
      ...(method !== 'GET' ? { 'X-Hipphipphurra': '1' } : {}),
      ...(expected ? { 'X-Expected-Updated-At': expected } : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error || t('error.internal'));
    error.code = result.code || 'internal';
    error.params = result.params;
    throw error;
  }
  return result;
}
