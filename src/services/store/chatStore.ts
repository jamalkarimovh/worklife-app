import { recordAuditEvent, sanitizeText } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { CHAT_THREADS_KEY, notifyStateChange } from './eventBus.ts';

export type ChatSenderRole = 'employer' | 'worker' | 'market' | 'delivery' | 'company';

export interface JobChatMessage {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: ChatSenderRole;
  text: string;
  createdAtIso: string;
}

type ThreadMap = Record<string, JobChatMessage[]>;

function loadAllThreads(): ThreadMap {
  const raw = storageGet<unknown>(CHAT_THREADS_KEY, {});
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as ThreadMap) : {};
}

export function loadThreadMessages(threadId: string): JobChatMessage[] {
  const all = loadAllThreads();
  return Array.isArray(all[threadId]) ? all[threadId] : [];
}

export function sendThreadMessage(params: {
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: ChatSenderRole;
  text: string;
}): { ok: boolean; messages: JobChatMessage[]; error?: string } {
  const cleanText = sanitizeText(params.text, 500);
  if (!cleanText) {
    return {
      ok: false,
      messages: loadThreadMessages(params.threadId),
      error: 'Mesaj boş ola bilməz.',
    };
  }

  const all = loadAllThreads();
  const prev = Array.isArray(all[params.threadId]) ? all[params.threadId] : [];
  const nextMessage: JobChatMessage = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    threadId: params.threadId,
    senderId: params.senderId,
    senderName: sanitizeText(params.senderName, 80),
    senderRole: params.senderRole,
    text: cleanText,
    createdAtIso: new Date().toISOString(),
  };

  const nextMessages = [...prev, nextMessage].slice(-120);
  storageSet(CHAT_THREADS_KEY, {
    ...all,
    [params.threadId]: nextMessages,
  });
  notifyStateChange();

  recordAuditEvent({
    actorUid: params.senderId,
    action: 'CHAT_MESSAGE_SENT',
    targetId: params.threadId,
    entityType: 'chat_thread',
    severity: 'info',
    source: 'worklife',
    summary: `${params.senderRole} sent message in thread ${params.threadId}`,
  });

  return { ok: true, messages: nextMessages };
}
