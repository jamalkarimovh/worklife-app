import { useRef, useState } from 'react';
import { LogOut } from 'lucide-react';
import type { PortalId } from '../../../core/countryConfig.ts';
import { useI18n } from '../../../core/locales/i18n.tsx';
import { isSafeImageUrl } from '../../../core/security.ts';
import { copyTextToClipboard } from '../../../shared/utils/clipboard.ts';
import { useAuth } from '../../auth/AuthModule.tsx';
import { AvatarActionModal } from './AvatarActionModal.tsx';
import { OwnedPortalsCard } from './OwnedPortalsCard.tsx';
import { PersonalDetailsForm } from './PersonalDetailsForm.tsx';
import { ProfileHeaderCard } from './ProfileHeaderCard.tsx';
import {
  SubscriptionCheckoutModal,
  type PendingSubscriptionTarget,
} from './SubscriptionCheckoutModal.tsx';
import { SubscriptionPlansCard } from './SubscriptionPlansCard.tsx';

interface ProfileScreenProps {
  activePortal: PortalId;
  onChangePortal: (portal: PortalId) => void;
  onShowToast?: (msg: string) => void;
}

export function ProfileScreen({
  activePortal,
  onChangePortal,
  onShowToast,
}: ProfileScreenProps) {
  const { t } = useI18n();
  const {
    account,
    contactPhone,
    whatsappPhone,
    email,
    maskedPhone,
    setSubscriptionTier,
    setMarketSubscriptionTier,
    setCourierSubscriptionTier,
    toggleOwnedPortal,
    updateProfileInfo,
    signOut,
  } = useAuth();

  const [showAvatarActionModal, setShowAvatarActionModal] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [pendingSubTier, setPendingSubTier] = useState<PendingSubscriptionTarget | null>(null);
  const pickersRef = useRef<{ openGallery: () => void; openCamera: () => void } | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  if (!account) return null;

  const notify = (msg: string) => onShowToast?.(msg);

  const handleCopyIdCode = async () => {
    const code = account.userIdCode ?? '';
    if (!code) return;
    const ok = await copyTextToClipboard(code);
    if (ok) {
      setCopiedId(true);
      notify(`ID kodunuz kopyalandı: ${code}`);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedId(false), 2000);
    } else {
      notify('Kopyalama dəstəklənmir');
    }
  };

  const applyTier = (role: 'worker' | 'market' | 'delivery', tier: 'standart' | 'pro' | 'ultra') => {
    if (role === 'worker') setSubscriptionTier(tier);
    else if (role === 'market') setMarketSubscriptionTier(tier);
    else setCourierSubscriptionTier(tier);
  };

  return (
    <div className="p-4 space-y-4">
      <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
        {t('profile.heading')}
      </h1>

      <ProfileHeaderCard
        account={account}
        activePortal={activePortal}
        maskedPhone={maskedPhone}
        email={email}
        copiedId={copiedId}
        onOpenAvatarModal={() => setShowAvatarActionModal(true)}
        onCopyIdCode={() => void handleCopyIdCode()}
      />

      <PersonalDetailsForm
        key={`${account.uid}:${account.roleProfilesSyncedAtIso ?? ''}:${account.avatarUrl ?? ''}`}
        account={account}
        activePortal={activePortal}
        contactPhone={contactPhone}
        whatsappPhone={whatsappPhone}
        email={email}
        copiedId={copiedId}
        onCopyIdCode={() => void handleCopyIdCode()}
        onShowToast={notify}
        onRegisterPickers={(p) => {
          pickersRef.current = p;
        }}
        onSave={(payload) =>
          updateProfileInfo({
            displayName: payload.displayName,
            phone: payload.phone,
            whatsapp: payload.whatsapp,
            email: payload.email,
            avatarUrl: payload.avatarUrl,
            vehicleBrand: payload.vehicleBrand,
            vehicleColor: payload.vehicleColor,
            vehiclePlate: payload.vehiclePlate,
            vehiclePhotoUrl: payload.vehiclePhotoUrl,
            marketName: payload.marketName,
            marketAddress: payload.marketAddress,
            marketHours: payload.marketHours,
          })
        }
      />

      <SubscriptionPlansCard
        account={account}
        onSelectFreeTier={(role, tier) => {
          applyTier(role, tier);
          notify('Standart paket seçildi');
        }}
        onRequestUpgrade={(target) => setPendingSubTier(target)}
      />

      <OwnedPortalsCard
        account={account}
        activePortal={activePortal}
        onChangePortal={onChangePortal}
        onToggleOwnedPortal={toggleOwnedPortal}
        onShowToast={notify}
      />

      <button
        type="button"
        onClick={signOut}
        className="w-full min-h-11 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>{t('auth.signOut')}</span>
      </button>

      {showAvatarActionModal && (
        <AvatarActionModal
          hasAvatar={isSafeImageUrl(account.avatarUrl)}
          onPickGallery={() => {
            setShowAvatarActionModal(false);
            pickersRef.current?.openGallery();
          }}
          onPickCamera={() => {
            setShowAvatarActionModal(false);
            pickersRef.current?.openCamera();
          }}
          onRemoveAvatar={() => {
            updateProfileInfo({
              displayName: account.displayName,
              phone: contactPhone,
              whatsapp: whatsappPhone,
              email,
              clearAvatar: true,
            });
            setShowAvatarActionModal(false);
            notify('Profil şəkli silindi');
          }}
          onClose={() => setShowAvatarActionModal(false)}
        />
      )}

      {pendingSubTier && (
        <SubscriptionCheckoutModal
          pending={pendingSubTier}
          userIdCode={account.userIdCode}
          onPaid={applyTier}
          onShowToast={notify}
          onClose={() => setPendingSubTier(null)}
        />
      )}
    </div>
  );
}
