import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Camera,
  Headphones,
  MessageCircle,
  MessageSquarePlus,
  Mic,
  PhoneCall,
  Send,
  Square,
} from 'lucide-react';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { isSafeImageUrl } from '../../../core/security.ts';
import {
  addUserSuggestion,
  appendSupportMessage,
  buildSmartSupportReply,
  loadAdminConfig,
  loadSupportMessages,
  loadUserSuggestions,
  type SupportChatMessage,
  type UserSuggestion,
} from '../../../services/worklifeStore.ts';
import { buildSafeTelHref, buildSafeWhatsAppHref } from '../../../shared/utils/contactLinks.ts';

function buildFallbackSilentWavDataUrl(): string {
  // Minimal valid 0.2s mono PCM WAV header for headless/mic-free environments
  return 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
}

interface SupportScreenProps {
  onBack: () => void;
  onShowToast: (msg: string) => void;
}

export function SupportScreen({ onBack, onShowToast }: SupportScreenProps) {
  const { locale, t } = useI18n();
  const officePhone = loadAdminConfig().companyOfficePhone;
  const officeTelHref = buildSafeTelHref(officePhone);
  const officeWaHref = buildSafeWhatsAppHref(officePhone);
  const localeBcp =
    locale === 'tr' ? 'tr-TR' : locale === 'ru' ? 'ru-RU' : locale === 'en' ? 'en-US' : 'az-AZ';

  const [supportTab, setSupportTab] = useState<'support' | 'suggestions'>('support');
  const [supportDraft, setSupportDraft] = useState('');
  const [supportMessages, setSupportMessages] = useState<SupportChatMessage[]>(() =>
    loadSupportMessages()
  );
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [suggestionTarget, setSuggestionTarget] = useState<UserSuggestion['target']>('system');
  const [suggestionText, setSuggestionText] = useState('');
  const [submittedSuggestions, setSubmittedSuggestions] = useState<UserSuggestion[]>(() =>
    loadUserSuggestions()
  );
  const replyTimerRef = useRef<number | null>(null);
  const recordIntervalRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recordSecRef = useRef(0);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) window.clearTimeout(replyTimerRef.current);
      if (recordIntervalRef.current) window.clearInterval(recordIntervalRef.current);
      mediaStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  const scheduleAgentReply = (replyText: string, ticketId?: string) => {
    if (replyTimerRef.current) window.clearTimeout(replyTimerRef.current);
    replyTimerRef.current = window.setTimeout(() => {
      setSupportMessages(appendSupportMessage('agent', replyText, localeBcp, { ticketId }));
    }, 500);
  };

  const handleSendSupportMessage = (e: FormEvent) => {
    e.preventDefault();
    const clean = supportDraft.trim();
    if (!clean) return;
    setSupportMessages(appendSupportMessage('user', clean, localeBcp));
    setSupportDraft('');
    const smart = buildSmartSupportReply(clean, t('support.autoReplyText'));
    scheduleAgentReply(smart.reply, smart.ticketId);
  };

  const handleAttachPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl || !isSafeImageUrl(dataUrl)) {
        onShowToast(t('support.onlyImageError'));
        return;
      }
      setSupportMessages(
        appendSupportMessage('user', supportDraft.trim() || t('support.photoSent'), localeBcp, {
          kind: 'image',
          imageDataUrl: dataUrl,
        })
      );
      setSupportDraft('');
      scheduleAgentReply(t('support.autoReplyPhoto'));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleToggleVoiceRecording = async () => {
    if (isRecordingVoice) {
      setIsRecordingVoice(false);
      if (recordIntervalRef.current) {
        window.clearInterval(recordIntervalRef.current);
        recordIntervalRef.current = null;
      }
      const duration = Math.max(1, recordSecRef.current);
      recordSecRef.current = 0;
      setRecordSeconds(0);

      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
        return;
      }

      setSupportMessages(
        appendSupportMessage(
          'user',
          `${t('support.voiceSent')} (${duration} ${t('support.secShort')})`,
          localeBcp,
          {
            kind: 'audio',
            audioDataUrl: buildFallbackSilentWavDataUrl(),
            audioDurationSec: duration,
          }
        )
      );
      scheduleAgentReply(t('support.autoReplyVoice'));
      return;
    }

    setIsRecordingVoice(true);
    recordSecRef.current = 1;
    setRecordSeconds(1);
    recordIntervalRef.current = window.setInterval(() => {
      recordSecRef.current += 1;
      setRecordSeconds(recordSecRef.current);
    }, 1000);

    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.mediaDevices?.getUserMedia &&
        typeof MediaRecorder !== 'undefined'
      ) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        chunksRef.current = [];
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          stream.getTracks().forEach((tr) => tr.stop());
          mediaStreamRef.current = null;
          mediaRecorderRef.current = null;
          const reader = new FileReader();
          reader.onload = () => {
            const audioUrl =
              typeof reader.result === 'string' && reader.result.startsWith('data:audio/')
                ? reader.result
                : buildFallbackSilentWavDataUrl();
            setSupportMessages(
              appendSupportMessage('user', t('support.voiceSent'), localeBcp, {
                kind: 'audio',
                audioDataUrl: audioUrl,
                audioDurationSec: Math.max(1, recordSecRef.current),
              })
            );
            scheduleAgentReply(t('support.autoReplyVoice'));
          };
          reader.readAsDataURL(blob);
        };
        recorder.start();
      }
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setIsRecordingVoice(false);
        if (recordIntervalRef.current) {
          window.clearInterval(recordIntervalRef.current);
          recordIntervalRef.current = null;
        }
        recordSecRef.current = 0;
        setRecordSeconds(0);
        onShowToast('Mikrofon icazəsi verilmədi. Zəhmət olmasa cihaz icazəsini aktiv edin.');
      }
    }
  };

  const handleSubmitSuggestion = (e: FormEvent) => {
    e.preventDefault();
    const clean = suggestionText.trim();
    if (!clean) {
      onShowToast(t('support.suggestionEmptyError'));
      return;
    }
    setSubmittedSuggestions(addUserSuggestion(suggestionTarget, clean, localeBcp));
    setSuggestionText('');
    onShowToast(t('support.suggestionSentToast'));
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
              : 'bg-white dark:bg-[#111A2B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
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
              : 'bg-white dark:bg-[#111A2B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
          }`}
        >
          <MessageSquarePlus className="w-3.5 h-3.5" />
          <span>{t('acc.suggestionsTab')}</span>
        </button>
      </div>

      {supportTab === 'support' ? (
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                {t('support.operatorLine')}
              </p>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                {t('support.operatorOnline')}
              </p>
            </div>
            <div className="flex gap-1.5">
              {officeTelHref ? (
                <a
                  href={officeTelHref}
                  aria-label={t('common.call')}
                  className="min-w-9 min-h-9 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 flex items-center justify-center"
                >
                  <PhoneCall className="w-4 h-4" />
                </a>
              ) : (
                <button
                  type="button"
                  aria-label={t('common.call')}
                  onClick={() =>
                    onShowToast(
                      'Rəsmi dəstək nömrəsi hələ təyin olunmayıb. Canlı çat vasitəsilə yazın.'
                    )
                  }
                  className="min-w-9 min-h-9 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 flex items-center justify-center cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4" />
                </button>
              )}
              {officeWaHref ? (
                <a
                  href={officeWaHref}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t('common.whatsapp')}
                  className="min-w-9 min-h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 flex items-center justify-center"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              ) : (
                <button
                  type="button"
                  aria-label={t('common.whatsapp')}
                  onClick={() =>
                    onShowToast(
                      'Rəsmi WhatsApp dəstək nömrəsi hələ təyin olunmayıb. Canlı çat vasitəsilə yazın.'
                    )
                  }
                  className="min-w-9 min-h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 flex items-center justify-center cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto space-y-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {supportMessages.map((msg) => (
              <div
                key={msg.id}
                className={`p-2 rounded-xl text-xs max-w-[88%] space-y-1.5 ${
                  msg.from === 'user'
                    ? 'ml-auto bg-teal-600 text-white'
                    : 'bg-white dark:bg-[#111A2B] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {msg.imageDataUrl && isSafeImageUrl(msg.imageDataUrl) && (
                  <img
                    src={msg.imageDataUrl}
                    alt={t('support.photoAlt')}
                    className="max-h-36 rounded-lg object-cover border border-white/20"
                  />
                )}
                {msg.audioDataUrl && (
                  <div className="space-y-0.5">
                    <audio
                      controls
                      preload="metadata"
                      src={msg.audioDataUrl}
                      className="max-w-full h-8"
                    />
                    {msg.audioDurationSec && (
                      <p className="text-[9.5px] opacity-80">
                        {t('support.voiceLabel')} · {msg.audioDurationSec} {t('support.secShort')}
                      </p>
                    )}
                  </div>
                )}
                <p>{msg.text}</p>
                <div
                  className={`flex items-center justify-between gap-2 text-[9.5px] mt-0.5 ${
                    msg.from === 'user' ? 'text-teal-100' : 'text-slate-400'
                  }`}
                >
                  <span>{msg.time}</span>
                  {msg.ticketId && (
                    <span
                      data-testid={`support-ticket-badge-${msg.ticketId}`}
                      className="font-mono font-bold text-teal-600 dark:text-teal-400"
                    >
                      #{msg.ticketId}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            data-testid="support-image-input"
            onChange={handleAttachPhoto}
            className="hidden"
          />

          <form onSubmit={handleSendSupportMessage} className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="support-image-btn"
              aria-label={t('support.photoBtn')}
              onClick={() => fileInputRef.current?.click()}
              className="min-w-9 min-h-10 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
            >
              <Camera className="w-4 h-4" />
            </button>
            <button
              type="button"
              data-testid="support-voice-btn"
              aria-label={isRecordingVoice ? t('support.voiceStopBtn') : t('support.voiceBtn')}
              onClick={() => void handleToggleVoiceRecording()}
              className={`min-w-9 min-h-10 px-2 rounded-xl border flex items-center justify-center gap-1 cursor-pointer shrink-0 text-[10.5px] font-bold ${
                isRecordingVoice
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {isRecordingVoice ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>{recordSeconds}s</span>
                </>
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>
            <input
              type="text"
              maxLength={300}
              value={supportDraft}
              onChange={(e) => setSupportDraft(e.target.value)}
              placeholder={t('acc.supportPlaceholder')}
              className="flex-1 min-w-0 min-h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
            />
            <button
              type="submit"
              aria-label={t('common.send')}
              className="min-h-10 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <form
          onSubmit={handleSubmitSuggestion}
          className="p-3.5 rounded-2xl bg-white dark:bg-[#111A2B] border border-slate-200 dark:border-slate-800 space-y-3"
        >
          <div>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
              {t('acc.suggestionsTab')}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('support.suggestionTargetLabel')}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'system' as const, label: t('support.suggestionTargetSystem') },
              { id: 'board' as const, label: t('support.suggestionTargetBoard') },
              { id: 'operator' as const, label: t('support.suggestionTargetOperator') },
            ].map((tgt) => (
              <button
                key={tgt.id}
                type="button"
                onClick={() => setSuggestionTarget(tgt.id)}
                className={`min-h-9 px-1 rounded-xl text-[10.5px] font-bold border cursor-pointer truncate ${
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
            {t('support.suggestionSubmitBtn')}
          </button>

          {submittedSuggestions.length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[10.5px] font-bold text-slate-400">{t('support.recentSuggestions')}:</p>
              {submittedSuggestions.map((s) => (
                <div
                  key={s.id}
                  className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px]"
                >
                  <div className="flex items-center justify-between text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                    <span>
                      {s.target === 'system'
                        ? t('support.suggestionTargetSystem')
                        : s.target === 'board'
                          ? t('support.suggestionTargetBoard')
                          : t('support.suggestionTargetOperator')}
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
