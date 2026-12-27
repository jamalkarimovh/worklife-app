import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, HelpCircle, Info, Lightbulb, ShieldOff } from 'lucide-react';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';

export interface AdminHelpModalContent {
  title: string;
  badge?: string;
  whatItDoes: string;
  usageExample: string;
  whenEnabled?: string;
  whenDisabled?: string;
  extraNotes?: string[];
  accentHex?: string;
}

interface AdminInfoHelpButtonProps {
  content: AdminHelpModalContent;
  testId?: string;
  size?: 'xs' | 'sm';
  label?: string;
  className?: string;
}

export function AdminInfoHelpButton({
  content,
  testId,
  size = 'sm',
  label,
  className = '',
}: AdminInfoHelpButtonProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const accent = content.accentHex || '#38BDF8';
  const dimClass = size === 'xs' ? 'w-[18px] h-[18px]' : 'w-5 h-5';
  const iconClass = size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  const modalNode = open ? (
    <div
      data-testid={testId ? `${testId}-modal` : 'admin-info-help-modal'}
      role="dialog"
      aria-modal="true"
      aria-label={content.title}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) setOpen(false);
      }}
      className="fixed inset-0 z-[80] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#0B1220] border-2 text-slate-100 shadow-2xl overflow-hidden"
        style={{ borderColor: accent }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-[#0E1729]">
          <div className="min-w-0 space-y-0.5">
            {content.badge && (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider border"
                style={{ borderColor: accent, color: accent }}
              >
                <Info className="w-3 h-3" />
                {content.badge}
              </span>
            )}
            <h3 className="font-display text-sm font-black text-white leading-snug">
              {content.title}
            </h3>
          </div>
          <SectionCloseButton
            testId={testId ? `${testId}-close-btn` : 'admin-info-help-close-btn'}
            variant="dark"
            label="İzahı bağla"
            onClick={() => setOpen(false)}
          />
        </div>

        <div className="p-4 space-y-2.5 text-xs max-h-[75vh] overflow-y-auto">
          <div className="p-3 rounded-xl bg-[#111B2E] border border-sky-500/35 space-y-1">
            <p className="text-[10.5px] font-black uppercase tracking-wide text-sky-300 inline-flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" />
              Nə iş görür?
            </p>
            <p className="text-slate-200 leading-relaxed">{content.whatItDoes}</p>
          </div>

          <div className="p-3 rounded-xl bg-[#1A160B] border border-amber-500/40 space-y-1">
            <p className="text-[10.5px] font-black uppercase tracking-wide text-amber-300 inline-flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5" />
              İstifadə nümunəsi
            </p>
            <p className="text-amber-100/95 leading-relaxed">{content.usageExample}</p>
          </div>

          {content.whenEnabled && (
            <div className="p-2.5 rounded-xl bg-[#0E2A2F] border border-emerald-500/45 space-y-1">
              <p className="text-[10.5px] font-black uppercase tracking-wide text-emerald-300 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Aktiv edildikdə
              </p>
              <p className="text-emerald-100/95 leading-relaxed">{content.whenEnabled}</p>
            </div>
          )}

          {content.whenDisabled && (
            <div className="p-2.5 rounded-xl bg-[#2A121B] border border-rose-500/45 space-y-1">
              <p className="text-[10.5px] font-black uppercase tracking-wide text-rose-300 inline-flex items-center gap-1.5">
                <ShieldOff className="w-3.5 h-3.5" />
                Bağlandıqda
              </p>
              <p className="text-rose-100/95 leading-relaxed">{content.whenDisabled}</p>
            </div>
          )}

          {content.extraNotes && content.extraNotes.length > 0 && (
            <div className="p-2.5 rounded-xl bg-[#0E1729] border border-slate-700/80 space-y-1">
              <p className="text-[10px] font-black uppercase tracking-wide text-slate-300">
                Əsas vəzifə öhdəlikləri
              </p>
              <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4">
                {content.extraNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        type="button"
        data-testid={testId || 'admin-info-help-btn'}
        aria-label={label || `${content.title} haqqında məlumat`}
        title={label || `${content.title} — nə iş görür?`}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setOpen(true);
        }}
        className={`!min-w-0 !min-h-0 ${dimClass} rounded-full border border-sky-400/60 bg-slate-900/90 hover:bg-sky-500/25 text-sky-300 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${className}`}
      >
        <HelpCircle className={iconClass} />
      </button>
      {modalNode && typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode}
    </>
  );
}
