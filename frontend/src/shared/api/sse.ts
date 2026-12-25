export type SseEventType = 'chunk' | 'completion' | 'usage' | 'error';

export interface StructuredSseEvent {
  type: SseEventType;
  correlationId: string;
  data: Record<string, unknown>;
}

export type MockAttemptOutcome =
  | 'in_progress'
  | 'success'
  | 'http_429'
  | 'http_400'
  | 'stream_error';

export interface MockProviderAttempt {
  attempt: 1 | 2;
  providerId: string;
  outcome: MockAttemptOutcome;
  recoverable: boolean | null;
  contentStarted: boolean;
}

export function isFallbackEligible(attempt: Pick<MockProviderAttempt, 'attempt' | 'recoverable' | 'contentStarted'>): boolean {
  return attempt.recoverable === true && !attempt.contentStarted && attempt.attempt < 2;
}

export class SseProtocolError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SseProtocolError';
  }
}

function parseEventBlock(block: string): StructuredSseEvent | null {
  let eventType: string | undefined;
  const dataLines: string[] = [];

  for (const line of block.split(/\r?\n/)) {
    if (!line || line.startsWith(':')) continue;
    const colon = line.indexOf(':');
    const field = colon === -1 ? line : line.slice(0, colon);
    const value = colon === -1 ? '' : line.slice(colon + 1).replace(/^ /, '');
    if (field === 'event') eventType = value;
    if (field === 'data') dataLines.push(value);
  }

  if (dataLines.length === 0) return null;
  if (!eventType || !['chunk', 'completion', 'usage', 'error'].includes(eventType)) {
    throw new SseProtocolError(`Unsupported or missing SSE event type: ${eventType ?? '(missing)'}`);
  }

  let data: unknown;
  try {
    data = JSON.parse(dataLines.join('\n'));
  } catch {
    throw new SseProtocolError(`Malformed JSON in ${eventType} SSE event`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new SseProtocolError(`Expected a JSON object in ${eventType} SSE event`);
  }

  const record = data as Record<string, unknown>;
  const correlationId =
    record.correlationId ?? record.correlation_id ?? record.request_id ?? record.requestId;
  if (typeof correlationId !== 'string' || correlationId.length === 0) {
    throw new SseProtocolError(`${eventType} SSE event is missing a request/correlation ID`);
  }

  return { type: eventType as SseEventType, correlationId, data: record };
}

/** Reads structured SSE frames from a Fetch response, including frames split across byte chunks. */
export async function consumeSseStream(
  body: ReadableStream<Uint8Array>,
  signal: AbortSignal,
  onEvent: (event: StructuredSseEvent) => void,
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let firstText = true;
  let applicationEventCount = 0;

  try {
    while (true) {
      if (signal.aborted) throw new DOMException('Request cancelled', 'AbortError');
      const { value, done } = await reader.read();
      if (done) break;
      let text = decoder.decode(value, { stream: true });
      if (firstText) {
        text = text.replace(/^\uFEFF/, '');
        firstText = false;
      }
      buffer += text;

      let boundary = buffer.search(/\r?\n\r?\n/);
      while (boundary !== -1) {
        const block = buffer.slice(0, boundary);
        const delimiter = buffer.slice(boundary).match(/^\r?\n\r?\n/)?.[0] ?? '\n\n';
        buffer = buffer.slice(boundary + delimiter.length);
        const event = parseEventBlock(block);
        if (event) {
          applicationEventCount += 1;
          onEvent(event);
          if (event.type === 'error') {
            await reader.cancel();
            return;
          }
        }
        boundary = buffer.search(/\r?\n\r?\n/);
      }
    }

    buffer += decoder.decode();
    if (buffer.trim()) {
      const event = parseEventBlock(buffer);
      if (event) {
        applicationEventCount += 1;
        onEvent(event);
      }
    }
    if (applicationEventCount === 0) {
      throw new SseProtocolError('SSE stream ended without an application event');
    }
  } catch (error) {
    await reader.cancel(error).catch(() => undefined);
    throw error;
  } finally {
    reader.releaseLock();
  }
}

export interface StreamMockOptions {
  model: string;
  promptPreviewLength: number;
  simulateError?: 'none' | 'pre_content_fallback' | 'pre_content_nonrecoverable' | 'post_content_error';
  signal: AbortSignal;
  onEvent: (event: StructuredSseEvent) => void;
  onAttempt?: (attempt: MockProviderAttempt) => void;
}

function abortableDelay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Request cancelled', 'AbortError'));
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Request cancelled', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/** Deterministic UI-only stream simulator. It never makes a network request. */
export async function streamMockChatCompletion({
  model,
  promptPreviewLength,
  simulateError = 'none',
  signal,
  onEvent,
  onAttempt,
}: StreamMockOptions): Promise<void> {
  const correlationId = `mock_${Math.random().toString(36).slice(2, 8)}`;
  const publishAttempt = (attempt: MockProviderAttempt) => onAttempt?.(attempt);
  const firstProvider =
    simulateError === 'pre_content_fallback' || simulateError === 'pre_content_nonrecoverable'
      ? 'mock-gamma'
      : 'mock-alpha';

  publishAttempt({
    attempt: 1,
    providerId: firstProvider,
    outcome: 'in_progress',
    recoverable: null,
    contentStarted: false,
  });

  if (simulateError === 'pre_content_fallback' || simulateError === 'pre_content_nonrecoverable') {
    await abortableDelay(120, signal);
    const firstFailure: MockProviderAttempt = {
      attempt: 1,
      providerId: firstProvider,
      outcome: simulateError === 'pre_content_fallback' ? 'http_429' : 'http_400',
      recoverable: simulateError === 'pre_content_fallback',
      contentStarted: false,
    };
    publishAttempt(firstFailure);

    // The fallback is only eligible after a classified recoverable failure before content.
    if (!isFallbackEligible(firstFailure)) {
      onEvent({
        type: 'error',
        correlationId,
        data: {
          code: firstFailure.outcome === 'http_429' ? 'UPSTREAM_429' : 'UPSTREAM_400',
          message: `Mock provider returned ${firstFailure.outcome} before content; fallback is prohibited.`,
          attempt: 1,
          recoverable: firstFailure.recoverable,
          contentStarted: false,
        },
      });
      return;
    }

    publishAttempt({
      attempt: 2,
      providerId: 'mock-alpha',
      outcome: 'in_progress',
      recoverable: null,
      contentStarted: false,
    });
  }

  const didFallback = simulateError === 'pre_content_fallback';
  const attemptNumber = didFallback ? 2 : 1;
  const providerId = didFallback ? 'mock-alpha' : firstProvider;
  const tokens = ['Sentinel ', 'AI ', 'local ', 'mock ', 'gateway ', `(${model}) `, 'streaming ', 'verified.'];
  let contentStarted = false;

  for (let index = 0; index < tokens.length; index += 1) {
    await abortableDelay(95, signal);
    if (simulateError === 'post_content_error' && index === 4) {
      publishAttempt({
        attempt: 1,
        providerId,
        outcome: 'stream_error',
        recoverable: true,
        contentStarted: true,
      });
      onEvent({
        type: 'error',
        correlationId,
        data: {
          code: 'STREAM_INTERRUPTED_POST_CONTENT',
          message: 'Transient stream failure after content started; fallback is prohibited.',
          attempt: 1,
          recoverable: true,
          contentStarted: true,
        },
      });
      return;
    }
    contentStarted = true;
    publishAttempt({
      attempt: attemptNumber as 1 | 2,
      providerId,
      outcome: 'in_progress',
      recoverable: null,
      contentStarted,
    });
    onEvent({
      type: 'chunk',
      correlationId,
      data: { index, delta: tokens[index], provider: providerId, attempt: attemptNumber },
    });
  }

  await abortableDelay(60, signal);
  publishAttempt({
    attempt: attemptNumber as 1 | 2,
    providerId,
    outcome: 'success',
    recoverable: null,
    contentStarted,
  });
  onEvent({ type: 'completion', correlationId, data: { finish_reason: 'stop', model } });
  onEvent({
    type: 'usage',
    correlationId,
    data: {
      input_tokens: Math.max(12, Math.round(promptPreviewLength / 4)),
      output_tokens: tokens.length * 2,
      estimated_cost_usd: 0.0002,
      cost_note: 'Estimated cost from mock rate table',
      usage_note: 'Simulated fixture; not measured provider usage',
    },
  });
}
