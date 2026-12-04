function responsePayload(error: any): any {
  const data = error?.response?.data;
  if (typeof data !== 'string') return data;
  try { return JSON.parse(data); } catch { return undefined; }
}

function waitMessage(error: any, payload: any): string {
  const bodySeconds = Number(payload?.retry_after_seconds || 0);
  const headerSeconds = Number(error?.response?.headers?.['retry-after'] || 0);
  const seconds = bodySeconds || headerSeconds || 600;
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return `You're doing that a little too quickly. Please wait ${minutes} minute${minutes === 1 ? '' : 's'} and try again.`;
}

const technicalMessage = /(rate limit|internal server|database|mongo|redis|exception|stack trace|webhook|durable|idempoten|status code|unknown error|not configured|api error|network error|\bfailed\b)/i;

export function friendlyToastText(message: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const text = typeof message === 'string' ? message.trim() : '';
  if (!text) return fallback;
  if (/rate limit|too many requests/i.test(text)) return `You're doing that a little too quickly. Please wait 10 minutes and try again.`;
  if (/timeout|timed out|taking longer/i.test(text)) return 'This is taking longer than expected. Please try again.';
  if (technicalMessage.test(text)) return fallback;
  return text;
}

export function friendlyApiErrorMessage(error: any, fallback = 'We could not complete that action. Please try again.'): string {
  const payload = responsePayload(error);
  const status = Number(error?.response?.status || 0);
  const safeFallback = friendlyToastText(fallback);

  if (status === 429) return waitMessage(error, payload);
  if (!error?.response && (error?.code === 'ECONNABORTED' || /timeout/i.test(error?.message || ''))) return 'This is taking longer than expected. Please try again.';
  if (!error?.response) return 'We could not connect. Check your internet connection and try again.';
  if (status >= 500) return `${safeFallback} If it continues, check Operations.`;
  if (status === 401 && (error?.hadAuthToken || localStorage.getItem('admin_token'))) return 'Your session has expired. Please sign in again.';
  if (status === 403) return 'Your account is not allowed to perform that action.';
  return friendlyToastText(payload?.error || payload?.message, safeFallback);
}

export function normalizeApiError(error: any): any {
  const message = friendlyApiErrorMessage(error);
  error.userMessage = message;
  error.message = message;
  if (error.response && error.response.data && typeof error.response.data === 'object') {
    error.response.data = { ...error.response.data, error: message };
  }
  return error;
}
