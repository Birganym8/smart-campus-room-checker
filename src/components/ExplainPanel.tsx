import { useState } from 'react';
import { Sparkles, Loader2, Info } from 'lucide-react';
import type { AvailabilityResult } from '../types';
import type { ExplainResult, MockMode } from '../lib/explain/types';
import { explainAvailability } from '../lib/explain/explainAvailability';
import { createMockAdapter } from '../lib/explain/mockAdapter';

interface ExplainPanelProps {
  result: AvailabilityResult;
  roomLabel: string;
  start: string;
  end: string;
  // A token that changes whenever inputs/result change, used to clear state.
  resetToken: string;
}

const MODE_OPTIONS: { value: MockMode; label: string }[] = [
  { value: 'ok', label: 'Normal' },
  { value: 'timeout', label: 'Timeout' },
  { value: 'error', label: 'Error' },
  { value: 'no-key', label: 'No key' },
  { value: 'contradict', label: 'Contradicting answer' },
  { value: 'too-long', label: 'Too long' },
];

export function ExplainPanel({ result, roomLabel, start, end, resetToken }: ExplainPanelProps) {
  const [mode, setMode] = useState<MockMode>('ok');
  const [state, setState] = useState<{ loading: boolean; data: ExplainResult | null }>({
    loading: false,
    data: null,
  });
  const [activeToken, setActiveToken] = useState<string>('');

  // Clear whenever inputs/result change.
  if (activeToken !== resetToken) {
    setActiveToken(resetToken);
    if (state.loading || state.data) {
      setState({ loading: false, data: null });
    }
  }

  const handleExplain = async () => {
    if (state.loading) return;
    setState({ loading: true, data: null });
    const input = {
      roomLabel,
      start,
      end,
      isAvailable: result.available,
      reasonCodes: result.reasonCodes,
    };
    const res = await explainAvailability(input, createMockAdapter(mode), { timeoutMs: 3000 });
    // Ignore the result if inputs changed while we were waiting.
    if (activeToken !== resetToken) return;
    setState({ loading: false, data: res });
  };

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <button
          type="button"
          onClick={handleExplain}
          disabled={state.loading}
          className={[
            'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
            state.loading
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
              : 'bg-slate-800 text-white hover:bg-slate-700',
          ].join(' ')}
        >
          {state.loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          Explain availability
        </button>

        <label className="flex items-center gap-1.5 text-xs text-slate-500">
          Demo: AI mode
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as MockMode)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {MODE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {state.data && (
        <div
          className={[
            'mt-3 rounded-lg border p-3 text-sm',
            state.data.source === 'ai'
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : 'border-slate-200 bg-white text-slate-700',
          ].join(' ')}
        >
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-slate-400" />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
                {state.data.source === 'ai'
                  ? 'AI-generated explanation (mock) — not a booking confirmation'
                  : 'Standard explanation (AI unavailable)'}
              </p>
              <p className="leading-relaxed">{state.data.text}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
