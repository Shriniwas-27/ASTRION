import React from 'react';
import { AlertTriangle, Info } from 'lucide-react';

interface ResearchCardProps {
  children: React.ReactNode;
  className?: string;
}

export const ResearchCard: React.FC<ResearchCardProps> = ({ children, className = '' }) => (
  <section
    className={`stitch-card rounded border border-slate-800/80 bg-[#1c1813] p-4 shadow-none transition-colors duration-200 hover:border-slate-700/80 ${className}`}
  >
    {children}
  </section>
);

export type BadgeTone = 'cyan' | 'violet' | 'amber' | 'emerald' | 'rose' | 'slate';

const TONE_MAP: Record<BadgeTone, string> = {
  cyan: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  violet: 'border-orange-500/30 bg-orange-500/10 text-orange-300',
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  emerald: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  rose: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  slate: 'border-slate-700 bg-slate-800/70 text-slate-300',
};

export const StatusBadge: React.FC<{ label: string; tone?: BadgeTone }> = ({
  label,
  tone = 'slate',
}) => (
  <span
    className={`stitch-badge inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[10px] font-medium tracking-wide uppercase ${TONE_MAP[tone]}`}
  >
    {label}
  </span>
);

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  action?: React.ReactNode;
}> = ({ title, subtitle, badge, action }) => (
  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="font-headline-md text-lg font-semibold tracking-tight text-slate-100">{title}</h2>
        {badge}
      </div>
      {subtitle && <p className="mt-1 text-xs leading-relaxed text-slate-400">{subtitle}</p>}
    </div>
    {action && <div>{action}</div>}
  </div>
);

export const ScientificNotice: React.FC<{
  title?: string;
  children: React.ReactNode;
  variant?: 'warning' | 'info';
}> = ({ title, children, variant = 'info' }) => {
  const isWarning = variant === 'warning';
  return (
    <div
      className={`flex items-start gap-3 rounded border p-3 text-xs leading-relaxed ${
        isWarning
          ? 'border-orange-500/30 bg-orange-950/20 text-orange-100/90'
          : 'border-amber-500/25 bg-[#12100d] text-slate-300'
      }`}
    >
      {isWarning ? (
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
      )}
      <div>
        {title && (
          <p className={`mb-0.5 font-semibold ${isWarning ? 'text-orange-300' : 'text-amber-300'}`}>
            {title}
          </p>
        )}
        <div>{children}</div>
      </div>
    </div>
  );
};

export const KeyValueRow: React.FC<{
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  muted?: boolean;
}> = ({ label, value, mono = false, muted = false }) => (
  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800/60 py-2 last:border-b-0">
    <span className="text-xs text-slate-400">{label}</span>
    <span
      className={`text-right text-xs ${mono ? 'font-mono-tabular' : ''} ${
        muted ? 'text-slate-500 italic' : 'text-slate-100'
      }`}
    >
      {value}
    </span>
  </div>
);
