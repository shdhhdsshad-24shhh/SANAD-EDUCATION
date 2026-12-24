import { Loader2, AlertTriangle, FolderOpen } from 'lucide-react';

export function Spinner({ label = 'جارٍ التحميل...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-navy-500">
      <Loader2 className="h-8 w-8 animate-spin text-sky-500" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <div className="rounded-full bg-red-50 p-3">
        <AlertTriangle className="h-7 w-7 text-red-500" />
      </div>
      <p className="max-w-sm text-sm text-navy-600">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-outline mt-2 text-sm">
          إعادة المحاولة
        </button>
      )}
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-navy-200 bg-white/60 py-14 text-center">
      <div className="rounded-full bg-navy-50 p-3">
        <FolderOpen className="h-7 w-7 text-navy-400" />
      </div>
      <p className="max-w-sm text-sm text-navy-500">{message}</p>
    </div>
  );
}
