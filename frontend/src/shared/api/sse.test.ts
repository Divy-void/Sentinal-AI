import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiClient } from './client';
import { consumeSseStream, isFallbackEligible, SseProtocolError, streamMockChatCompletion, type MockProviderAttempt, type StructuredSseEvent } from './sse';

function streamFrom(text: string, chunkSize = text.length) {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (let offset = 0; offset < bytes.length; offset += chunkSize) {
        controller.enqueue(bytes.slice(offset, offset + chunkSize));
      }
      controller.close();
    },
  });
}

const localConfig = (getToken: () => string | null = () => 'test-token', onUnauthorized = vi.fn()) => ({
  mode: 'local_backend' as const,
  baseUrl: 'http://127.0.0.1:8080',
  getToken,
  onUnauthorized,
});

afterEach(() => vi.unstubAllGlobals());

describe('structured SSE parsing', () => {
  it('parses all provisional event types across arbitrary byte boundaries', async () => {
    const events: StructuredSseEvent[] = [];
    const input = [
      'event: chunk\ndata: {"request_id":"req-1","delta":"Hi"}\n\n',
      'event: completion\ndata: {"correlation_id":"req-1","finish_reason":"stop"}\n\n',
      'event: usage\ndata: {"correlationId":"req-1","input_tokens":3}\n\n',
    ].join('');

    await consumeSseStream(streamFrom(input, 3), new AbortController().signal, (event) => events.push(event));

    expect(events.map((event) => event.type)).toEqual(['chunk', 'completion', 'usage']);
    expect(events[0]?.correlationId).toBe('req-1');
  });

  it('rejects malformed JSON and missing request identifiers', async () => {
    await expect(consumeSseStream(
      streamFrom('event: chunk\ndata: {bad}\n\n'),
      new AbortController().signal,
      () => undefined,
    )).rejects.toBeInstanceOf(SseProtocolError);
    await expect(consumeSseStream(
      streamFrom('event: chunk\ndata: {"delta":"x"}\n\n'),
      new AbortController().signal,
      () => undefined,
    )).rejects.toThrow('missing a request/correlation ID');
  });

  it('surfaces a structured error event and stops reading later application events', async () => {
    const events: StructuredSseEvent[] = [];
    await consumeSseStream(streamFrom([
      'event: error\ndata: {"request_id":"req-1","code":"UPSTREAM","message":"failed"}\n\n',
      'event: usage\ndata: {"request_id":"req-1","input_tokens":3}\n\n',
    ].join('')), new AbortController().signal, (event) => events.push(event));

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'error', data: { message: 'failed' } });
  });

  it('rejects a stream that ends without an application event', async () => {
    await expect(consumeSseStream(streamFrom(''), new AbortController().signal, () => undefined))
      .rejects.toThrow('without an application event');
  });
});

describe('gateway streaming API', () => {
  it('sends the in-memory bearer token and provisional Chat Completions request', async () => {
    const events: StructuredSseEvent[] = [];
    const fetchMock = vi.fn(async () => new Response(
      streamFrom('event: completion\ndata: {"request_id":"req-1","finish_reason":"stop"}\n\n'),
      { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
    ));
    vi.stubGlobal('fetch', fetchMock);

    await createApiClient(localConfig()).streamChatCompletion({
      model: 'sentinel-mock-fast-8k',
      prompt: 'hello',
      signal: new AbortController().signal,
      onEvent: (event) => events.push(event),
    });

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.headers).toMatchObject({ Authorization: 'Bearer test-token', Accept: 'text/event-stream' });
    expect(JSON.parse(String(init.body))).toEqual({
      model: 'sentinel-mock-fast-8k',
      messages: [{ role: 'user', content: 'hello' }],
      stream: true,
    });
    expect(events[0]?.type).toBe('completion');
  });

  it('does not send a gateway request without a bearer token', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(createApiClient(localConfig(() => null)).streamChatCompletion({
      model: 'model', prompt: 'hello', signal: new AbortController().signal, onEvent: () => undefined,
    })).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('handles non-success HTTP responses and clears unauthorized tokens', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
    await expect(createApiClient(localConfig()).streamChatCompletion({
      model: 'model', prompt: 'hello', signal: new AbortController().signal, onEvent: () => undefined,
    })).rejects.toMatchObject({ status: 503 });

    const onUnauthorized = vi.fn();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 401 })));
    await expect(createApiClient(localConfig(() => 'bad-token', onUnauthorized)).streamChatCompletion({
      model: 'model', prompt: 'hello', signal: new AbortController().signal, onEvent: () => undefined,
    })).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it.each(['application/json', 'text/html', 'text/plain'])(
    'rejects a successful response with unexpected content type %s',
    async (contentType) => {
      vi.stubGlobal('fetch', vi.fn(async () => new Response('{"ok":true}', {
        status: 200,
        headers: { 'Content-Type': contentType },
      })));
      await expect(createApiClient(localConfig()).streamChatCompletion({
        model: 'model', prompt: 'hello', signal: new AbortController().signal, onEvent: () => undefined,
      })).rejects.toMatchObject({ message: 'Expected a text/event-stream gateway response.' });
    },
  );

  it('rejects an empty successful SSE response', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(streamFrom(''), {
      status: 200,
      headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
    })));
    await expect(createApiClient(localConfig()).streamChatCompletion({
      model: 'model', prompt: 'hello', signal: new AbortController().signal, onEvent: () => undefined,
    })).rejects.toBeInstanceOf(SseProtocolError);
  });

  it('propagates request cancellation to fetch', async () => {
    let receivedSignal: AbortSignal | null | undefined;
    vi.stubGlobal('fetch', vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
      receivedSignal = init?.signal;
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), { once: true });
      });
    }));
    const controller = new AbortController();
    const pending = createApiClient(localConfig()).streamChatCompletion({
      model: 'model', prompt: 'hello', signal: controller.signal, onEvent: () => undefined,
    });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(receivedSignal).toBe(controller.signal);
  });

  it('reports network failures without exposing transport details', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('private transport detail'); }));
    await expect(createApiClient(localConfig()).streamChatCompletion({
      model: 'model', prompt: 'hello', signal: new AbortController().signal, onEvent: () => undefined,
    })).rejects.toMatchObject({ status: 0, message: 'Unable to connect to the local gateway.' });
  });
});

describe('mock fallback rules', () => {
  it('uses exactly one eligible fallback after a recoverable pre-content failure', async () => {
    const attempts: MockProviderAttempt[] = [];
    const events: StructuredSseEvent[] = [];
    await streamMockChatCompletion({
      model: 'mock-model',
      promptPreviewLength: 10,
      simulateError: 'pre_content_fallback',
      signal: new AbortController().signal,
      onAttempt: (attempt) => {
        const index = attempts.findIndex((item) => item.attempt === attempt.attempt);
        if (index === -1) attempts.push(attempt);
        else attempts[index] = attempt;
      },
      onEvent: (event) => events.push(event),
    });

    expect(attempts).toHaveLength(2);
    expect(attempts[0]).toMatchObject({ providerId: 'mock-gamma', outcome: 'http_429', recoverable: true, contentStarted: false });
    expect(attempts[1]).toMatchObject({ providerId: 'mock-alpha', outcome: 'success', contentStarted: true });
    expect(events.at(-2)?.type).toBe('completion');
  });

  it('does not fall back after content has started, even for a recoverable stream error', async () => {
    const attempts: MockProviderAttempt[] = [];
    const events: StructuredSseEvent[] = [];
    await streamMockChatCompletion({
      model: 'mock-model',
      promptPreviewLength: 10,
      simulateError: 'post_content_error',
      signal: new AbortController().signal,
      onAttempt: (attempt) => {
        const index = attempts.findIndex((item) => item.attempt === attempt.attempt);
        if (index === -1) attempts.push(attempt);
        else attempts[index] = attempt;
      },
      onEvent: (event) => events.push(event),
    });

    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({ outcome: 'stream_error', recoverable: true, contentStarted: true });
    expect(events.filter((event) => event.type === 'chunk')).toHaveLength(4);
    expect(events.at(-1)?.type).toBe('error');
  });

  it('prohibits fallback after a nonrecoverable pre-content failure', async () => {
    const attempts: MockProviderAttempt[] = [];
    const events: StructuredSseEvent[] = [];
    await streamMockChatCompletion({
      model: 'mock-model',
      promptPreviewLength: 10,
      simulateError: 'pre_content_nonrecoverable',
      signal: new AbortController().signal,
      onAttempt: (attempt) => {
        if (attempt.outcome !== 'in_progress') attempts.push(attempt);
      },
      onEvent: (event) => events.push(event),
    });

    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({ attempt: 1, outcome: 'http_400', recoverable: false, contentStarted: false });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'error', data: { recoverable: false, contentStarted: false } });
  });

  it('never permits a third attempt and requires recovery before content starts', () => {
    expect(isFallbackEligible({ attempt: 1, recoverable: true, contentStarted: false })).toBe(true);
    expect(isFallbackEligible({ attempt: 1, recoverable: false, contentStarted: false })).toBe(false);
    expect(isFallbackEligible({ attempt: 1, recoverable: true, contentStarted: true })).toBe(false);
    expect(isFallbackEligible({ attempt: 2, recoverable: true, contentStarted: false })).toBe(false);
  });
});
