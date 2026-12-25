import { useEffect, useRef, useState } from 'react';
import { Play, Square, Terminal } from 'lucide-react';
import { useApiClient } from '../../shared/api/useApiClient';
import {
  streamMockChatCompletion,
  type MockProviderAttempt,
  type StructuredSseEvent,
} from '../../shared/api/sse';

export function PlaygroundPage() {
  const api = useApiClient();
  const [model, setModel] = useState('sentinel-mock-fast-8k');
  const [prompt, setPrompt] = useState('Summarize local gateway health and fallback invariants.');
  const [simMode, setSimMode] = useState<'none' | 'pre_content_fallback' | 'pre_content_nonrecoverable' | 'post_content_error'>('none');
  const [streaming, setStreaming] = useState(false);
  const [output, setOutput] = useState('');
  const [events, setEvents] = useState<StructuredSseEvent[]>([]);
  const [attempts, setAttempts] = useState<MockProviderAttempt[]>([]);
  const [streamError, setStreamError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const handleStart = async (event: React.FormEvent) => {
    event.preventDefault();
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);
    setOutput('');
    setEvents([]);
    setAttempts([]);
    setStreamError(null);

    const onEvent = (streamEvent: StructuredSseEvent) => {
      setEvents((previous) => [...previous, streamEvent]);
      if (streamEvent.type === 'error') {
        const message = streamEvent.data.message;
        setStreamError(typeof message === 'string' ? message : 'The gateway reported a stream error.');
      }
      if (streamEvent.type === 'chunk' && typeof streamEvent.data.delta === 'string') {
        setOutput((previous) => previous + streamEvent.data.delta);
      }
    };

    try {
      if (api.mode === 'mock') {
        await streamMockChatCompletion({
          model,
          promptPreviewLength: prompt.length,
          simulateError: simMode,
          signal: controller.signal,
          onEvent,
          onAttempt: (attempt) =>
            setAttempts((previous) => {
              const withoutAttempt = previous.filter((item) => item.attempt !== attempt.attempt);
              return [...withoutAttempt, attempt].sort((a, b) => a.attempt - b.attempt);
            }),
        });
      } else {
        await api.streamChatCompletion({ model, prompt, signal: controller.signal, onEvent });
      }
    } catch (error) {
      if ((error as Error).name === 'AbortError') {
        setEvents((previous) => [
          ...previous,
          {
            type: 'error',
            correlationId: 'client_abort',
            data: { message: 'Client cancelled the stream; the request signal was aborted.' },
          },
        ]);
      } else {
        setStreamError((error as Error).message || 'Gateway stream failed.');
      }
    } finally {
      if (abortRef.current === controller) setStreaming(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-50">
          {api.mode === 'mock' ? 'Mock SSE Playground' : 'Local Gateway Playground'}
        </h1>
        <p className="mt-0.5 text-sm text-slate-400">
          {api.mode === 'mock'
            ? 'Deterministic UI-only stream simulation. No gateway request is made.'
            : 'Streams through the local gateway using the provisional Chat Completions contract. Provider routing and fallback remain gateway responsibilities.'}{' '}
          Prompts remain in this tab’s memory and are not persisted by this frontend.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleStart} className="space-y-4 rounded-xl border border-slate-800/80 bg-slate-900/50 p-4">
          <div>
            <label htmlFor="pg-model" className="block text-xs font-medium text-slate-300">
              {api.mode === 'mock' ? 'Mock Model' : 'Model'}
            </label>
            <select
              id="pg-model"
              value={model}
              onChange={(event) => setModel(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-slate-100"
            >
              <option value="sentinel-mock-fast-8k">sentinel-mock-fast-8k (mock-alpha)</option>
              <option value="sentinel-mock-balanced-32k">sentinel-mock-balanced-32k (mock-beta)</option>
              <option value="sentinel-mock-deep-64k">sentinel-mock-deep-64k (mock-gamma)</option>
            </select>
          </div>

          <div>
            <label htmlFor="pg-sim" className="block text-xs font-medium text-slate-300">
              Mock Stream Scenario
            </label>
            <select
              id="pg-sim"
              value={simMode}
              disabled={api.mode !== 'mock'}
              onChange={(event) => setSimMode(event.target.value as typeof simMode)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 disabled:opacity-50"
            >
              <option value="none">Normal SSE stream</option>
              <option value="pre_content_fallback">Pre-content 429 → eligible fallback</option>
              <option value="pre_content_nonrecoverable">Pre-content 400 → no fallback</option>
              <option value="post_content_error">Post-content stream failure (no fallback)</option>
            </select>
            {api.mode !== 'mock' && <p className="mt-1 text-xs text-slate-500">Scenario simulation is available in mock mode only.</p>}
          </div>

          <div>
            <label htmlFor="pg-prompt" className="block text-xs font-medium text-slate-300">Prompt</label>
            <textarea
              id="pg-prompt"
              rows={4}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={streaming}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {api.mode === 'mock' ? 'Stream Mock Request' : 'Send Gateway Request'}
            </button>
            {streaming && (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
              >
                <Square className="h-3.5 w-3.5" />
                Disconnect / Cancel
              </button>
            )}
          </div>
        </form>

        <div className="space-y-4 rounded-xl border border-slate-800/80 bg-slate-900/50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Terminal className="h-4 w-4 text-cyan-400" />
            Streamed Output &amp; Structured SSE Events
          </div>
          <div className="min-h-24 rounded-lg border border-slate-800 bg-slate-950 p-3 text-sm text-slate-100">
            {output || <span className="text-slate-500">Stream output will appear here...</span>}
          </div>
          {streamError && <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-3 text-sm text-rose-200">{streamError}</p>}
          <div className="max-h-56 space-y-1.5 overflow-y-auto">
            {events.map((streamEvent, index) => (
              <div key={`${streamEvent.correlationId}-${index}`} className="rounded border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 font-mono text-[11px]">
                <span className={`mr-2 font-semibold ${streamEvent.type === 'error' ? 'text-rose-300' : streamEvent.type === 'usage' ? 'text-amber-300' : streamEvent.type === 'completion' ? 'text-emerald-300' : 'text-cyan-300'}`}>
                  [{streamEvent.type}]
                </span>
                <span className="text-slate-300">{JSON.stringify(streamEvent.data)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <section aria-labelledby="attempts-heading" className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4">
        <h2 id="attempts-heading" className="text-sm font-semibold text-slate-100">Provider Attempts</h2>
        {api.mode === 'local_backend' ? (
          <p className="mt-2 text-xs text-slate-400">Attempt details are managed by the gateway and appear in telemetry.</p>
        ) : attempts.length === 0 ? (
          <p className="mt-2 text-xs text-slate-400">No simulated attempts yet.</p>
        ) : (
          <ol className="mt-2 space-y-2">
            {attempts.map((attempt) => (
              <li key={attempt.attempt} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs">
                Attempt {attempt.attempt}: <span className="font-mono">{attempt.providerId}</span> · {attempt.outcome} · recoverable: {attempt.recoverable === null ? (attempt.outcome === 'in_progress' ? 'pending' : 'n/a') : String(attempt.recoverable)} · content started: {String(attempt.contentStarted)}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
