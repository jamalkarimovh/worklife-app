import { emitTelemetryEvent } from '../../core/aiControlBus.ts';
import type { PaymentMethodId, SubscriptionTierId } from '../../core/countryConfig.ts';
import { getActivePolicy } from '../../core/policyEngine.ts';
import { recordAuditEvent, validateLuhnCard } from '../../core/security.ts';
import { storageGet, storageSet } from '../../core/storage.ts';
import { WALLET_KEY, notifyStateChange } from './eventBus.ts';
import { issueWalletBankReceipt } from './receiptsStore.ts';
import type { WalletState, WalletTransaction } from './types.ts';

export function detectBankNameFromCard(digits: string, method?: PaymentMethodId): string {
  if (method === 'birbank') return 'Kapital Bank (Birbank)';
  if (method === 'pashabank') return 'PAŞA Bank';
  if (method === 'm10') return 'm10 Rəqəmsal Cüzdan';
  if (method === 'gpay') return 'Google Pay';
  if (method === 'cash') return 'Nağd';
  if (digits.startsWith('4169')) return 'Kapital Bank (Birbank)';
  if (digits.startsWith('4127')) return 'PAŞA Bank';
  if (digits.startsWith('4098') || digits.startsWith('5436')) return 'ABB (TamKart)';
  if (digits.startsWith('4187') || digits.startsWith('5201')) return 'Unibank';
  if (digits.startsWith('4')) return 'Bank Kartı (Visa)';
  if (digits.startsWith('5')) return 'Bank Kartı (Mastercard)';
  return 'Bank Kartı';
}

export function loadWallet(): WalletState {
  const fallback: WalletState = {
    escrowLocked: 0,
    workerNetBalance: 0,
    marketPayable: 0,
    transactions: [],
  };
  const parsed = storageGet<Partial<WalletState> | null>(WALLET_KEY, null);
  if (!parsed || typeof parsed !== 'object') return fallback;
  return {
    escrowLocked: Number(parsed.escrowLocked) || 0,
    workerNetBalance: Number(parsed.workerNetBalance) || 0,
    marketPayable: Number(parsed.marketPayable) || 0,
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
  };
}

export function adjustWallet(params: {
  escrowDelta: number;
  workerDelta: number;
  marketDelta: number;
  tx: Omit<WalletTransaction, 'id' | 'createdAtIso'>;
}): WalletTransaction | null {
  if (typeof window === 'undefined') return null;
  const current = loadWallet();
  const createdTx: WalletTransaction = {
    ...params.tx,
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    createdAtIso: new Date().toISOString(),
  };
  const updated: WalletState = {
    escrowLocked: Math.max(0, current.escrowLocked + params.escrowDelta),
    workerNetBalance: current.workerNetBalance + params.workerDelta,
    marketPayable: Math.max(0, current.marketPayable + params.marketDelta),
    transactions: [createdTx, ...current.transactions].slice(0, 120),
  };
  storageSet(WALLET_KEY, updated);
  notifyStateChange();
  return createdTx;
}

export function topUpWalletByIdCode(params: {
  idCode: string;
  amount: number;
  method: PaymentMethodId;
  actorUid?: string;
  actorName?: string;
}): { ok: boolean; wallet: WalletState; error?: string } {
  const cleanId = params.idCode.replace(/\D/g, '');
  if (cleanId.length !== 8) {
    return {
      ok: false,
      wallet: loadWallet(),
      error: 'Pul yükləmək üçün 8 rəqəmli şəxsi ID kodunuz düzgün olmalıdır.',
    };
  }
  if (params.method === 'cash') {
    return {
      ok: false,
      wallet: loadWallet(),
      error: 'Nağd üsul ilə onlayn balans artırmaq mümkün deyil. Kart, m10 və ya Google Pay seçin.',
    };
  }
  const safeAmount = Math.round(params.amount);
  if (!Number.isFinite(safeAmount) || safeAmount < 1 || safeAmount > 10000) {
    return {
      ok: false,
      wallet: loadWallet(),
      error: 'Yüklənəcək məbləğ 1 ₼ ilə 10 000 ₼ arasında olmalıdır.',
    };
  }
  const bankName = detectBankNameFromCard('', params.method);
  const createdTx = adjustWallet({
    escrowDelta: 0,
    workerDelta: safeAmount,
    marketDelta: 0,
    tx: {
      title: `ID ${cleanId} hesabına balans yükləmə (${bankName})`,
      amount: safeAmount,
      method: params.method,
      type: 'payout_release',
      actorUid: params.actorUid || cleanId,
      actorIdCode: cleanId,
      actorName: params.actorName,
      bankName,
      receiptStatus: 'pending',
    },
  });
  if (createdTx) {
    const doc = issueWalletBankReceipt({
      txId: createdTx.id,
      title: createdTx.title,
      amountAzn: safeAmount,
      bankName,
      actorUid: params.actorUid || cleanId,
      actorName: params.actorName,
      actorIdCode: cleanId,
    });
    const latest = loadWallet();
    latest.transactions = latest.transactions.map((t) =>
      t.id === createdTx.id
        ? { ...t, receiptDocNumber: doc.docNumber, receiptStatus: 'issued' }
        : t
    );
    storageSet(WALLET_KEY, latest);
    notifyStateChange();
  }
  recordAuditEvent({
    actorUid: params.actorUid || cleanId,
    action: 'WALLET_TOPUP',
    targetId: cleanId,
    summary: `Topped up ${safeAmount} AZN to ID ${cleanId} via ${bankName}`,
  });
  return { ok: true, wallet: loadWallet() };
}

export function withdrawWalletToCard(params: {
  cardNumber: string;
  amount: number;
  actorUid?: string;
  actorIdCode?: string;
  actorName?: string;
}): { ok: boolean; wallet: WalletState; error?: string } {
  const digits = params.cardNumber.replace(/\D/g, '');
  if (digits.length < 16 || !validateLuhnCard(digits)) {
    return {
      ok: false,
      wallet: loadWallet(),
      error: 'Zəhmət olmasa düzgün 16 rəqəmli bank kartı nömrəsi daxil edin.',
    };
  }
  const safeAmount = Math.round(params.amount);
  const maxWithdraw = getActivePolicy().maxDailyWithdrawAzn;
  const current = loadWallet();
  if (!Number.isFinite(safeAmount) || safeAmount < 1) {
    return {
      ok: false,
      wallet: current,
      error: 'Çəkiləcək məbləğ ən azı 1 ₼ olmalıdır.',
    };
  }
  if (safeAmount > maxWithdraw) {
    emitTelemetryEvent({
      category: 'escrow_payment',
      eventType: 'WITHDRAW_POLICY_LIMIT_EXCEEDED',
      actorUid: params.actorUid || 'wallet',
      targetId: digits.slice(-4),
      amountAzn: safeAmount,
    });
    return {
      ok: false,
      wallet: current,
      error: `Aktiv siyasətə görə maksimum gündəlik çıxarış limiti ${maxWithdraw} ₼-dır.`,
    };
  }
  if (safeAmount > current.workerNetBalance) {
    return {
      ok: false,
      wallet: current,
      error: `Balansda kifayət qədər vəsait yoxdur (Mövcud: ${current.workerNetBalance} ₼).`,
    };
  }
  const last4 = digits.slice(-4);
  const bankName = detectBankNameFromCard(digits, 'card');
  const createdTx = adjustWallet({
    escrowDelta: 0,
    workerDelta: -safeAmount,
    marketDelta: 0,
    tx: {
      title: `${bankName} •••• ${last4} kartına pul köçürməsi`,
      amount: -safeAmount,
      method: 'card',
      type: 'payout_release',
      actorUid: params.actorUid || 'wallet',
      actorIdCode: params.actorIdCode,
      actorName: params.actorName,
      bankName,
      cardLast4: last4,
      receiptStatus: 'pending',
    },
  });
  if (createdTx) {
    const doc = issueWalletBankReceipt({
      txId: createdTx.id,
      title: createdTx.title,
      amountAzn: safeAmount,
      bankName,
      cardLast4: last4,
      actorUid: params.actorUid || 'wallet',
      actorName: params.actorName,
      actorIdCode: params.actorIdCode,
    });
    const latest = loadWallet();
    latest.transactions = latest.transactions.map((t) =>
      t.id === createdTx.id
        ? { ...t, receiptDocNumber: doc.docNumber, receiptStatus: 'issued' }
        : t
    );
    storageSet(WALLET_KEY, latest);
    notifyStateChange();
  }
  recordAuditEvent({
    actorUid: params.actorUid || 'wallet',
    action: 'WALLET_WITHDRAW',
    targetId: last4,
    summary: `Withdrew ${safeAmount} AZN to ${bankName} **** ${last4}`,
  });
  return { ok: true, wallet: loadWallet() };
}

export function markWalletTransactionReceiptIssued(txId: string, docNumber: string): void {
  const current = loadWallet();
  current.transactions = current.transactions.map((t) =>
    t.id === txId ? { ...t, receiptDocNumber: docNumber, receiptStatus: 'issued' } : t
  );
  storageSet(WALLET_KEY, current);
  notifyStateChange();
}

export function paySubscriptionUpgrade(params: {
  tier: SubscriptionTierId;
  amount: number;
  method: 'wallet' | 'm10' | 'gpay' | 'card';
  idCode?: string;
}): { ok: boolean; wallet: WalletState; error?: string } {
  const current = loadWallet();
  const safeAmount = Math.max(0, Math.round(params.amount));
  if (safeAmount === 0) {
    return { ok: true, wallet: current };
  }

  if (params.method === 'wallet') {
    const cleanId = (params.idCode || '').replace(/\D/g, '');
    if (cleanId.length !== 8) {
      return {
        ok: false,
        wallet: current,
        error: 'Hesabdan ödəniş üçün 8 rəqəmli ID kod tələb olunur.',
      };
    }
    if (current.workerNetBalance < safeAmount) {
      return {
        ok: false,
        wallet: current,
        error: `Hesab balansınız yetərli deyil (Mövcud: ${current.workerNetBalance} ₼, Tələb: ${safeAmount} ₼).`,
      };
    }
    adjustWallet({
      escrowDelta: 0,
      workerDelta: -safeAmount,
      marketDelta: 0,
      tx: {
        title: `${params.tier.toUpperCase()} abunəlik ödənişi (ID: ${cleanId})`,
        amount: -safeAmount,
        method: 'card',
        type: 'cash_commission',
      },
    });
  } else {
    adjustWallet({
      escrowDelta: 0,
      workerDelta: 0,
      marketDelta: 0,
      tx: {
        title: `${params.tier.toUpperCase()} abunəlik ödənişi (${params.method.toUpperCase()})`,
        amount: -safeAmount,
        method: params.method,
        type: 'cash_commission',
      },
    });
  }
  recordAuditEvent({
    actorUid: params.idCode || 'user',
    action: 'SUBSCRIPTION_UPGRADED',
    targetId: params.tier,
    summary: `Upgraded to ${params.tier.toUpperCase()} (${safeAmount} AZN via ${params.method})`,
  });
  return { ok: true, wallet: loadWallet() };
}
