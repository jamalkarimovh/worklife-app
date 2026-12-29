import { useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Building2,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Landmark,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Store,
  Trash2,
  Truck,
  Wrench,
} from 'lucide-react';
import { AvatarBadge } from '../../shared/components/AvatarBadge.tsx';
import { OfficialReceiptCard } from '../../shared/components/OfficialReceiptCard.tsx';
import { SectionCloseButton } from '../../shared/components/SectionCloseButton.tsx';
import { AdminInfoHelpButton } from './AdminInfoHelpButton.tsx';
import { AdminCornerHelp } from './adminCornerHelp.tsx';
import { ADMIN_ACTION_HELP_META } from './staffHelpCatalog.ts';
import { copyTextToClipboard } from '../../shared/utils/clipboard.ts';
import { downloadReceiptAsPdf } from '../../shared/utils/pdfExport.ts';
import type { AccountType } from '../../core/security.ts';
import {
  formatCalloutStatusAz,
  formatJobStatusAz,
  formatOrderStatusAz,
  formatPortalLabelAz,
  formatSanctionKindAz,
} from './adminLabels.ts';
import type { PublicUserDirectoryEntry } from '../auth/AuthContext.tsx';
import {
  adminApplyUserSanction,
  adminDeleteUserAccountPermanently,
  adminLiftUserSanction,
  adminLoadAllChatsForUser,
  adminReissueMissingReceipt,
  adminUpdateCourierCalloutStatus,
  getActiveBlockingSanctionForUser,
  isUserSuspendedByAdmin,
  loadUserSanctions,
  type CompanyEntityRecord,
  type CourierCallout,
  type JobListing,
  type MarketStoreItem,
  type MaterialOrder,
  type MissingReceiptDiagnostic,
  type SanctionDurationLabel,
  type WalletTransaction,
  type WorkLifeDocumentRecord,
  type WorkerReviewItem,
} from '../../services/worklifeStore.ts';

export type InspectorTarget =
  | { kind: 'user'; user: PublicUserDirectoryEntry }
  | { kind: 'courier'; callout: CourierCallout }
  | { kind: 'company'; entity: CompanyEntityRecord }
  | { kind: 'market'; store: MarketStoreItem }
  | { kind: 'job'; job: JobListing }
  | { kind: 'receipt'; doc: WorkLifeDocumentRecord };

interface AdminInspectorModalProps {
  target: InspectorTarget;
  actorUid: string;
  actorAccountType?: AccountType;
  canManageUsers: boolean;
  canDeleteUsers?: boolean;
  canViewChats?: boolean;
  canSendLetters: boolean;
  jobs: JobListing[];
  orders: MaterialOrder[];
  receipts: WorkLifeDocumentRecord[];
  transactions: WalletTransaction[];
  reviews: WorkerReviewItem[];
  missingReceipts: MissingReceiptDiagnostic[];
  onComposeLetterToUser: (uid: string) => void;
  onRefresh: () => void;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

const BAN_DURATIONS: SanctionDurationLabel[] = ['1 saat', '24 saat', '7 gün', '30 gün', 'Ömürlük'];

export function AdminInspectorModal({
  target,
  actorUid,
  actorAccountType = 'admin',
  canManageUsers,
  canDeleteUsers = true,
  canViewChats = true,
  canSendLetters,
  jobs,
  orders,
  receipts,
  transactions,
  reviews,
  missingReceipts,
  onComposeLetterToUser,
  onRefresh,
  onClose,
  onShowToast,
}: AdminInspectorModalProps) {
  const [banDuration, setBanDuration] = useState<SanctionDurationLabel>('24 saat');
  const [sanctionReason, setSanctionReason] = useState('');
  const [reviewSplitTab, setReviewSplitTab] = useState<'all' | 'received' | 'given'>('all');

  const handleCopy = async (text: string, label = 'Məlumat kopyalandı') => {
    await copyTextToClipboard(text);
    onShowToast(label);
  };

  const handleFixMissing = (item: MissingReceiptDiagnostic) => {
    const ok = adminReissueMissingReceipt({
      entityType: item.entityType,
      entityId: item.entityId,
      actorUid,
    });
    if (ok) {
      onRefresh();
      onShowToast('Qaimə / çek sistemdə yaradıldı və istifadəçiyə göndərildi');
    } else {
      onShowToast('Qaimə bərpa edilə bilmədi');
    }
  };

  return (
    <div
      data-testid="admin-inspector-modal"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-2.5"
    >
      <div className="relative wl-admin-cockpit w-full max-w-2xl lg:max-w-4xl max-h-[92vh] overflow-y-auto wl-desktop-scroll rounded-2xl wl-cockpit-card border-amber-500/45 text-slate-100 p-4 pl-6 lg:p-6 space-y-3 shadow-2xl">
        <AdminCornerHelp k="inspector_360_header" className="top-2 left-2" />
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              {target.kind === 'user' ? (
                <AvatarBadge
                  name={target.user.displayName}
                  avatarUrl={target.user.avatarUrl}
                  sizeClassName="w-8 h-8 rounded-xl"
                />
              ) : target.kind === 'courier' ? (
                <Truck className="w-4 h-4" />
              ) : target.kind === 'market' ? (
                <Store className="w-4 h-4" />
              ) : target.kind === 'company' ? (
                <Building2 className="w-4 h-4" />
              ) : target.kind === 'job' ? (
                <Wrench className="w-4 h-4" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[9.5px] font-black uppercase tracking-widest text-amber-400">
                YALNIZ ADMİN VƏ SUPER ADMİN GÖRÜŞÜ · 360° ÖZƏL MÜFƏTTİŞ
              </p>
              <h3 className="text-sm font-black text-white truncate">
                {target.kind === 'user'
                  ? `${target.user.displayName} (ID: ${target.user.userIdCode})`
                  : target.kind === 'courier'
                    ? `Kuryer: ${target.callout.courierName} (${target.callout.courierPlate})`
                    : target.kind === 'company'
                      ? target.entity.name
                      : target.kind === 'market'
                        ? target.store.name
                        : target.kind === 'job'
                          ? `Elan #${target.job.jobNumber} · ${target.job.title}`
                          : `${target.doc.docNumber} · ${target.doc.title}`}
              </h3>
            </div>
          </div>
          <SectionCloseButton
            testId="admin-inspector-close-btn"
            variant="dark"
            label="360° Müfəttişi bağla"
            onClick={onClose}
          />
        </div>

        {/* USER 360° PRIVATE INSPECTOR */}
        {target.kind === 'user' &&
          (() => {
            const u = target.user;
            const suspended = isUserSuspendedByAdmin(u.uid);
            const activeBan = getActiveBlockingSanctionForUser(u.uid);
            const userSanctions = loadUserSanctions().filter((s) => s.targetUid === u.uid && s.active);
            const userJobs = jobs.filter(
              (j) =>
                j.employerId === u.uid ||
                j.selectedWorkerId === u.uid ||
                j.reservations.some((r) => r.workerId === u.uid)
            );
            const activeExecutingJob = userJobs.find((j) => j.status === 'assigned');
            const userOrders = orders.filter(
              (o) =>
                o.workerId === u.uid ||
                (u.displayName && (o.workerName === u.displayName || o.employerName === u.displayName))
            );
            const userReceipts = receipts.filter(
              (r) =>
                r.employerId === u.uid ||
                r.workerId === u.uid ||
                (u.userIdCode && r.responsibilityTrail.some((line) => line.includes(u.userIdCode)))
            );
            const userTxs = transactions.filter(
              (t) =>
                t.actorUid === u.uid ||
                (u.userIdCode && t.actorIdCode === u.userIdCode) ||
                (u.userIdCode && t.title.includes(u.userIdCode))
            );
            const userMissing = missingReceipts.filter(
              (m) =>
                m.actorUid === u.uid ||
                (u.displayName && m.actorName === u.displayName)
            );
            const receivedReviews = reviews.filter((r) => r.workerId === u.uid);
            const givenReviews = reviews.filter((r) => r.employerId === u.uid);
            const avgReceivedStars =
              receivedReviews.length > 0
                ? (receivedReviews.reduce((s, r) => s + r.stars, 0) / receivedReviews.length).toFixed(1)
                : '—';
            const userChats = adminLoadAllChatsForUser(u.uid, u.displayName);

            const copySummary = `İstifadəçi: ${u.displayName}\nID: ${u.userIdCode}\nUID: ${u.uid}\nTel: ${u.phone || '-'}\nWhatsApp: ${u.whatsappNumber || u.phone || '-'}\nWhatsApp Business: ${u.whatsappBusinessNumber || '—'}\nE-poçt: ${u.email || '-'}\nÜnvan: ${u.cityAddress || 'Bakı, Azərbaycan'}`;

            return (
              <div data-testid="inspector-user-360" className="space-y-3">
                {/* Identity & Live Role Activity */}
                <div className="p-3 rounded-xl wl-cockpit-card space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          suspended || activeBan
                            ? 'bg-rose-950 text-rose-300 border border-rose-700'
                            : 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                        }`}
                      >
                        {activeBan
                          ? `Məhdud: ${activeBan.durationLabel}`
                          : suspended
                            ? 'Bloklanıb'
                            : 'Aktiv Hesab'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-sky-950/70 border border-sky-700/60 text-sky-300 text-[10px] font-bold">
                        {activeExecutingJob
                          ? `Hazırda icra edir: #${activeExecutingJob.jobNumber} (${activeExecutingJob.exactAddressNote || 'Ünvan'})`
                          : `Aktiv rol: ${formatPortalLabelAz(u.activePortal)}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="inspector-copy-user-btn"
                        onClick={() => void handleCopy(copySummary, 'İstifadəçi məlumatları kopyalandı')}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Kopyala
                      </button>
                      {canSendLetters && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onComposeLetterToUser(u.uid);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Mail className="w-3 h-3" /> Məktub yaz
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[11px] text-slate-300">
                    <p><strong>8-Rəqəmli ID:</strong> {u.userIdCode}</p>
                    <p><strong>UID:</strong> <span className="font-mono text-[10px]">{u.uid}</span></p>
                    <p><strong>Telefon:</strong> {u.phone || '—'}</p>
                    <p><strong>WhatsApp:</strong> {u.whatsappNumber || u.phone || '—'}</p>
                    <p data-testid="admin-inspector-whatsapp-business">
                      <strong>WhatsApp Business:</strong> {u.whatsappBusinessNumber || '—'}
                    </p>
                    <p><strong>E-poçt:</strong> {u.email || '—'}</p>
                    <p><strong>FİN / VÖEN:</strong> {u.finCode || '—'} / {u.voen || '—'}</p>
                    <p className="sm:col-span-2">
                      <strong>Cari Ünvan:</strong>{' '}
                      {activeExecutingJob?.exactAddressNote || u.cityAddress || 'Bakı, Azərbaycan'}
                    </p>
                    <p className="sm:col-span-2">
                      <strong>Sahib olduğu bölmələr:</strong>{' '}
                      {(u.ownedPortals && u.ownedPortals.length > 0
                        ? u.ownedPortals
                        : [u.activePortal]
                      )
                        .map((p) => formatPortalLabelAz(p))
                        .join(', ')}
                    </p>
                  </div>
                </div>

                {/* Sanctions, Ban, Warning, Complaint, Delete Registration */}
                {u.uid === actorUid ||
                u.accountType === 'super_admin' ||
                (u.accountType === 'admin' && actorAccountType !== 'super_admin') ? (
                  <div
                    data-testid="inspector-protected-account-notice"
                    className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-700/60 text-[11px] font-extrabold text-emerald-300 flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>
                      {u.uid === actorUid
                        ? 'Öz admin hesabınız qorunur — silinə və ya bloklana bilməz.'
                        : 'İdarə Heyəti hesabı qorunur — yalnız Super Admin tərəfindən idarə olunur.'}
                    </span>
                  </div>
                ) : (
                  canManageUsers && (
                    <div
                      data-testid="inspector-sanctions-box"
                      className="p-3 rounded-xl bg-rose-950/20 border border-rose-800/50 space-y-2"
                    >
                    <p className="text-xs font-extrabold text-rose-300 flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4" />
                      Sanksiya, Bloklama, Müddətli Ban və Qeydiyyatın Silinməsi
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        data-testid="inspector-ban-duration-select"
                        value={banDuration}
                        onChange={(e) => setBanDuration(e.target.value as SanctionDurationLabel)}
                        className="h-8 px-2 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-[11px]"
                      >
                        {BAN_DURATIONS.map((d) => (
                          <option key={d} value={d}>
                            Müddət: {d}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        data-testid="inspector-sanction-reason-input"
                        value={sanctionReason}
                        onChange={(e) => setSanctionReason(e.target.value)}
                        placeholder="Səbəb (məs: nalayiq ifadə / saxta elan)"
                        className="h-8 px-2.5 rounded-lg border border-sky-500/25 bg-[#0A1323] text-slate-100 text-[11px]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        data-testid="inspector-apply-ban-btn"
                        onClick={() => {
                          adminApplyUserSanction({
                            targetUid: u.uid,
                            targetName: u.displayName,
                            targetIdCode: u.userIdCode,
                            kind: banDuration === 'Ömürlük' ? 'ban_permanent' : 'ban_timed',
                            durationLabel: banDuration,
                            reason: sanctionReason || 'Qayda pozuntusu',
                            actorUid,
                          });
                          setSanctionReason('');
                          onRefresh();
                          onShowToast(`İstifadəçi ${banDuration} müddətinə ban edildi`);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-white text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Ban className="w-3 h-3" /> Ban / Blokla ({banDuration})
                      </button>
                      <button
                        type="button"
                        data-testid="inspector-send-warning-btn"
                        onClick={() => {
                          adminApplyUserSanction({
                            targetUid: u.uid,
                            targetName: u.displayName,
                            targetIdCode: u.userIdCode,
                            kind: 'warning',
                            durationLabel: 'Xəbərdarlıq',
                            reason: sanctionReason || 'İdarə Heyəti xəbərdarlığı',
                            actorUid,
                          });
                          setSanctionReason('');
                          onRefresh();
                          onShowToast('Xəbərdarlıq göndərildi');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-600 text-slate-950 text-[10.5px] font-extrabold cursor-pointer"
                      >
                        Xəbərdarlıq Göndər
                      </button>
                      <button
                        type="button"
                        data-testid="inspector-file-complaint-btn"
                        onClick={() => {
                          adminApplyUserSanction({
                            targetUid: u.uid,
                            targetName: u.displayName,
                            targetIdCode: u.userIdCode,
                            kind: 'complaint',
                            durationLabel: 'Xəbərdarlıq',
                            reason: sanctionReason || 'Şikayət qeydə alındı',
                            actorUid,
                          });
                          setSanctionReason('');
                          onRefresh();
                          onShowToast('Şikayət qeydə alındı');
                        }}
                        className="!min-w-0 px-2.5 py-1.5 rounded-lg wl-btn-glass-slate text-slate-200 text-[10.5px] font-bold cursor-pointer"
                      >
                        Şikayət Qeyd Et
                      </button>
                      {canDeleteUsers && (
                        <button
                          type="button"
                          data-testid="inspector-delete-registration-btn"
                          onClick={() => {
                            adminDeleteUserAccountPermanently(
                              u.uid,
                              u.displayName,
                              actorUid,
                              sanctionReason || 'İdarə Heyəti tərəfindən qeydiyyat silindi'
                            );
                            onRefresh();
                            onShowToast('İstifadəçi qeydiyyatı silindi və uzaqlaşdırıldı');
                            onClose();
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-red-950 border border-red-700 text-red-200 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Qeydiyyatı Sil
                        </button>
                      )}
                    </div>
                    {userSanctions.length > 0 && (
                      <div className="space-y-1 pt-1">
                        {userSanctions.map((s) => (
                          <div
                            key={s.id}
                            className="p-2 rounded-lg wl-cockpit-subcard flex items-center justify-between gap-2 text-[10.5px]"
                          >
                            <span>
                              <strong>{formatSanctionKindAz(s.kind)}</strong> ({s.durationLabel}) — {s.reason}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                adminLiftUserSanction(s.id, actorUid);
                                onRefresh();
                                onShowToast('Sanksiya / blok qaldırıldı');
                              }}
                              className="px-2 py-0.5 rounded bg-emerald-700 text-white font-bold cursor-pointer shrink-0"
                            >
                              <ShieldCheck className="w-3 h-3 inline mr-0.5" /> Qaldır
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    </div>
                  )
                )}

                {/* Missing / Stuck Receipts */}
                {userMissing.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-700/60 space-y-2">
                    <p className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" />
                      Yüklənməyib / Göndərilməyib Qaimələr ({userMissing.length})
                    </p>
                    {userMissing.map((m) => (
                      <div
                        key={m.id}
                        className="p-2 rounded-lg wl-cockpit-subcard border-amber-500/35 flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div>
                          <p className="font-bold text-white">{m.title}</p>
                          <p className="text-amber-300/90">{m.reason} · {m.amountAzn} AZN</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleFixMissing(m)}
                          className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-extrabold text-[10.5px] shrink-0 cursor-pointer"
                        >
                          Qaiməni Yarat/Göndər
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Receipts & Invoices (Loaded vs Not Loaded) */}
                <div className="p-3 rounded-xl wl-cockpit-card space-y-1.5">
                  <p className="text-xs font-extrabold text-sky-400 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    Sahib Olduğu Qaimə və Çeklər ({userReceipts.length})
                  </p>
                  {userReceipts.length === 0 ? (
                    <p className="text-[11px] text-slate-400">Hələ yüklənmiş qaimə və çek yoxdur.</p>
                  ) : (
                    userReceipts.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-2 rounded-lg wl-cockpit-subcard text-[11px] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">
                            {doc.docNumber} · {doc.title}
                          </p>
                          <p className="text-emerald-400 text-[10px]">
                            Status: Yüklənib / Göndərilib ✓ · {new Date(doc.createdAtIso).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleCopy(`${doc.docNumber}: ${doc.itemsSummary}`)}
                            className="!min-w-0 p-1 rounded wl-btn-glass-slate text-slate-200 cursor-pointer"
                            title="Kopyala"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadReceiptAsPdf(doc)}
                            className="px-2 py-1 rounded bg-emerald-700 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Download className="w-3 h-3" /> PDF
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Bank & Wallet Transfers */}
                <div className="p-3 rounded-xl wl-cockpit-card space-y-1.5">
                  <p className="text-xs font-extrabold text-emerald-400 flex items-center gap-1.5">
                    <Landmark className="w-3.5 h-3.5" />
                    Bank & Pul Köçürmələri ({userTxs.length})
                  </p>
                  {userTxs.length === 0 ? (
                    <p className="text-[11px] text-slate-400">Bank köçürməsi qeydə alınmayıb.</p>
                  ) : (
                    userTxs.map((tx) => (
                      <div
                        key={tx.id}
                        className="p-2 rounded-lg wl-cockpit-subcard text-[11px] flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold text-white">{tx.title}</p>
                          <p className="text-slate-400">
                            {tx.bankName || tx.method.toUpperCase()}
                            {tx.cardLast4 ? ` (•••• ${tx.cardLast4})` : ''} ·{' '}
                            {new Date(tx.createdAtIso).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono font-black text-emerald-400">{tx.amount} AZN</p>
                          <p className="text-[10px] text-slate-300">
                            {tx.receiptDocNumber ? `Qaimə: ${tx.receiptDocNumber} ✓` : 'Yüklənməyib ⚠'}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* All User Chat History ("Kimlərlə nə danışıb") */}
                <div
                  data-testid="inspector-user-chats-section"
                  className="p-3 rounded-xl wl-cockpit-card space-y-1.5"
                >
                  <p className="text-xs font-extrabold text-indigo-400 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" />
                    Bütün Çat Yazışmaları · Kimlərlə nə danışıb ({canViewChats ? userChats.length : 0})
                  </p>
                  {!canViewChats ? (
                    <p className="text-[11px] text-amber-400 font-bold">
                      Çat yazışmalarını görmə icazəsi Super Admin tərəfindən bağlanıb.
                    </p>
                  ) : userChats.length === 0 ? (
                    <p className="text-[11px] text-slate-400">Bu istifadəçi üzrə çat mesajı tapılmadı.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {userChats.map((ch) => (
                        <div
                          key={ch.id}
                          className="p-2 rounded-lg wl-cockpit-subcard flex items-start justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold text-indigo-300">
                              {ch.threadLabel} · {ch.senderName} ({ch.senderRole})
                            </p>
                            <p className="text-slate-200 break-words">{ch.text}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopy(ch.text, 'Mesaj mətni kopyalandı')}
                            className="!min-w-0 p-1 rounded wl-btn-glass-slate text-slate-300 shrink-0 cursor-pointer"
                            title="Mesajı kopyala"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Jobs & Market Orders */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-xl wl-cockpit-card">
                    <p className="font-extrabold text-white">İşlər / Elanlar ({userJobs.length})</p>
                    {userJobs.length === 0 ? (
                      <p className="text-slate-400 mt-1">Hələ elan / iş yoxdur.</p>
                    ) : (
                      userJobs.slice(0, 5).map((j) => (
                        <p key={j.id} className="text-slate-400 truncate">
                          #{j.jobNumber} {j.title} ({formatJobStatusAz(j.status)})
                        </p>
                      ))
                    )}
                  </div>
                  <div className="p-2.5 rounded-xl wl-cockpit-card">
                    <p className="font-extrabold text-white">Market Sifarişləri ({userOrders.length})</p>
                    {userOrders.length === 0 ? (
                      <p className="text-slate-400 mt-1">Hələ market sifarişi yoxdur.</p>
                    ) : (
                      userOrders.slice(0, 5).map((o) => (
                        <p key={o.id} className="text-slate-400 truncate">
                          {o.storeName} · {o.totalAmount} AZN ({formatOrderStatusAz(o.status)})
                        </p>
                      ))
                    )}
                  </div>
                </div>

                {/* Split Reviews: Aldığı rəylər & Verdiyi rəylər */}
                <div
                  data-testid="inspector-reviews-split"
                  className="p-3 rounded-xl wl-cockpit-card space-y-2.5 text-[11px]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-extrabold text-amber-300">
                        Rəylər ({receivedReviews.length + givenReviews.length})
                      </p>
                      <AdminInfoHelpButton
                        testId="inspector-reviews-help-btn"
                        size="xs"
                        content={ADMIN_ACTION_HELP_META.reviewsSplit}
                      />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        data-testid="inspector-reviews-tab-all"
                        onClick={() => setReviewSplitTab('all')}
                        className={`!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer ${
                          reviewSplitTab === 'all'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                        }`}
                      >
                        Hamısı ({receivedReviews.length + givenReviews.length})
                      </button>
                      <button
                        type="button"
                        data-testid="inspector-reviews-tab-received"
                        onClick={() => setReviewSplitTab('received')}
                        className={`!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer ${
                          reviewSplitTab === 'received'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                        }`}
                      >
                        Aldığı rəylər ({receivedReviews.length})
                      </button>
                      <button
                        type="button"
                        data-testid="inspector-reviews-tab-given"
                        onClick={() => setReviewSplitTab('given')}
                        className={`!min-w-0 !min-h-6 px-2 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer ${
                          reviewSplitTab === 'given'
                            ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                        }`}
                      >
                        Verdiyi rəylər ({givenReviews.length})
                      </button>
                    </div>
                  </div>

                  <div
                    className={`grid grid-cols-1 gap-2 ${
                      reviewSplitTab === 'all' ? 'sm:grid-cols-2' : ''
                    }`}
                  >
                    {(reviewSplitTab === 'all' || reviewSplitTab === 'received') && (
                      <div
                        data-testid="inspector-reviews-received"
                        className="p-2.5 rounded-xl bg-emerald-950/20 border border-emerald-700/45 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-extrabold text-emerald-300">
                            Aldığı rəylər ({receivedReviews.length})
                          </p>
                          <span className="font-mono text-[10px] text-amber-300">
                            Orta: {avgReceivedStars} ★
                          </span>
                        </div>
                        {receivedReviews.length === 0 ? (
                          <p className="text-slate-400">Hələ aldığı rəy yoxdur.</p>
                        ) : (
                          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                            {receivedReviews.map((r) => (
                              <div
                                key={r.id}
                                className="p-2 rounded-lg wl-cockpit-subcard space-y-0.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-white truncate">
                                    Verən: {r.employerName || 'İşsahibi'}
                                  </span>
                                  <span className="font-mono text-amber-300 shrink-0">
                                    {r.stars} ★
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-400 truncate">
                                  #{r.jobNumber} · {r.jobTitle}
                                </p>
                                <p className="text-slate-200 break-words">
                                  {r.comment || 'Şərh yazılmayıb'}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {(reviewSplitTab === 'all' || reviewSplitTab === 'given') && (
                      <div
                        data-testid="inspector-reviews-given"
                        className="p-2.5 rounded-xl bg-sky-950/20 border border-sky-700/45 space-y-1.5"
                      >
                        <p className="font-extrabold text-sky-300">
                          Verdiyi rəylər ({givenReviews.length})
                        </p>
                        {givenReviews.length === 0 ? (
                          <p className="text-slate-400">Hələ başqalarına yazdığı rəy yoxdur.</p>
                        ) : (
                          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                            {givenReviews.map((r) => (
                              <div
                                key={r.id}
                                className="p-2 rounded-lg wl-cockpit-subcard space-y-0.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-white truncate">
                                    Alan: {r.workerName || 'Usta'}
                                  </span>
                                  <span className="font-mono text-amber-300 shrink-0">
                                    {r.stars} ★
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-400 truncate">
                                  #{r.jobNumber} · {r.jobTitle}
                                </p>
                                <p className="text-slate-200 break-words">
                                  {r.comment || 'Şərh yazılmayıb'}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

        {/* COURIER 360° PRIVATE INSPECTOR */}
        {target.kind === 'courier' &&
          (() => {
            const c = target.callout;
            const linkedOrder = orders.find((o) => o.id === c.linkedOrderId || o.jobId === c.linkedOrderId);
            const courierSummary = `Kuryer: ${c.courierName} | Nömrə: ${c.courierPhone || '-'} | Maşın: ${c.courierVehicleBrand || '-'} (${c.courierPlate}) | Məkan: ${c.courierCoords.lat.toFixed(4)}, ${c.courierCoords.lng.toFixed(4)}`;
            return (
              <div data-testid="inspector-courier-360" className="space-y-3 text-xs">
                <div className="p-3 rounded-xl wl-cockpit-card space-y-1.5">
                  <p>
                    <strong>Status:</strong> {formatCalloutStatusAz(c.status)} · Təhvil mərhələsi:{' '}
                    {c.handoverStage && c.handoverStage !== 'none' ? c.handoverStage : 'Başlanmayıb'}
                  </p>
                  <p><strong>Telefon:</strong> {c.courierPhone || '—'}</p>
                  <p><strong>Avtomobil / Dövlət №:</strong> {c.courierVehicleBrand || '—'} · {c.courierPlate}</p>
                  <p><strong>QR Kod:</strong> <span className="font-mono">{c.courierQrCode || '—'}</span></p>
                  <p>
                    <strong>Canlı Koordinat (Yol mövqeyi):</strong>{' '}
                    {c.courierCoords.lat.toFixed(5)}, {c.courierCoords.lng.toFixed(5)}
                  </p>
                  <p><strong>Götürdüyü Market:</strong> {c.storeName} ({c.storeAddress})</p>
                  {linkedOrder ? (
                    <>
                      <p><strong>Apardığı Mal / Yük:</strong> {linkedOrder.itemsSummary} ({linkedOrder.totalAmount} AZN)</p>
                      <p><strong>Hədəf Usta və Ünvan:</strong> {linkedOrder.workerName} → {linkedOrder.jobAddress || 'İş ünvanı'}</p>
                    </>
                  ) : (
                    <p><strong>Bağlı Sifariş:</strong> Market çağırışı (#{c.callNumber ?? c.id})</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleCopy(courierSummary, 'Kuryer məlumatları kopyalandı')}
                    className="!min-w-0 px-2.5 py-1.5 rounded-lg wl-btn-glass-slate text-slate-200 font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Kopyala
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      adminUpdateCourierCalloutStatus(c.id, 'stop', actorUid);
                      onRefresh();
                      onShowToast('Kuryer səfəri dayandırıldı');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-600 text-slate-950 font-extrabold cursor-pointer"
                  >
                    Dayandır
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      adminUpdateCourierCalloutStatus(c.id, 'delete', actorUid);
                      onRefresh();
                      onShowToast('Kuryer çağırışı silindi');
                      onClose();
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-700 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Sil
                  </button>
                </div>
              </div>
            );
          })()}

        {/* COMPANY */}
        {target.kind === 'company' && (
          <div data-testid="inspector-company-360" className="p-3 rounded-xl wl-cockpit-card space-y-1.5 text-xs">
            <p><strong>Kateqoriya:</strong> {target.entity.category}</p>
            <p><strong>VÖEN:</strong> {target.entity.voen || '—'}</p>
            <p className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-teal-400" />
              <span><strong>Ünvan:</strong> {target.entity.address}</span>
            </p>
            <p><strong>Rəhbər / Məsul:</strong> {target.entity.leaderOrManager || '—'} {target.entity.leaderFin ? `(FİN: ${target.entity.leaderFin})` : ''}</p>
            <p className="flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-sky-400" />
              <span><strong>Telefon:</strong> {target.entity.phone || '—'}</span>
            </p>
            {target.entity.email && <p><strong>E-poçt:</strong> {target.entity.email}</p>}
            {target.entity.workHours && <p><strong>İş saatları:</strong> {target.entity.workHours}</p>}
            {target.entity.specialtyOrTariff && <p><strong>Tarif / İxtisas:</strong> {target.entity.specialtyOrTariff}</p>}
            {target.entity.mapLink && (
              <a
                href={target.entity.mapLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-teal-400 font-bold"
              >
                Google Xəritə linkini aç <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}

        {/* MARKET */}
        {target.kind === 'market' &&
          (() => {
            const store = target.store;
            const storeOrders = orders.filter((o) => o.storeId === store.id);
            return (
              <div data-testid="inspector-market-360" className="space-y-3 text-xs">
                <div className="p-3 rounded-xl wl-cockpit-card space-y-1">
                  <p><strong>ID:</strong> <span className="font-mono">{store.id}</span></p>
                  <p><strong>İxtisas:</strong> {store.specialtyAz}</p>
                  <p><strong>Ünvan:</strong> {store.address}</p>
                  <p><strong>Telefon:</strong> {store.phone}</p>
                  <p><strong>İş saatları:</strong> {store.workHours}</p>
                  <p><strong>Koordinatlar:</strong> {store.coords.lat.toFixed(5)}, {store.coords.lng.toFixed(5)}</p>
                </div>
                <div className="p-3 rounded-xl wl-cockpit-card space-y-1.5">
                  <p className="font-extrabold text-white">Marketin Sifarişləri ({storeOrders.length})</p>
                  {storeOrders.length === 0 ? (
                    <p className="text-slate-400">Hələ sifariş yoxdur.</p>
                  ) : (
                    storeOrders.map((o) => (
                      <div key={o.id} className="p-2 rounded wl-cockpit-subcard">
                        <p className="font-bold text-white">{o.workerName} · {o.totalAmount} AZN ({formatOrderStatusAz(o.status)})</p>
                        <p className="text-slate-400">{o.itemsSummary}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })()}

        {/* JOB */}
        {target.kind === 'job' && (
          <div className="p-3 rounded-xl wl-cockpit-card space-y-1.5 text-xs">
            <p><strong>Elan ID / №:</strong> #{target.job.jobNumber} ({target.job.id})</p>
            <p><strong>İşsahibi:</strong> {target.job.employerName} ({target.job.employerId})</p>
            <p><strong>Dəqiq Ünvan:</strong> {target.job.exactAddressNote || 'Göstərilməyib'}</p>
            <p><strong>Qiymət:</strong> {target.job.priceNegotiable ? 'Razılaşma yolu ilə' : `${target.job.price} ${target.job.currencySymbol}`}</p>
            <p><strong>Status:</strong> {formatJobStatusAz(target.job.status)}</p>
            <p><strong>Təsdiq PIN:</strong> {target.job.handoverPin || '—'}</p>
            <p><strong>Peşə / Başlıq:</strong> {target.job.professionId} · {target.job.title}</p>
            <button
              type="button"
              onClick={() => void handleCopy(`${target.job.title} — ${target.job.exactAddressNote}`, 'Elan mətni kopyalandı')}
              className="!min-w-0 mt-1 px-2.5 py-1 rounded-lg wl-btn-glass-slate text-slate-200 font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Copy className="w-3 h-3" /> Elan mətnini kopyala
            </button>
          </div>
        )}

        {/* RECEIPT */}
        {target.kind === 'receipt' && (
          <OfficialReceiptCard
            doc={target.doc}
            variant="dark"
            expanded
            onCopied={() => onShowToast('Çek məlumatı kopyalandı')}
          />
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-9 rounded-xl wl-btn-glass-slate text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" /> Bağla
        </button>
      </div>
    </div>
  );
}
