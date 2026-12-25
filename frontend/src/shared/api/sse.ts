export type SseEventType = 'chunk' | 'completion' | 'usage' | 'error';

export interface StructuredSseEvent {
  type: SseEventType;
  correlationId: string;
  data: Record<string, unknown>;
}

export interface StreamMockOptions {
  model: string;
  promptPreviewLength: number;
  simulateError?: 'none' | 'pre_content_fallback' | 'post_content_error';
  signal: AbortSignal;
  onEvent: (ev: StructuredSseEvent) => void;
}

export async function streamMockChatCompletion({
  model,
  promptPreviewLength,
  simulateError = 'none',
  signal,
  onEvent,
}: StreamMockOptions): Promise<void> {
  const correlationId = `corr_${Math.random().toString(36).slice(2, 8)}`;
  const wait = (ms: number) =>
    new Promise<void>((resolve, reject) => {
      const t = setTimeout(resolve, ms);
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(t);
          reject(new DOMException('Client disconnected', 'AbortError'));
        },
        { once: true },
      );
    });

  if (simulateError === 'pre_content_fallback') {
    await wait(120);
    onEvent({
      type: 'error',
      correlationId,
      data: {
        code: 'UPSTREAM_429_RECOVERED',
        message: 'Attempt 1 (mock-gamma) returned 429 before content; fell back to mock-alpha.',
        attempt: 1,
        recoverable: true,
      },
    });
  }

  const tokens = [
    'Sentinel ',
    'AI ',
    'local ',
    'mock ',
    'gateway ',
    `(${model}) `,
    'streaming ',
    'verified.',
  ];

  for (let i = 0; i < tokens.length; i++) {
    await wait(95);
    if (simulateError === 'post_content_error' && i === 3) {
      onEvent({
        type: 'error',
        correlationId,
        data: {
          code: 'STREAM_INTERRUPTED_POST_CONTENT',
          message:
            'Transient stream failure after content started. Per policy, fallback is prohibited.',
          contentStarted: true,
          recoverable: false,
        },
      });
      return;
    }
    onEvent({
      type: 'chunk',
      correlationId,
      data: { index: i, delta: tokens[i], provider: 'mock-alpha' },
    });
  }

  await wait(60);
  onEvent({
    type: 'completion',
    correlationId,
    data: { finish_reason: 'stop', model },
  });

  onEvent({
    type: 'usage',
    correlationId,
    data: {
      input_tokens: Math.max(12, Math.round(promptPreviewLength / 4)),
      output_tokens: tokens.length * 2,
      estimated_cost_usd: 0.0002,
      cost_note: 'Estimated cost from mock rate table',
    },
  });
}
