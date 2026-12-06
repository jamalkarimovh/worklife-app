import { useState, type FormEvent } from 'react';
import { KeyRound } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';

interface WorkerHandoverPinFormProps {
  jobId: string;
  demoPinHint: string;
  onCompleteWithPin: (jobId: string, pin: string) => boolean;
}

export function WorkerHandoverPinForm({
  jobId,
  demoPinHint,
  onCompleteWithPin,
}: WorkerHandoverPinFormProps) {
  const { t } = useI18n();
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const ok = onCompleteWithPin(jobId, pinInput);
    setPinError(!ok);
    if (ok) setPinInput('');
  };

  const placeholder = import.meta.env.DEV ? `PIN (Demo: ${demoPinHint})` : '4 rəqəmli Təhvil PIN';

  return (
    <form
      onSubmit={handleSubmit}
      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
    >
      <label
        htmlFor={`handover-pin-${jobId}`}
        className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5"
      >
        <KeyRound className="w-3.5 h-3.5 text-teal-600" />
        <span>{t('map.completeWithPin')}</span>
      </label>
      <div className="flex gap-2">
        <input
          id={`handover-pin-${jobId}`}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={4}
          value={pinInput}
          onChange={(e) => {
            setPinError(false);
            setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
          }}
          placeholder={placeholder}
          className={`flex-1 min-h-10 px-3 rounded-xl bg-white dark:bg-[#1E293B] border font-mono text-xs font-bold tracking-widest text-slate-900 dark:text-white outline-none ${
            pinError
              ? 'border-rose-500'
              : 'border-slate-200 dark:border-slate-700 focus:border-teal-500'
          }`}
        />
        <button
          type="submit"
          className="min-h-10 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
        >
          {t('common.confirm')}
        </button>
      </div>
      {pinError && (
        <p role="alert" className="text-[10.5px] font-semibold text-rose-600 dark:text-rose-400">
          PIN kodu yanlışdır. İşəgötürəndən 4 rəqəmli təhvil PIN-ini dəqiqləşdirin.
        </p>
      )}
    </form>
  );
}
