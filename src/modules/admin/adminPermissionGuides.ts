import type { AdminPermissionsConfig } from '../../services/worklifeStore.ts';

export type PermissionTargetSection =
  | 'overview'
  | 'users'
  | 'finance'
  | 'menu'
  | 'jobs'
  | 'tasks'
  | 'system'
  | 'operators';

export interface PermissionGuideEntry {
  whatItDoes: string;
  whenEnabled: string;
  whenDisabled: string;
  example: string;
  targetLabel: string;
  targetSection: PermissionTargetSection;
  targetSystemSubTab?: 'sanctions' | 'cms' | 'letters' | 'office' | 'audit';
  borderHex: string;
}

export const ADMIN_PERMISSION_GUIDES: Record<
  keyof AdminPermissionsConfig,
  PermissionGuideEntry
> = {
  canViewFinance: {
    whatItDoes:
      'İstifadəçilərin bütün bank köçürmələrini, balans yükləmələrini, çekləri və çatışmayan qaimələri göstərir.',
    whenEnabled:
      'Açıq olduqda Maliyyə bölməsində ödənişləri təsdiq/rədd edə və problemli qaimələri bərpa edə bilərsiniz.',
    whenDisabled:
      'Bağlı olduqda Maliyyə və Qaimə məlumatları gizlədilir, əməliyyatlara müdaxilə kilidlənir.',
    example:
      'Nümunə: Sistemdə ödənişi çıxılmış, amma qaiməsi yaranmamış sifarişə "Qaiməni Yarat" vuraraq çeki bərpa etmək.',
    targetLabel: 'Maliyyə bölməsinə keç →',
    targetSection: 'finance',
    borderHex: '#10B981',
  },
  canViewCouriers: {
    whatItDoes:
      'Qeydiyyatlı, onlayn və yolda olan kuryerləri, onların canlı marşrutunu və QR təhvil mərhələlərini göstərir.',
    whenEnabled:
      'Açıq olduqda Üzvlər → Kuryerlər altında şəhər filtri, 360° marşrut baxışı və dayandırma aktiv olur.',
    whenDisabled:
      'Bağlı olduqda kuryer izləmə və çağırış siyahısı admin üçün bağlanır.',
    example:
      'Nümunə: Bakıda yolda olan kuryerin çatdırılma kartını açıb canlı koordinatlarını və QR kodunu yoxlamaq.',
    targetLabel: 'Kuryerlərə keç →',
    targetSection: 'users',
    borderHex: '#38BDF8',
  },
  canViewChats: {
    whatItDoes:
      '360° Müfəttiş pəncərəsində istifadəçi, usta və iş sahibi arasındakı yazışmaların oxunmasına icazə verir.',
    whenEnabled:
      'Açıq olduqda mübahisə zamanı tərəflərin tam söhbət axınını və vaxt qeydlərini oxuya bilərsiniz.',
    whenDisabled:
      'Bağlı olduqda 360° pəncərədə mesaj tarixçəsi məxfilik məqsədilə gizlədilir.',
    example:
      'Nümunə: Mübahisəli sifarişdə ustanın müştəri ilə razılaşdığı şərtləri 360° pəncərədən yoxlamaq.',
    targetLabel: 'Üzvlər bölməsinə keç →',
    targetSection: 'users',
    borderHex: '#A855F7',
  },
  canViewAudit: {
    whatItDoes:
      'Sistemdə baş verən bütün admin əməliyyatlarının, girişlərin və sanksiyaların kriptoqrafik audit jurnalını açır.',
    whenEnabled:
      'Açıq olduqda Sistem → Audit altında tam tarixçəni filtr edə və JSON hesabat kimi yükləyə bilərsiniz.',
    whenDisabled:
      'Bağlı olduqda Audit qeydləri və tam ixrac düyməsi deaktiv edilir.',
    example:
      'Nümunə: Hansı adminin hansı saatda sanksiya tətbiq etdiyini və ya sistem parametrini dəyişdiyini yoxlamaq.',
    targetLabel: 'Audit jurnalına keç →',
    targetSection: 'system',
    targetSystemSubTab: 'audit',
    borderHex: '#06B6D4',
  },
  canViewOperators: {
    whatItDoes:
      'Dəstək operatorlarının aktiv statusunu, cavab sayını və canlı müştəri söhbətlərini izləməyə imkan verir.',
    whenEnabled:
      'Açıq olduqda Menyu → Operatorlar vasitəsilə canlı növbəyə qoşula və müraciətləri yönləndirə bilərsiniz.',
    whenDisabled:
      'Bağlı olduqda Operatorlar mərkəzi yalnız Super Admin üçün görünür.',
    example:
      'Nümunə: Cavabsız qalan müştəri müraciətini dərhal onlayn olan başqa operatora yönləndirmək.',
    targetLabel: 'Operatorlara keç →',
    targetSection: 'operators',
    borderHex: '#FACC15',
  },
  canManageUsers: {
    whatItDoes:
      'İstifadəçilərə xəbərdarlıq göndərmək, şikayət qeyd etmək və müddətli/ömürlük ban tətbiq etmək səlahiyyətidir.',
    whenEnabled:
      'Açıq olduqda Üzvlər siyahısından və 360° pəncərədən 1 saatdan ömürlüyə qədər blok/ban tətbiq olunur.',
    whenDisabled:
      'Bağlı olduqda istifadəçi profilləri yalnız oxuma rejimində görünür, bloklama bağlanır.',
    example:
      'Nümunə: Qaydanı pozan hesabın səbəbini qeyd edib 24 saatlıq müvəqqəti ban tətbiq etmək.',
    targetLabel: 'Üzvləri idarə et →',
    targetSection: 'users',
    borderHex: '#F97316',
  },
  canDeleteUsers: {
    whatItDoes:
      'İstifadəçi qeydiyyatını sistemdən birdəfəlik silmək və hesabı uzaqlaşdırmaq üçün kritik icazədir.',
    whenEnabled:
      'Açıq olduqda 2-mərhələli təsdiq ilə saxta və ya təhlükəli hesabların qeydiyyatını tam silmək olar.',
    whenDisabled:
      'Bağlı olduqda "Sil" düyməsi deaktiv qalır və hesablar silinmədən qorunur.',
    example:
      'Nümunə: Təkrarlanan saxta profil aşkarlandıqda təsdiq zolağından keçərək qeydiyyatı silmək.',
    targetLabel: 'Üzvlər bölməsinə keç →',
    targetSection: 'users',
    borderHex: '#EF4444',
  },
  canManageJobs: {
    whatItDoes:
      'Paylaşılmış iş elanlarını redaktə etmək, uyğunsuz sözləri təmizləmək, statusunu dəyişmək və silmək imkanıdır.',
    whenEnabled:
      'Açıq olduqda Elanlar bölməsində axtarış, sürətli önizləmə və tam moderasiya aktiv işləyir.',
    whenDisabled:
      'Bağlı olduqda elanlara baxmaq mümkün olmur və moderasiya düymələri kilidlənir.',
    example:
      'Nümunə: Elan başlığındakı nalayiq ifadəni redaktə edib qiymət və ünvanı düzəldərək yadda saxlamaq.',
    targetLabel: 'Elanlara keç →',
    targetSection: 'jobs',
    borderHex: '#6366F1',
  },
  canManageOrders: {
    whatItDoes:
      'Market və material sifarişlərinin icra vəziyyətini izləmək, təsdiqləmək və ya ləğv etmək səlahiyyətidir.',
    whenEnabled:
      'Açıq olduqda Elanlar → Sifarişlər bölməsində çatdırılma və ödəniş statuslarını idarə edə bilərsiniz.',
    whenDisabled:
      'Bağlı olduqda market sifarişlərinin statusuna müdaxilə etmək olmur.',
    example:
      'Nümunə: Ləğv edilmiş və ya gecikən material sifarişinin statusunu yeniləmək.',
    targetLabel: 'Sifarişlərə keç →',
    targetSection: 'jobs',
    borderHex: '#10B981',
  },
  canManageReviews: {
    whatItDoes:
      'İş sahibləri və ustalar arasında yazılan rəy və ulduz şərhlərini yoxlamaq və uyğunsuz rəyləri idarə etməkdir.',
    whenEnabled:
      'Açıq olduqda Elanlar → Rəylər və Menyu → Mübahisələr altında aşağı reytinqli rəyləri idarə edirsiniz.',
    whenDisabled:
      'Bağlı olduqda istifadəçi rəylərinə redaktə və silmə məhdudlaşdırılır.',
    example:
      'Nümunə: Təhqiramiz şərh olan 1★ rəyi tapıb moderasiya qaydasına əsasən təmizləmək.',
    targetLabel: 'Rəylər bölməsinə keç →',
    targetSection: 'jobs',
    borderHex: '#FACC15',
  },
  canEditCompanyOffice: {
    whatItDoes:
      'WorkLife şirkətinin rəsmi ofis ünvanını və dəstək əlaqə telefonunu tətbiq daxilində yeniləmək üçündür.',
    whenEnabled:
      'Açıq olduqda Əsas və Sistem → Ofis & Ayarlar bölmələrindən rəsmi əlaqə məlumatlarını dəyişə bilərsiniz.',
    whenDisabled:
      'Bağlı olduqda şirkət əlaqə xanaları kilidlənir və dəyişdirilə bilmir.',
    example:
      'Nümunə: Baş ofis ünvanı dəyişdikdə yeni ünvan və qaynar xətti yazıb yadda saxlamaq.',
    targetLabel: 'Ofis ayarlarına keç →',
    targetSection: 'system',
    targetSystemSubTab: 'office',
    borderHex: '#38BDF8',
  },
  canManagePrices: {
    whatItDoes:
      'Xidmət komissiyası faizini, ödəniş qaydalarını və maliyyə limitlərini tənzimləməyə icazə verir.',
    whenEnabled:
      'Açıq olduqda Sistem → Limitsiz İdarəetmə altında komissiya və maliyyə limitlərini dəyişmək mümkündür.',
    whenDisabled:
      'Bağlı olduqda tarif və komissiya parametrləri sabit qalır.',
    example:
      'Nümunə: Platforma komissiyasını canlı olaraq yeniləyib dərhal önizləmədə yoxlamaq.',
    targetLabel: 'Maliyyə & Qaydalara keç →',
    targetSection: 'system',
    targetSystemSubTab: 'cms',
    borderHex: '#F59E0B',
  },
  canEditTexts: {
    whatItDoes:
      'Tətbiqdəki düymə adlarını, başlıqları və interfeys yazılarını kod yazmadan canlı dəyişmək imkanıdır.',
    whenEnabled:
      'Açıq olduqda Sistem → Limitsiz İdarəetmə → Mətnlər bölməsindən istənilən yazını dəyişib Undo edə bilərsiniz.',
    whenDisabled:
      'Bağlı olduqda mətn redaktoru bloklanır və standart Azərbaycan dili mətnləri qorunur.',
    example:
      'Nümunə: Menyu başlığını dəyişib Canlı Önizləmədə görüb ehtiyac olduqda "Geri Al" ilə qaytarmaq.',
    targetLabel: 'Mətn redaktoruna keç →',
    targetSection: 'system',
    targetSystemSubTab: 'cms',
    borderHex: '#A855F7',
  },
  canReorderSections: {
    whatItDoes:
      'İstifadəçi tətbiqinə yeni dinamik kartlar/bölmələr əlavə etmək, gizlətmək və sırasını dəyişmək icazəsidir.',
    whenEnabled:
      'Açıq olduqda Limitsiz İdarəetmə → Bloklar və Sistem Qaydalarından canlı önizləmə ilə bölmə əlavə olunur.',
    whenDisabled:
      'Bağlı olduqda proqramın bölmə strukturu sabit saxlanılır.',
    example:
      'Nümunə: Usta portalının əsas səhifəsinə "Bayram Kampaniyası" adlı yeni dinamik kart əlavə etmək.',
    targetLabel: 'Bloklar & Düzülüşə keç →',
    targetSection: 'system',
    targetSystemSubTab: 'cms',
    borderHex: '#06B6D4',
  },
  canSendExecutiveLetters: {
    whatItDoes:
      'Bütün istifadəçilərə, konkret rola və ya tək istifadəçiyə İdarə Heyəti adından rəsmi məktub/təklif göndərir.',
    whenEnabled:
      'Açıq olduqda Sistem → Məktublar bölməsindən rəsmi məktublar birbaşa Mesajlar qutusuna göndərilir.',
    whenDisabled:
      'Bağlı olduqda İdarə Heyəti adından rəsmi məktub göndərmə bağlı olur.',
    example:
      'Nümunə: Bütün ustalara yeni təhlükəsizlik tələbi barədə rəsmi İdarə Heyəti bildirişi göndərmək.',
    targetLabel: 'Məktublar bölməsinə keç →',
    targetSection: 'system',
    targetSystemSubTab: 'letters',
    borderHex: '#EC4899',
  },
};
