import { CheckCircle2, XCircle, Clock, AlertCircle, AlertTriangle } from 'lucide-react';
import type { CheckResult } from '../lib/contract/types';

interface ResultPanelProps {
  result: CheckResult | null;
  roomName: string | null;
}

export function ResultPanel({ result, roomName }: ResultPanelProps) {
  if (!result) {
    return (
      <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-8 text-center">
        <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
        <p className="text-slate-400 text-sm">
          Select a room, enter a start time and duration, then check availability.
        </p>
      </div>
    );
  }

  const isError = result.status === 'VALIDATION_ERROR';
  const isAvailable = result.status === 'AVAILABLE';

  const boxClass = isError
    ? 'bg-amber-50 border-amber-300'
    : isAvailable
      ? 'bg-emerald-50 border-emerald-200'
      : 'bg-rose-50 border-rose-200';

  const iconClass = isError
    ? 'text-amber-600'
    : isAvailable
      ? 'text-emerald-600'
      : 'text-rose-600';

  const titleClass = isError
    ? 'text-amber-800'
    : isAvailable
      ? 'text-emerald-700'
      : 'text-rose-700';

  const title = isError ? 'Validation error' : isAvailable ? 'Available' : 'Unavailable';

  return (
    <div className={`animate-fade-in rounded-xl p-6 border-2 ${boxClass}`}>
      <div className="flex items-start gap-3">
        {isError ? (
          <AlertTriangle className={`w-7 h-7 ${iconClass} flex-shrink-0 mt-0.5`} />
        ) : isAvailable ? (
          <CheckCircle2 className={`w-7 h-7 ${iconClass} flex-shrink-0 mt-0.5`} />
        ) : (
          <XCircle className={`w-7 h-7 ${iconClass} flex-shrink-0 mt-0.5`} />
        )}
        <div className="min-w-0">
          <h3 className={`text-lg font-bold ${titleClass}`}>{title}</h3>
          {roomName && <p className="text-sm text-slate-600 mt-0.5">{roomName}</p>}
          <p className={`mt-1 text-sm font-medium ${titleClass}`}>
            {result.message}
          </p>
          <p className="mt-1 text-xs font-mono text-slate-400 uppercase tracking-wide">
            {result.reasonCode}
          </p>
          {isError && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-700">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              Fix the input above and try again.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
