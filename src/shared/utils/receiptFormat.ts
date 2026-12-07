import type { ShareReceiptPayload } from '../../services/worklifeStore.ts';

const RECEIPT_PREFIX = '[QƏBZ]';

export function serializeReceiptMessage(receipt: ShareReceiptPayload): string {
  const safeTitle = receipt.title.replace(/[|\n]/g, ' ').trim();
  const safeSub = receipt.subtitle.replace(/[|\n]/g, ' ').trim();
  const linesStr = receipt.lines
    .map((l) => `${l.label.replace(/[:|\n]/g, '').trim()}: ${l.value.replace(/[|\n]/g, ' ').trim()}`)
    .join(' | ');
  const footer = receipt.footerNote
    ? ` | Qeyd: ${receipt.footerNote.replace(/[|\n]/g, ' ').trim()}`
    : '';
  return `${RECEIPT_PREFIX} ${safeTitle} | ${safeSub} | ${linesStr}${footer}`;
}

export interface ParsedReceiptMessage {
  title: string;
  subtitle: string;
  entries: Array<{ label: string; value: string }>;
}

export function parseReceiptMessage(text: string): ParsedReceiptMessage | null {
  if (!text.startsWith(RECEIPT_PREFIX)) return null;
  const body = text.slice(RECEIPT_PREFIX.length).trim();
  const parts = body
    .split('|')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 2) return null;

  const [title, subtitle, ...rest] = parts;
  const entries = rest.map((segment) => {
    const colonIdx = segment.indexOf(':');
    if (colonIdx <= 0) {
      return { label: 'Məlumat', value: segment };
    }
    return {
      label: segment.slice(0, colonIdx).trim(),
      value: segment.slice(colonIdx + 1).trim(),
    };
  });

  return { title, subtitle, entries };
}
