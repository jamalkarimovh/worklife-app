import { getCurrentLocale, translateForLocale } from '../../core/locales/i18n.tsx';
import { sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { SUGGESTIONS_KEY, SUPPORT_CHAT_KEY, notifyStateChange } from './eventBus.ts';
import type { SupportChatMessage, UserSuggestion } from './types.ts';

function buildDefaultSupportMessages(): SupportChatMessage[] {
  const loc = getCurrentLocale();
  return [
    {
      id: 'sup-init-1',
      from: 'agent',
      text: translateForLocale(loc, 'support.welcomeMsg'),
      time: '09:00',
    },
  ];
}

export function loadSupportMessages(): SupportChatMessage[] {
  const list = storageGet<unknown>(SUPPORT_CHAT_KEY, null);
  return Array.isArray(list) && list.length > 0
    ? (list as SupportChatMessage[])
    : buildDefaultSupportMessages();
}

export interface AppendSupportMediaOptions {
  kind?: 'text' | 'image' | 'audio';
  imageDataUrl?: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
  ticketId?: string;
}

export function generateSupportTicketId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `WL-${num}`;
}

export function buildSmartSupportReply(userText: string, fallbackReply: string): {
  ticketId: string;
  reply: string;
} {
  const ticketId = generateSupportTicketId();
  const q = userText.toLowerCase();

  if (/(şifrə|sifre|parol|password|giriş|giris|hesab|account)/.test(q)) {
    return {
      ticketId,
      reply: `Müraciət #${ticketId} qeydə alındı. Şifrənizi Profil → "Şifrəni dəyiş" bölməsindən və ya giriş ekranındakı "Şifrəni unutdum?" linki ilə telefon nömrəniz vasitəsilə yeniləyə bilərsiniz.`,
    };
  }
  if (/(ödəniş|odenis|balans|pul|kart|m10|escrow|komissiya|payment|wallet)/.test(q)) {
    return {
      ticketId,
      reply: `Müraciət #${ticketId} qeydə alındı. Kart ödənişləri Escrow hesabında qorunur və yalnız 4 rəqəmli təhvil PIN-i təsdiqləndikdə ustanın balansına köçürülür. Balans əməliyyatlarını Ödənişlər bölməsindən izləyə bilərsiniz.`,
    };
  }
  if (/(kuryer|çatdırılma|catdirilma|delivery|qr|barkod|market|mağaza|magaza)/.test(q)) {
    return {
      ticketId,
      reply: `Müraciət #${ticketId} qeydə alındı. Market sifarişlərində kuryer təhvili QR kod skanı ilə təsdiqlənir. Sifariş statusunu Market → Kuryerlər və ya Profil bölməsindən canlı izləyə bilərsiniz.`,
    };
  }
  if (/(xəritə|xerite|gps|ünvan|unvan|konum|location|map)/.test(q)) {
    return {
      ticketId,
      reply: `Müraciət #${ticketId} qeydə alındı. Dəqiq ünvan üçün telefonun GPS icazəsini aktiv edin və ya xəritədəki "Xəritədən seç" / rayon seçimi funksiyasından istifadə edin.`,
    };
  }
  return {
    ticketId,
    reply: `Müraciət #${ticketId} · ${fallbackReply}`,
  };
}

export function appendSupportMessage(
  from: 'user' | 'agent',
  text: string,
  localeCode = 'az-AZ',
  media?: AppendSupportMediaOptions
): SupportChatMessage[] {
  const clean = sanitizeText(text, 300);
  const hasImage = Boolean(media?.imageDataUrl && media.imageDataUrl.startsWith('data:image/'));
  const hasAudio = Boolean(media?.audioDataUrl && media.audioDataUrl.startsWith('data:audio/'));
  if (!clean && !hasImage && !hasAudio) return loadSupportMessages();

  const resolvedKind = media?.kind ?? (hasImage ? 'image' : hasAudio ? 'audio' : 'text');
  const time = new Date().toLocaleTimeString(localeCode, { hour: '2-digit', minute: '2-digit' });
  const next: SupportChatMessage = {
    id: `sup-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    from,
    text:
      clean ||
      (hasImage
        ? translateForLocale(getCurrentLocale(), 'support.photoSent')
        : hasAudio
          ? translateForLocale(getCurrentLocale(), 'support.voiceSent')
          : ''),
    time,
    kind: resolvedKind,
    imageDataUrl: hasImage ? media?.imageDataUrl : undefined,
    audioDataUrl: hasAudio ? media?.audioDataUrl : undefined,
    audioDurationSec: hasAudio ? Math.max(1, media?.audioDurationSec ?? 3) : undefined,
    ticketId: media?.ticketId,
  };
  const updated = [...loadSupportMessages(), next].slice(-50);
  storageSet(SUPPORT_CHAT_KEY, updated);
  notifyStateChange();
  return updated;
}

export function loadUserSuggestions(): UserSuggestion[] {
  const list = storageGet<unknown>(SUGGESTIONS_KEY, []);
  return Array.isArray(list) ? (list as UserSuggestion[]) : [];
}

export function addUserSuggestion(
  target: UserSuggestion['target'],
  text: string,
  localeCode = 'az-AZ'
): UserSuggestion[] {
  const clean = sanitizeText(text, 400);
  if (!clean) return loadUserSuggestions();
  const time = new Date().toLocaleTimeString(localeCode, { hour: '2-digit', minute: '2-digit' });
  const next: UserSuggestion = {
    id: `sug-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    target,
    text: clean,
    time,
  };
  const updated = [next, ...loadUserSuggestions()].slice(0, 30);
  storageSet(SUGGESTIONS_KEY, updated);
  notifyStateChange();
  return updated;
}
