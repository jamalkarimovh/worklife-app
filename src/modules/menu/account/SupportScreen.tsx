import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Headphones, MessageCircle, MessageSquarePlus, PhoneCall, Send } from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import {
  addUserSuggestion,
  appendSupportMessage,
  loadSupportMessages,
  loadUserSuggestions,
  type SupportChatMessage,
  type UserSuggestion,
} from '../../../services/worklifeStore.ts';

interface SupportScreenProps {
  onBack: () => void;
  onShowToast: (msg: string) => void;
}

export function SupportScreen({ onBack, onShowToast }: SupportScreenProps) {
  const { locale, t } = useI18n();
  const localeBcp = locale === 'ru' ? 'ru-RU' : locale === 'en' ? 'en-US' : 'az-AZ';

  const [supportTab, setSupportTab] = useState<'support' | 'suggestions'>('support');
  const [supportDraft, setSupportDraft] = useState('');
  const [supportMessages, setSupportMessages] = useState<SupportChatMessage[]>(() =>
    loadSupportMessages()
  );
  const [suggestionTarget, setSuggestionTarget] = useState<UserSuggestion['target']>('system');
  const [suggestionText, setSuggestionText] = useState('');
  const [submittedSuggestions, setSubmittedSuggestions] = useState<UserSuggestion[]>(() =>
    loadUserSuggestions()
  );
  const replyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) window.clearTimeout(replyTimerRef.current);
    };
  }, []);

  const handleSendSupportMessage = (e: FormEvent) => {
    e.preventDefault();
    const clean = supportDraft.trim();
    if (!clean) return;
    setSupportMessages(appendSupportMessage('user', clean, localeBcp));
    setSupportDraft('');
    if (replyTimerRef.current) window.clearTimeout(replyTimerRef.current);
    replyTimerRef.current = window.setTimeout(() => {
      setSupportMessages(
        appendSupportMessage(
          'agent',
          'Müraciətiniz qəbul edildi. Canlı dəstək operatoru sizinlə 2 dəqiqə ərzində əlaqə saxlayacaq.',
          localeBcp
        )
      );
    }, 500);
  };

  const handleSubmitSuggestion = (e: FormEvent) => {
    e.preventDefault();
    const clean = suggestionText.trim();
    if (!clean) {
      onShowToast('Zəhmət olmasa təklif və ya iradınızı yazın.');
      return;
    }
    setSubmittedSuggestions(addUserSuggestion(suggestionTarget, clean, localeBcp));
    setSuggestionText('');
    onShowToast('Təklifiniz uğurla göndərildi');
  };

  return (
    <div className="p-4 space-y-3">
      <button
        type="button"
        onClick={onBack}
        className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
      >
        {t('acc.backToHub')}
      </button>

      <div className="grid grid-cols-2 gap-1.5" role="tablist" aria-label={t('acc.support')}>
        <button
          type="button"
          role="tab"
          aria-selected={supportTab === 'support'}
          onClick={() => setSupportTab('support')}
          className={`min-h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border cursor-pointer ${
            supportTab === 'support'
              ? 'bg-teal-600 text-white border-teal-600'
              : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
          }`}
        >
          <Headphones className="w-3.5 h-3.5" />
          <span>{t('acc.supportTab')}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={supportTab === 'suggestions'}
          onClick={() => setSupportTab('suggestions')}
          className={`min-h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border cursor-pointer ${
            supportTab === 'suggestions'
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-white dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
          }`}
        >
          <MessageSquarePlus className="w-3.5 h-3.5" />
          <span>{t('acc.suggestionsTab')}</span>
        </button>
      </div>

      {supportTab === 'support' ? (
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                Canlı Operator Xətti
              </p>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                • Operator onlayndır (7/24)
              </p>
            </div>
            <div className="flex gap-1.5">
              <a
                href="tel:+994505551234"
                aria-label={t('common.call')}
                className="min-w-9 min-h-9 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 flex items-center justify-center"
              >
                <PhoneCall className="w-4 h-4" />
              </a>
              <a
                href="https://wa.me/994505551234"
                target="_blank"
                rel="noreferrer"
                aria-label={t('common.whatsapp')}
                className="min-w-9 min-h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 flex items-center justify-center"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto space-y-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {supportMessages.map((msg) => (
              <div
                key={msg.id}
                className={`p-2 rounded-xl text-xs max-w-[88%] ${
                  msg.from === 'user'
                    ? 'ml-auto bg-teal-600 text-white'
                    : 'bg-white dark:bg-[#1E293B] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                }`}
              >
                <p>{msg.text}</p>
                <p
                  className={`text-[9.5px] mt-0.5 ${
                    msg.from === 'user' ? 'text-teal-100' : 'text-slate-400'
                  }`}
                >
                  {msg.time}
                </p>
              </div>
            ))}
          </div>

          <form onSubmit={handleSendSupportMessage} className="flex gap-2">
            <input
              type="text"
              maxLength={300}
              value={supportDraft}
              onChange={(e) => setSupportDraft(e.target.value)}
              placeholder={t('acc.supportPlaceholder')}
              className="flex-1 min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
            />
            <button
              type="submit"
              aria-label={t('common.send')}
              className="min-h-10 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <form
          onSubmit={handleSubmitSuggestion}
          className="p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 space-y-3"
        >
          <div>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
              Təklif, İrad və ya Şikayət Göndər
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Ünvanı seçin və mesajınızı göndərin
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'system' as const, label: 'Sistem' },
              { id: 'board' as const, label: 'İdarə Heyəti' },
              { id: 'operator' as const, label: 'Operator' },
            ].map((tgt) => (
              <button
                key={tgt.id}
                type="button"
                onClick={() => setSuggestionTarget(tgt.id)}
                className={`min-h-9 rounded-xl text-[11px] font-bold border cursor-pointer ${
                  suggestionTarget === tgt.id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {tgt.label}
              </button>
            ))}
          </div>

          <textarea
            rows={4}
            maxLength={400}
            value={suggestionText}
            onChange={(e) => setSuggestionText(e.target.value)}
            placeholder={t('acc.suggestionPlaceholder')}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
          />

          <button
            type="submit"
            className="w-full min-h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer"
          >
            Təklifi Göndər
          </button>

          {submittedSuggestions.length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[10.5px] font-bold text-slate-400">Göndərilmiş müraciətlər:</p>
              {submittedSuggestions.map((s) => (
                <div
                  key={s.id}
                  className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px]"
                >
                  <div className="flex items-center justify-between text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                    <span>
                      {s.target === 'system'
                        ? 'Sistemə'
                        : s.target === 'board'
                          ? 'İdarə Heyətinə'
                          : 'Operatora'}
                    </span>
                    <span className="text-slate-400">{s.time}</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-200 mt-0.5">{s.text}</p>
                </div>
              ))}
            </div>
          )}
        </form>
      )}
    </div>
  );
}
