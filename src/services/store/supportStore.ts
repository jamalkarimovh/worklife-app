import { sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { SUGGESTIONS_KEY, SUPPORT_CHAT_KEY, notifyStateChange } from './eventBus.ts';
import type { SupportChatMessage, UserSuggestion } from './types.ts';

const DEFAULT_SUPPORT_MESSAGES: SupportChatMessage[] = [
  {
    id: 'sup-init-1',
    from: 'agent',
    text: 'Salam! WorkLife dəstək xidmətinə xoş gəldiniz. Sizə necə kömək edə bilərik?',
    time: '09:00',
  },
];

export function loadSupportMessages(): SupportChatMessage[] {
  const list = storageGet<unknown>(SUPPORT_CHAT_KEY, null);
  return Array.isArray(list) && list.length > 0
    ? (list as SupportChatMessage[])
    : DEFAULT_SUPPORT_MESSAGES;
}

export function appendSupportMessage(
  from: 'user' | 'agent',
  text: string,
  localeCode = 'az-AZ'
): SupportChatMessage[] {
  const clean = sanitizeText(text, 300);
  if (!clean) return loadSupportMessages();
  const time = new Date().toLocaleTimeString(localeCode, { hour: '2-digit', minute: '2-digit' });
  const next: SupportChatMessage = {
    id: `sup-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    from,
    text: clean,
    time,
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
