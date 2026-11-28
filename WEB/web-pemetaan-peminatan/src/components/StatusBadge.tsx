import { CheckCircle2, Clock, XCircle, HelpCircle } from 'lucide-react';

interface StatusBadgeProps {
  status?: string | null;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const text = status?.trim() || 'Data Belum Lengkap';
  const upper = text.toUpperCase();

  let colorClasses = 'bg-slate-100 text-slate-700 border-slate-200';
  let Icon = HelpCircle;

  if (upper.includes('DITERIMA')) {
    colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    Icon = CheckCircle2;
  } else if (upper.includes('DITOLAK') || upper.includes('TIDAK')) {
    colorClasses = 'bg-rose-50 text-rose-700 border-rose-200';
    Icon = XCircle;
  } else if (upper.includes('MENUNGGU')) {
    colorClasses = 'bg-amber-50 text-amber-800 border-amber-200';
    Icon = Clock;
  }

  const sizeClasses =
    size === 'sm'
      ? 'px-2.5 py-1 text-xs gap-1.5'
      : 'px-3.5 py-1.5 text-sm gap-2';

  return (
    <span
      className={`inline-flex items-center rounded-full border font-semibold ${colorClasses} ${sizeClasses}`}
    >
      <Icon className={size === 'sm' ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} />
      <span>{text}</span>
    </span>
  );
}
