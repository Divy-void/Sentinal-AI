import { useRef, useState } from 'react';
import { Play, Square, Terminal } from 'lucide-react';
import { streamMockChatCompletion, type StructuredSseEvent } from '../../shared/api/sse';

export function PlaygroundPage() {
  const [model, setModel] = useState('sentinel-mock-fast-8k');
  const [prompt, setPrompt] = useState('Summarize local gateway health and fallback invariants.');
  const [simMode, setSimMode] = useState<'none' | 'pre_content_fallback' | 'post_content_error'>('none');
  const [streaming, setStreaming] = useState(false);
  const [output, setOutput] = useState('');
  const [events, setEvents] = useState<StructuredSseEvent[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStreaming(true);
    setOutput('');
    setEvents([]);

    try {
      await streamMockChatCompletion({
        model,
        promptPreviewLength: prompt.length,
        simulateError: simMode,
        signal: controller.signal,
        onEvent: (ev) => {
          setEvents((prev) => [...prev, ev]);
          if (ev.type === 'chunk' && typeof ev.data.delta === 'string') {
            setOutput((prev) => prev + ev.data.delta);
          }
        },
      });
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setEvents((prev) => [
          ...prev,
          {
            type: 'error',
            correlationId: 'client_abort',
            data: { message: 'Client disconnected — upstream context cancelled.' },
          },
        ]);
      }
    } finally {
      setStreaming(false);
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-50">
          Local SSE Playground
        </h1>
        <p className="mt-0.5 text-sm text-slate-400">
          Deterministic mock stream bench for <code className="font-mono text-cyan-300">POST /v1/chat/completions</code>. Prompts are transient in memory and never persisted.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleStart}
          className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4 space-y-4"
        >
          <div>
            <label htmlFor="pg-model" className="block text-xs font-medium text-slate-300">
              Mock Model
            </label>
            <select
              id="pg-model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono text-slate-100"
            >
              <option value="sentinel-mock-fast-8k">sentinel-mock-fast-8k (mock-alpha)</option>
              <option value="sentinel-mock-balanced-32k">sentinel-mock-balanced-32k (mock-beta)</option>
              <option value="sentinel-mock-deep-64k">sentinel-mock-deep-64k (mock-gamma)</option>
            </select>
          </div>

          <div>
            <label htmlFor="pg-sim" className="block text-xs font-medium text-slate-300">
              Stream Scenario
            </label>
            <select
              id="pg-sim"
              value={simMode}
              onChange={(e) =>
                setSimMode(e.target.value as 'none' | 'pre_content_fallback' | 'post_content_error')
              }
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            >
              <option value="none">Normal SSE stream</option>
              <option value="pre_content_fallback">Pre-content 429 → fallback recovery</option>
              <option value="post_content_error">Post-content stream failure (no fallback)</option>
            </select>
          </div>

          <div>
            <label htmlFor="pg-prompt" className="block text-xs font-medium text-slate-300">
              Transient Prompt
            </label>
            <textarea
              id="pg-prompt"
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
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
              Stream Mock Request
            </button>
            {streaming && (
              <button
                type="button"
                onClick={handleStop}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
              >
                <Square className="h-3.5 w-3.5" />
                Disconnect / Cancel
              </button>
            )}
          </div>
        </form>

        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Terminal className="h-4 w-4 text-cyan-400" />
            Streamed Output &amp; Structured SSE Events
          </div>

          <div className="min-h-24 rounded-lg border border-slate-800 bg-slate-950 p-3 text-sm text-slate-100">
            {output || <span className="text-slate-500">Stream output will appear here...</span>}
          </div>

          <div className="max-h-56 overflow-y-auto space-y-1.5">
            {events.map((ev, idx) => (
              <div
                key={`${ev.correlationId}-${idx}`}
                className="rounded border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 font-mono text-[11px]"
              >
                <span
                  className={`mr-2 font-semibold ${
                    ev.type === 'error'
                      ? 'text-rose-300'
                      : ev.type === 'usage'
                        ? 'text-amber-300'
                        : ev.type === 'completion'
                          ? 'text-emerald-300'
                          : 'text-cyan-300'
                  }`}
                >
                  [{ev.type}]
                </span>
                <span className="text-slate-300">{JSON.stringify(ev.data)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
