import type { StaffPermissionsMap, StaffRoleId } from '../../services/store/staffRolesStore.ts';
import type { AdminHelpModalContent } from './AdminInfoHelpButton.tsx';

export type StaffRoleIconKey =
  | 'headphones'
  | 'userCheck'
  | 'megaphone'
  | 'users'
  | 'crown'
  | 'landmark'
  | 'shieldAlert'
  | 'gavel';

export interface StaffRoleHelpMeta extends AdminHelpModalContent {
  iconKey: StaffRoleIconKey;
  tagline: string;
  accentHex: string;
}

export const STAFF_ROLE_HELP_META: Record<StaffRoleId, StaffRoleHelpMeta> = {
  operator_dispatch_tech: {
    iconKey: 'headphones',
    accentHex: '#38BDF8',
    tagline: 'Canlı dəstək, kuryer yönləndirməsi və sistem nəzarəti',
    title: 'Operator & Dispetçer (Dəstək + Texniki Nəzarət)',
    badge: 'Şöbə Vəzifəsi · 1/8',
    whatItDoes:
      'Müştəri və usta müraciətlərinə canlı dəstək çatında cavab verir, yolda olan kuryer/elan axınını izləyir, server gecikməsini (ms) və texniki baxım elanını idarə edir.',
    usageExample:
      'Nümunə: Bir işsahibi kuryerin gecikdiyini yazanda Operator çatda dərhal cavab verir, Dispetçer bölməsində çağırışın statusunu yoxlayır və lazım olsa texniki xəta qeydini bağlayır.',
    whenEnabled: 'Əməkdaş canlı dəstək, dispetçer və sistem telemetriya panellərini görür.',
    whenDisabled: 'Bu roldan müvafiq icazələr bağlandıqda əməkdaş yalnız öz profilini görür.',
    extraNotes: [
      'Canlı dəstək növbəsində sürətli cavab şablonları ilə müraciətləri bağlamaq.',
      'Aktiv kuryer çağırışlarını və açıq elanları izləmək, ləğv/tamamlama etmək.',
      'Server ping, CPU/RAM yüklənməsi və texniki baxım bannerinə nəzarət.',
    ],
  },
  partner_kyc: {
    iconKey: 'userCheck',
    accentHex: '#F97316',
    tagline: 'Müştərini Tanı (KYC), VÖEN və tərəfdaş obyekt qoşulması',
    title: 'Tərəfdaşlıq & KYC Meneceri',
    badge: 'Şöbə Vəzifəsi · 2/8',
    whatItDoes:
      'Yeni usta, kuryer və tərəfdaş obyektlərin qeydiyyat sənədlərini yoxlayaraq "Təsdiqli ✓" və ya "Rədd et" qərarı verir, market və obyekt kataloquna yeni tərəfdaş əlavə edir.',
    usageExample:
      'Nümunə: Yeni tikinti marketi qeydiyyatdan keçdikdə Menecer onun VÖEN/ünvan məlumatını yoxlayır, qeyd yazaraq KYC təsdiqləyir və kataloqa obyekt kimi əlavə edir.',
    whenEnabled: 'KYC yoxlama siyahısı və Market/Şirkət tərəfdaş idarəetməsi açılır.',
    whenDisabled: 'Sənəd təsdiqi və yeni obyekt əlavə etmə düymələri gizlədilir.',
    extraNotes: [
      'KYC gözləyən istifadəçiləri süzgəcdən keçirib təsdiqləmək və ya rədd etmək.',
      'Yeni tərəfdaş şirkət və satış nöqtələrini ünvan/VÖEN ilə sistemə daxil etmək.',
      'Bütün təsdiqləri Audit jurnalında vaxt möhürü ilə qeydə almaq.',
    ],
  },
  marketing_analytics: {
    iconKey: 'megaphone',
    accentHex: '#EC4899',
    tagline: 'Statistika, PDF/JSON hesabatlar və hədəfli kampaniyalar',
    title: 'Marketinq & Analitika Meneceri',
    badge: 'Şöbə Vəzifəsi · 3/8',
    whatItDoes:
      'Şəhərlər və portallar üzrə tələbat statistikasını təhlil edir, PDF/JSON hesabatları ixrac edir, hədəfli rol/şəhər üzrə kampaniya və bildirişlər göndərir.',
    usageExample:
      'Nümunə: Gəncə şəhərindəki ustalara mövsümi elan artımı haqqında hədəfli kampaniya bildirişi göndərmək və həftəlik PDF analitik hesabat yükləmək.',
    whenEnabled: 'Analitika qrafikləri, PDF/JSON ixracı və kampaniya göndərmə modulu aktivləşir.',
    whenDisabled: 'Kütləvi bildiriş göndərmə və hesabat ixracı bağlanır.',
    extraNotes: [
      'Şəhər və xidmət kateqoriyası üzrə aktivlik nisbətlərini izləmək.',
      'Yalnız seçilmiş rola (İşsahibi, Usta, Kuryer, Market) bildiriş yaymaq.',
      'Rəhbərlik üçün PDF və JSON analitik sənədləri endirmək.',
    ],
  },
  hr_manager: {
    iconKey: 'users',
    accentHex: '#14B8A6',
    tagline: 'Şöbə heyəti, iş növbələri və icra KPI izləməsi',
    title: 'HR & Heyət Meneceri',
    badge: 'Şöbə Vəzifəsi · 4/8',
    whatItDoes:
      'Bütün şöbə əməkdaşlarının siyahısını, iş növbələrini (gündüz, axşam, gecə), aktiv/dayandırılmış statuslarını, daxili qeydlərini və icra saylarını idarə edir.',
    usageExample:
      'Nümunə: Gündüz növbəsindəki operatoru axşam (12:00–21:00) növbəsinə keçirmək, daxili HR qeydi yazmaq və aylıq icra sayını yoxlamaq.',
    whenEnabled: 'Heyət cədvəli, növbə dəyişmə və HR qeyd redaktoru görünür.',
    whenDisabled: 'Digər əməkdaşların növbə və statuslarına müdaxilə bağlanır.',
    extraNotes: [
      'Rol üzrə süzgəcdən keçirərək heyət aktivliyini və növbə balansını qorumaq.',
      'Əməkdaşın statusunu müvəqqəti dayandırmaq və ya aktivləşdirmək.',
      'Hər əməkdaş üzrə daxili HR qeydlərini yeniləmək.',
    ],
  },
  director: {
    iconKey: 'crown',
    accentHex: '#FACC15',
    tagline: 'Strateji icmal, şöbə performansı, göstəriş və audit nəzarəti',
    title: 'Direktor',
    badge: 'Şöbə Vəzifəsi · 5/8',
    whatItDoes:
      'Bütün 8 şöbənin ümumi performansını, komissiya/dövriyyə göstəricilərini, risk xətalarını və audit qeydlərini tək icmal panelində izləyir, İdarə Heyəti göstərişi göndərir.',
    usageExample:
      'Nümunə: Şöbələr üzrə icra matrisinə baxıb bütün əməkdaşlara rəsmi göstəriş məktubu göndərmək və yekun PDF icra hesabatını yükləmək.',
    whenEnabled: 'Direktor İcmalı, Maliyyə baxışı, Analitika, HR və Audit jurnalı aktiv olur.',
    whenDisabled: 'Strateji icra xülasəsi və audit axını bağlanır.',
    extraNotes: [
      'Bütün 8 şöbənin aktiv əməkdaş və icra saylarını müqayisə etmək.',
      'Rəsmi Direktor göstərişi / İdarə Heyəti məktubu yayımlamaq.',
      'Açıq riskləri, sistem xətalarını və audit jurnalını izləmək.',
    ],
  },
  finance_accounting: {
    iconKey: 'landmark',
    accentHex: '#10B981',
    tagline: 'Əməliyyat reyestri, qaimə/çek bərpası və PDF sənədlər',
    title: 'Maliyyə & Mühasibatlıq',
    badge: 'Şöbə Vəzifəsi · 6/8',
    whatItDoes:
      'Sistemdə qeydə alınan əməliyyat tarixçəsini, tərtib edilmiş və çatışmayan qaimə/çekləri nəzarətdə saxlayır, çatışmayan qaimələri bərpa edib PDF kimi endirir.',
    usageExample:
      'Nümunə: Çeki yaranmamış sifarişi axtarışla tapıb "Qaimə Yarat" düyməsi ilə bərpa etmək və rəsmi PDF sənədini yükləmək.',
    whenEnabled: 'Əməliyyat reyestri, qaimə bərpası və PDF sənəd ixracı açılır.',
    whenDisabled: 'Maliyyə reyestri və qaimə yaratma düymələri bağlanır.',
    extraNotes: [
      'Pilot rejimdə ödəniş şlüzləri bağlı saxlanılır, demo balans göstərilmir.',
      'Çatışmayan qaimə/çekləri dərhal bərpa edib auditdə qeyd etmək.',
      'Mövcud çekləri axtarmaq və PDF formatında endirmək.',
    ],
  },
  moderation_safety: {
    iconKey: 'shieldAlert',
    accentHex: '#EF4444',
    tagline: 'Elan təmizliyi, rəy nəzarəti və sanksiya/ban tətbiqi',
    title: 'Moderasiya & Təhlükəsizlik',
    badge: 'Şöbə Vəzifəsi · 7/8',
    whatItDoes:
      'Qaydalara zidd elanları və aşağı ulduzlu şikayət rəylərini yoxlayır, istifadəçiyə xəbərdarlıq və ya 24 saatlıq blok tətbiq edir, aktiv sanksiyaları qaldırır.',
    usageExample:
      'Nümunə: Saxta elan aşkarlandıqda müəllifə xəbərdarlıq göndərmək, elanı silmək və ya təkrar pozuntuda 24 saatlıq ban tətbiq etmək.',
    whenEnabled: 'Elan/rəy moderasiyası və sanksiya tətbiqi/qaldırılması açılır.',
    whenDisabled: 'Elan silmə və istifadəçi bloklama düymələri gizlədilir.',
    extraNotes: [
      'Bütün elanları axtarıb qayda pozuntusunda dərhal silmək.',
      'Aşağı ulduzlu rəyləri (1–2 ★) incələyib təhlükəsizlik tədbiri görmək.',
      'Aktiv sanksiyalar siyahısından blokları nəzarətli şəkildə qaldırmaq.',
    ],
  },
  dispute_legal: {
    iconKey: 'gavel',
    accentHex: '#A855F7',
    tagline: 'Mübahisə həlli, hüquqi qərarlar və arbitraj arxivi',
    title: 'Mübahisə & Hüquq (Arbitraj)',
    badge: 'Şöbə Vəzifəsi · 8/8',
    whatItDoes:
      'İşsahibi, usta və kuryer arasındakı mübahisələri, ləğv edilmiş işləri və aşağı reytinq şikayətlərini rəsmi arbitraj qərarı ilə bağlayır.',
    usageExample:
      'Nümunə: Tamamlanmamış iş üzrə tərəflərin şikayətini oxuyub "İşsahibi xeyrinə", "Usta xeyrinə" və ya "Qarşılıqlı razılaşma" qərarı çıxarmaq.',
    whenEnabled: 'Arbitraj qərar paneli, aşağı rəylər, moderasiya və audit baxışı açılır.',
    whenDisabled: 'Hüquqi qərar qeydiyyatı və mübahisə arxivi bağlanır.',
    extraNotes: [
      'Hər mübahisə üzrə qərar növünü və rəsmi əsaslandırmanı qeydə almaq.',
      'İşsahibi və usta arasındakı aşağı rəyləri obyektiv yoxlamaq.',
      'Bütün qərarların dəyişdirilməz Audit jurnalında izini saxlamaq.',
    ],
  },
  security_cyber: {
    iconKey: 'shieldAlert',
    accentHex: '#22D3EE',
    tagline: 'SOC, kiber hücum müdafiəsi, IP blok, audit və Admin canlı nəzarəti',
    title: 'Təhlükəsizlik & Kiber Müdafiə Mütəxəssisi (SOC)',
    badge: 'Şöbə Vəzifəsi · 9/9',
    whatItDoes:
      'Admin sistem göstəricilərini (spidometrlər, topologiya, xəritə), kiber hücum və təhdidləri, IP bloklarını, kriptoqrafik audit zəncirini və fövqəladə kilidi idarə edir.',
    usageExample:
      'Nümunə: Şübhəli IP-dən brute-force cəhdi olduqda hadisə yaradılır, IP bloklanır, audit zənciri yoxlanılır və lazım olsa Fövqəladə Kilid aktivləşdirilir.',
    whenEnabled: 'SOC mərkəzi, Admin Əsas telemetriya keçidi, IP blok və Audit zəncir təmiri açılır.',
    whenDisabled: 'Kiber müdafiə və fövqəladə kilid idarəetməsi bağlanır.',
    extraNotes: [
      'Admin Əsas bölməsi ilə birbaşa keçid və canlı spidometr/topologiya izləməsi.',
      'Kiber hücum/təhdid (SIEM) siyahısı, Firewall/XSS/Rate-limit nəzarəti.',
      'SHA-256 audit zənciri yoxlaması, təmiri və Təhlükəsizlik Arxivinə sinxronizasiya.',
    ],
  },
};

export const STAFF_PERMISSION_HELP_META: Record<
  keyof StaffPermissionsMap,
  AdminHelpModalContent
> = {
  viewOverviewKpis: {
    title: 'Əsas KPI və Sayğaclar',
    badge: 'İcazə · Əməliyyat',
    accentHex: '#38BDF8',
    whatItDoes:
      'Portalın yuxarı hissəsində vəzifəyə uyğun 4 canlı sayğacı (məs: aktiv istifadəçi, açıq elan, çağırış, risk) göstərir.',
    whenEnabled: 'Əməkdaş daxil olanda dərhal ümumi əməliyyat vəziyyətini rəqəmlərlə görür.',
    whenDisabled: 'Yuxarı KPI zolağı gizlədilir və əməkdaş yalnız təyin olunmuş iş bölmələrini görür.',
    usageExample:
      'Nümunə: Operatorun səhər növbəsinə başlayarkən neçə aktiv elan və kuryer çağırışı olduğunu bir baxışda görməsi.',
  },
  viewLiveSupportChats: {
    title: 'Canlı Dəstək Çatlarına Baxış',
    badge: 'İcazə · Əməliyyat',
    accentHex: '#38BDF8',
    whatItDoes:
      'İstifadəçi, usta və marketlərdən gələn canlı dəstək müraciət axınını oxumağa icazə verir.',
    whenEnabled: '"Canlı Dəstək" bölməsi açılır və bütün müraciət tarixçəsi görünür.',
    whenDisabled: 'Canlı dəstək müraciətləri gizlədilir, əməkdaş çatları oxuya bilmir.',
    usageExample:
      'Nümunə: Yeni təcrübəçi operatorun əvvəlcə yalnız müraciətləri oxuyub öyrənməsi üçün açılır.',
  },
  replySupportChats: {
    title: 'Dəstək Müraciətinə Cavab',
    badge: 'İcazə · Əməliyyat',
    accentHex: '#0EA5E9',
    whatItDoes:
      'Canlı dəstək çatında istifadəçilərə mesaj yazmağa və hazır cavab şablonlarını göndərməyə icazə verir.',
    whenEnabled: 'Yazı xanası, sürətli şablonlar və "Göndər" düyməsi aktiv olur.',
    whenDisabled: 'Əməkdaş çatları yalnız oxuya bilir, cavab göndərə bilmir.',
    usageExample:
      'Nümunə: İşsahibinə "Kuryeriniz yola çıxdı" cavabını sürətli şablonla göndərmək.',
  },
  dispatchCouriersWorkers: {
    title: 'Kuryer & Usta Dispetçer Nəzarəti',
    badge: 'İcazə · Əməliyyat',
    accentHex: '#06B6D4',
    whatItDoes:
      'Aktiv kuryer çağırışlarını və açıq iş elanlarını canlı izləməyə, statuslarını tamamlamağa və ya dayandırmağa imkan verir.',
    whenEnabled: '"Dispetçer & Marşrut" paneli və çağırış idarə düymələri aktiv olur.',
    whenDisabled: 'Kuryer yönləndirmə və status dəyişmə imkanları bağlanır.',
    usageExample:
      'Nümunə: Ünvan təhvili bitmiş kuryer çağırışını dispetçer panelindən "Tamamla / Saxla" edərək növbədən çıxarmaq.',
  },
  viewSystemTelemetryErrors: {
    title: 'Server Ping (ms) & Xəta Jurnalı',
    badge: 'İcazə · Sistem',
    accentHex: '#0EA5E9',
    whatItDoes:
      'Sistemin cavab gecikməsini (ms), CPU/RAM yükünü və həll edilməmiş texniki xətalar jurnalını göstərir.',
    whenEnabled: '"Sistem & Xətalar" bölməsi açılır və xətaları "Həll et" düyməsi ilə bağlamaq olur.',
    whenDisabled: 'Server telemetriyası və xəta qeydləri əməkdaşdan gizlədilir.',
    usageExample:
      'Nümunə: İstifadəçilər xəta bildirdikdə ping dəyərini yoxlamaq və həll edilmiş xəta qeydini təmizləmək.',
  },
  toggleMaintenanceMode: {
    title: 'Texniki Baxım Rejimi İdarəsi',
    badge: 'İcazə · Kritik',
    accentHex: '#FACC15',
    whatItDoes:
      'Tətbiqdə bütün istifadəçilər üçün texniki baxım xəbərdarlıq zolağını açıb-bağlamağa imkan verir.',
    whenEnabled: '"Aktiv Et / Söndür" düyməsi və elan mətni redaktoru açılır.',
    whenDisabled: 'Texniki baxım rejimini yalnız Admin/Super Admin dəyişə bilər.',
    usageExample:
      'Nümunə: Qısa yenilənmə zamanı "Sistemdə texniki yoxlama aparılır" elanını aktivləşdirmək.',
  },
  viewUsersDirectory: {
    title: 'İstifadəçi Kataloqu & Profillər',
    badge: 'İcazə · İstifadəçilər',
    accentHex: '#38BDF8',
    whatItDoes:
      'Qeydiyyatlı işsahibi, usta, market və kuryer profillərinin əsas siyahısını oxumağa icazə verir.',
    whenEnabled: 'Əməkdaş KYC, Analitika və Tərəfdaş bölmələrində istifadəçi məlumatlarını görə bilir.',
    whenDisabled: 'İstifadəçi siyahısı və profil detalları gizlədilir.',
    usageExample:
      'Nümunə: Şəhər üzrə neçə ustanın və kuryerin aktiv qeydiyyatda olduğunu görmək.',
  },
  verifyKycDocuments: {
    title: 'KYC Sənəd & VÖEN Verifikasiyası',
    badge: 'İcazə · Yoxlama',
    accentHex: '#F97316',
    whatItDoes:
      'İstifadəçi və tərəfdaşların etibarlılıq yoxlamasını (Müştərini Tanı / KYC) aparıb "Təsdiqli ✓" və ya "Rədd et" statusu verməyə imkan verir.',
    whenEnabled: '"KYC Yoxlama" bölməsində təsdiq, rədd və gözləmə düymələri aktiv olur.',
    whenDisabled: 'İstifadəçilərin təsdiq statusunu dəyişmək bağlanır.',
    usageExample:
      'Nümunə: Sənədləri tam olan ustanı "Təsdiqli ✓" etmək və ya natamam sənədli profili qeydlə rədd etmək.',
  },
  manageMarketsCompanies: {
    title: 'Market, Satış Nöqtəsi & Şirkətlər',
    badge: 'İcazə · Tərəfdaşlar',
    accentHex: '#F59E0B',
    whatItDoes:
      'Tikinti marketlərini, şirkət/obyekt kataloqunu idarə etməyə və yeni tərəfdaş obyektləri əlavə etməyə imkan verir.',
    whenEnabled: '"Market & Şirkət" bölməsində əlavə etmə və silmə əməliyyatları açılır.',
    whenDisabled: 'Tərəfdaş kataloqu yalnız bağlı qalır, dəyişiklik edilmir.',
    usageExample:
      'Nümunə: Yeni tərəfdaş inşaat obyektinin adı, VÖEN və ünvanını sistemə əlavə etmək.',
  },
  viewAnalyticsReports: {
    title: 'Tələb & Böyümə Analitikası',
    badge: 'İcazə · Analitika',
    accentHex: '#EC4899',
    whatItDoes:
      'Şəhər/portal paylanması, tamamlanmış/ləğv edilmiş elan sayı və orta reytinq göstəricilərini göstərir.',
    whenEnabled: '"Analitika & PDF" bölməsi açılır və müqayisəli statistikalar görünür.',
    whenDisabled: 'Böyümə və tələbat hesabatları gizlədilir.',
    usageExample:
      'Nümunə: Hansı şəhərdə daha çox usta tələbi olduğunu müəyyən edib həmin bölgədə reklam etmək.',
  },
  sendMarketingCampaigns: {
    title: 'Kampaniya & Bildiriş Göndərmə',
    badge: 'İcazə · Marketinq',
    accentHex: '#D946EF',
    whatItDoes:
      'Seçilmiş rola (İşsahibi, Usta, Kuryer, Market) və ya şəhərə rəsmi kampaniya bildirişi yaymağa imkan verir.',
    whenEnabled: '"Kampaniyalar" forması və "Kampaniyanı Göndər" düyməsi aktiv olur.',
    whenDisabled: 'İstifadəçilərə kütləvi kampaniya bildirişi göndərmək bağlanır.',
    usageExample:
      'Nümunə: Bakıdakı bütün ustalara yeni material sifariş imkanları barədə bildiriş yaymaq.',
  },
  exportPdfReports: {
    title: 'PDF & JSON Hesabat İxracı',
    badge: 'İcazə · Hesabat',
    accentHex: '#10B981',
    whatItDoes:
      'Analitik, maliyyə və rəhbərlik hesabatlarını PDF və JSON faylı kimi kompüterə yükləməyə icazə verir.',
    whenEnabled: '"PDF İxrac" və "JSON İxrac" düymələri aktivləşir.',
    whenDisabled: 'Məlumat təhlükəsizliyi üçün fayl endirmə düymələri gizlədilir.',
    usageExample:
      'Nümunə: Aylıq iclas üçün gündəlik əməliyyat hesabatını PDF formatında endirib paylaşmaq.',
  },
  viewFinanceTransfers: {
    title: 'Maliyyə, Əməliyyat & Çek Tarixçəsi',
    badge: 'İcazə · Maliyyə',
    accentHex: '#10B981',
    whatItDoes:
      'Əməliyyat reyestrini, rəsmi çekləri və çatışmayan qaimə diaqnostikasını görməyə imkan verir.',
    whenEnabled: '"Maliyyə & Çeklər" bölməsi açılır və əməliyyat sənədləri axtarıla bilir.',
    whenDisabled: 'Maliyyə və qaimə məlumatları əməkdaş üçün tam bağlanır.',
    usageExample:
      'Nümunə: Bir sifarişin rəsmi çekinin sistemdə yaradılıb-yaradılmadığını yoxlamaq.',
  },
  reissueReceipts: {
    title: 'Çatışmayan Qaimə & Çek Bərpası',
    badge: 'İcazə · Maliyyə',
    accentHex: '#10B981',
    whatItDoes:
      'Texniki səbəbdən yaranmamış və ya çatışmayan qaimə/çekləri yenidən yaratmağa icazə verir.',
    whenEnabled: '"Qaimə Yarat" düyməsi aktiv olur və bərpa olunan sənəd istifadəçiyə göndərilir.',
    whenDisabled: 'Maliyyə bölməsi yalnız oxuma rejimində qalır, qaimə yaradılmır.',
    usageExample:
      'Nümunə: Xəta səbəbindən çeki olmayan sifariş üçün "Qaimə Yarat" vuraraq sənədi bərpa etmək.',
  },
  moderateJobsReviews: {
    title: 'Elan & Rəy Moderasiyası',
    badge: 'İcazə · Təhlükəsizlik',
    accentHex: '#EF4444',
    whatItDoes:
      'Qaydalara zidd elanları silməyə və şikayət olunan aşağı ulduzlu rəyləri nəzarətdə saxlamağa imkan verir.',
    whenEnabled: '"Elan & Moderasiya" bölməsi və elan silmə düyməsi açılır.',
    whenDisabled: 'Elanları silmək və ya redaktə etmək bağlanır.',
    usageExample:
      'Nümunə: Təkrar paylaşılmış və ya yanlış məlumatlı elanı dərhal moderasiya ilə silmək.',
  },
  applyUserSanctions: {
    title: 'Xəbərdarlıq, Blok & Ban Sanksiyası',
    badge: 'İcazə · Kritik',
    accentHex: '#EF4444',
    whatItDoes:
      'Qayda pozan istifadəçilərə rəsmi xəbərdarlıq göndərməyə, 24 saatlıq blok tətbiq etməyə və sanksiyanı qaldırmağa icazə verir.',
    whenEnabled: 'Moderasiya panelində "Xəbərdarlıq", "24s Ban" və "Qaldır" düymələri aktiv olur.',
    whenDisabled: 'İstifadəçi hesablarına heç bir məhdudiyyət qoyula bilmir.',
    usageExample:
      'Nümunə: Qayda pozan hesaba əvvəlcə xəbərdarlıq vermək, təkrarlandıqda 24 saatlıq blok tətbiq etmək.',
  },
  resolveDisputesArbitration: {
    title: 'Mübahisə & Arbitraj Həlli',
    badge: 'İcazə · Hüquq',
    accentHex: '#A855F7',
    whatItDoes:
      'İşsahibi, usta və kuryer arasındakı şikayətlər üzrə rəsmi arbitraj qərarı çıxarmağa və arxivləməyə icazə verir.',
    whenEnabled: '"Mübahisə & Arbitraj" paneli və qərar vermə forması aktivləşir.',
    whenDisabled: 'Hüquqi qərar çıxarmaq və şikayət bağlamaq kilidlənir.',
    usageExample:
      'Nümunə: İki tərəf arasındakı mübahisəni araşdırıb "Qarşılıqlı razılaşma" qərarı ilə sistemdə bağlamaq.',
  },
  manageStaffShiftsHr: {
    title: 'HR Növbə & Heyət Performansı',
    badge: 'İcazə · HR',
    accentHex: '#14B8A6',
    whatItDoes:
      'Şöbə əməkdaşlarının növbə qrafikini, statusunu, daxili HR qeydlərini və icra saylarını idarə etməyə imkan verir.',
    whenEnabled: '"HR & Növbələr" panelində növbə seçici, qeyd və status düymələri aktiv olur.',
    whenDisabled: 'Heyət cədvəli və növbə dəyişmə imkanları gizlədilir.',
    usageExample:
      'Nümunə: İş qrafiki dəyişən əməkdaşın növbəsini 09:00–18:00-dan 12:00–21:00-a keçirmək.',
    extraNotes: [
      'Ştat cədvəli, ƏMAS müqavilələri və HR əmrlərini idarə etmək.',
      '2026 AR Vergi / DSMF əməkhaqqı hesablayıcısı və CSV ixracı.',
      'Davamiyyət, 21 günlük əsas və 14 günlük atalıq məzuniyyəti təsdiqləri.',
      'ATS, Onboarding, Offboarding, NDA/SƏTƏM və KPI/Təlim analitikası.',
    ],
  },
  viewExecutiveSummary: {
    title: 'Direktor İcra Xülasəsi',
    badge: 'İcazə · Rəhbərlik',
    accentHex: '#FACC15',
    whatItDoes:
      'Bütün 8 şöbənin yekun göstəricilərini, risk sayını və rəhbərlik göstərişi göndərmə alətini açır.',
    whenEnabled: '"Direktor İcmalı" və şöbə müqayisə matrisi aktiv olur.',
    whenDisabled: 'Strateji icra xülasəsi yalnız Admin/Super Admin üçün görünür.',
    usageExample:
      'Nümunə: Direktorun həftəlik olaraq bütün şöbələrin icra performansını yoxlayıb tapşırıq göndərməsi.',
  },
  viewAuditLogs: {
    title: 'Audit & Hərəkət Tarixçəsi',
    badge: 'İcazə · Təhlükəsizlik',
    accentHex: '#06B6D4',
    whatItDoes:
      'Sistemdə edilən bütün əməliyyatların dəyişdirilməz (SHA-256) audit jurnalını oxumağa imkan verir.',
    whenEnabled: 'Direktor və Hüquq panellərində son audit qeydləri canlı göstərilir.',
    whenDisabled: 'Sistem tarixçəsi və kriptoqrafik izlər gizlədilir.',
    usageExample:
      'Nümunə: Hansı əməkdaşın nə vaxt sanksiya və ya KYC təsdiqi verdiyini dəqiq yoxlamaq.',
  },
  manageCyberSecuritySoc: {
    title: 'Kiber Təhlükəsizlik & SOC Müdafiəsi',
    badge: 'İcazə · Kritik',
    accentHex: '#22D3EE',
    whatItDoes:
      'Kiber hücum monitorinqi, IP blok siyahısı, audit zəncirinin yoxlanışı/təmiri və fövqəladə kilid rejimini idarə etməyə icazə verir.',
    whenEnabled: 'SOC paneli, təhdid siyasəti, IP bloklama və Fövqəladə Kilid düymələri aktiv olur.',
    whenDisabled: 'Kiber müdafiə əməliyyatları yalnız Super Admin üçün görünür.',
    usageExample:
      'Nümunə: Şübhəli IP-ni bloklayıb SOC hadisəsini bağlayaraq Arxivə göndərmək.',
  },
};

export const STAFF_MODULE_HELP_META: Record<string, AdminHelpModalContent> = {
  support_chats: {
    title: 'Canlı Dəstək Modulu',
    badge: 'Portal Bölməsi',
    accentHex: '#38BDF8',
    whatItDoes: 'İstifadəçi və ustaların yazışmalarına canlı cavab vermək üçün mərkəzi çat növbəsidir.',
    usageExample: 'Nümunə: Gələn müraciətə hazır şablonla və ya fərdi cavabla reaksiya vermək.',
  },
  dispatch: {
    title: 'Dispetçer & Marşrut Modulu',
    badge: 'Portal Bölməsi',
    accentHex: '#06B6D4',
    whatItDoes: 'Aktiv kuryer çağırışlarını və açıq elanları canlı izləyib idarə etməyə imkan verir.',
    usageExample: 'Nümunə: Tamamlanan və ya ləğv edilməli çağırışı dərhal siyahıdan yeniləmək.',
  },
  telemetry: {
    title: 'Sistem & Xətalar Modulu',
    badge: 'Portal Bölməsi',
    accentHex: '#0EA5E9',
    whatItDoes: 'Ping, CPU, RAM göstəriciləri, xəta jurnalı və texniki baxım elanını idarə edir.',
    usageExample: 'Nümunə: Sistemdə xəta yarandıqda "Həll et" vurub xəta jurnalını təmizləmək.',
  },
  kyc: {
    title: 'KYC Yoxlama Modulu',
    badge: 'Portal Bölməsi',
    accentHex: '#F97316',
    whatItDoes: 'İstifadəçilərin etibarlılığını yoxlayaraq "Təsdiqli ✓", "Rədd et" və ya "Gözləyir" statusu verir.',
    usageExample: 'Nümunə: Sənədləri qaydasında olan ustanı qeyd yazaraq təsdiqləmək.',
  },
  partners: {
    title: 'Market & Şirkət Modulu',
    badge: 'Portal Bölməsi',
    accentHex: '#F59E0B',
    whatItDoes: 'Tərəfdaş market, şirkət və obyektlərin siyahısını idarə etməyə və yenilərini əlavə etməyə imkan verir.',
    usageExample: 'Nümunə: Yeni tikinti obyektini VÖEN və ünvanı ilə kataloqa daxil etmək.',
  },
  analytics: {
    title: 'Analitika & PDF Modulu',
    badge: 'Portal Bölməsi',
    accentHex: '#EC4899',
    whatItDoes: 'Şəhərlər/portallar üzrə statistikanı göstərir və PDF/JSON hesabat ixracını təmin edir.',
    usageExample: 'Nümunə: Aylıq icra hesabatını bir kliklə PDF faylı kimi yükləmək.',
  },
  campaigns: {
    title: 'Kampaniyalar Modulu',
    badge: 'Portal Bölməsi',
    accentHex: '#D946EF',
    whatItDoes: 'Seçilmiş istifadəçi qrupuna və ya şəhərə rəsmi bildiriş/kampaniya göndərmək üçündür.',
    usageExample: 'Nümunə: Yalnız Bakıdakı kuryerlərə yeni kampaniya məlumatını yaymaq.',
  },
  finance: {
    title: 'Maliyyə & Çeklər Modulu',
    badge: 'Portal Bölməsi',
    accentHex: '#10B981',
    whatItDoes: 'Əməliyyat reyestri, rəsmi çeklər və çatışmayan qaimələrin bərpası üçün nəzərdə tutulub.',
    usageExample: 'Nümunə: Çatışmayan qaiməni bərpa edib PDF formatında istifadəçiyə göndərmək.',
  },
  moderation: {
    title: 'Elan & Moderasiya Modulu',
    badge: 'Portal Bölməsi',
    accentHex: '#EF4444',
    whatItDoes: 'Elanları, aşağı rəyləri və aktiv sanksiyaları nəzarətdə saxlayıb təmizləyir.',
    usageExample: 'Nümunə: Qaydaya zidd elanı silib müəllifə xəbərdarlıq və ya 24 saatlıq ban vermək.',
  },
  disputes: {
    title: 'Mübahisə & Arbitraj Modulu',
    badge: 'Portal Bölməsi',
    accentHex: '#A855F7',
    whatItDoes: 'Tərəflər arasındakı şikayətləri rəsmi hüquqi qərarla sənədləşdirib bağlayır.',
    usageExample: 'Nümunə: Aşağı reytinq şikayətini araşdırıb "Usta xeyrinə" və ya "Razılaşma" qərarı vermək.',
  },
  hr: {
    title: 'HR & Növbələr Modulu',
    badge: 'Portal Bölməsi',
    accentHex: '#14B8A6',
    whatItDoes: 'Şöbə əməkdaşlarının iş növbələrini, statusunu və daxili HR qeydlərini idarə edir.',
    usageExample: 'Nümunə: Əməkdaşın növbə saatlarını yeniləyib icra qeydi əlavə etmək.',
  },
  executive: {
    title: 'Direktor İcmalı Modulu',
    badge: 'Portal Bölməsi',
    accentHex: '#FACC15',
    whatItDoes: 'Bütün 9 şöbənin performans matrisini, audit jurnalını və rəhbərlik göstəriş panelini birləşdirir.',
    usageExample: 'Nümunə: Bütün heyətə rəsmi göstəriş məktubu yayıb icra PDF-ni endirmək.',
  },
  security_soc: {
    title: 'Kiber Təhlükəsizlik (SOC) Modulu',
    badge: 'Portal Bölməsi',
    accentHex: '#22D3EE',
    whatItDoes: 'Admin sistem göstəriciləri, kiber təhdid monitorinqi, IP blok, audit zəncir təmiri və fövqəladə kilid idarəsini birləşdirir.',
    usageExample: 'Nümunə: Təhlükəli IP-ni bloklayıb hesabatı JSON/CSV kimi ixrac etmək.',
  },
};

export const ADMIN_ACTION_HELP_META = {
  addStaff: {
    title: '+ Yeni Əməkdaş Düyməsi',
    badge: 'Düymə İzahı',
    accentHex: '#10B981',
    whatItDoes:
      'Seçilmiş vəzifə altında yeni əməkdaş hesabı yaradır. Bir vəzifədə eyni vaxtda istənilən sayda insan ola bilər.',
    usageExample:
      'Nümunə: "Operator & Dispetçer" roluna 2-ci və 3-cü növbə operatorlarını ayrıca login/parol ilə əlavə etmək.',
  },
  previewPortal: {
    title: 'Portalını Canlı Önizlə',
    badge: 'Düymə İzahı',
    accentHex: '#38BDF8',
    whatItDoes:
      'Seçilmiş vəzifə sahibinin və ya yeni qurduğunuz icazələrin ekranını əməkdaşın öz gözü ilə canlı açır.',
    usageExample:
      'Nümunə: Bir icazəni bağladıqdan sonra həmin bölmənin əməkdaşdan doğrudan da gizləndiyini yoxlamaq.',
  },
  statusToggle: {
    title: 'Aktiv / Dayandırılıb Statusu',
    badge: 'Düymə İzahı',
    accentHex: '#10B981',
    whatItDoes:
      'Əməkdaşın sistemə girişini müvəqqəti olaraq bağlayır və ya yenidən açır — hesabı və tarixçəni silmədən.',
    whenEnabled: 'Əməkdaş öz login və parolu ilə portala daxil ola bilir.',
    whenDisabled: 'Giriş bloklanır, lakin bütün keçmiş əməliyyat qeydləri qorunur.',
    usageExample:
      'Nümunə: Məzuniyyətə çıxan və ya işdən ayrılan əməkdaşın girişini dərhal "Dayandırılıb" etmək.',
  },
  applyRoleTemplate: {
    title: 'Rol Standartını Tətbiq Et',
    badge: 'Düymə İzahı',
    accentHex: '#FACC15',
    whatItDoes:
      'Seçilmiş vəzifənin bütün 20 icazəsini və bölmə sırasını tövsiyə olunan rəsmi standarta qaytarır.',
    usageExample:
      'Nümunə: Əllə dəyişdiyiniz icazələri sıfırlayıb "Direktor" və ya "KYC Meneceri" standartını yükləmək.',
  },
  presetAllOn: {
    title: 'Hamısını Aç',
    badge: 'Düymə İzahı',
    accentHex: '#10B981',
    whatItDoes:
      'Bütün 20 qranulyar səlahiyyəti bir kliklə aktiv edir. Yalnız yüksək etibarlı rəhbər rollar üçün tövsiyə olunur.',
    usageExample: 'Nümunə: Müvəqqəti əvəzləmə zamanı Direktor müavininə bütün bölmələri açmaq.',
  },
  presetAllOff: {
    title: 'Hamısını Bağla',
    badge: 'Düymə İzahı',
    accentHex: '#EF4444',
    whatItDoes:
      'Bütün 20 icazəni bir kliklə bağlayır ki, əməkdaşa yalnız seçdiyiniz 1–2 xüsusi bölməni verəsiniz.',
    usageExample: 'Nümunə: "Hamısını Bağla" vurub sonra yalnız "Canlı Dəstək" icazəsini aktiv etmək.',
  },
  saveStaff: {
    title: 'Yadda Saxla & Tətbiq Et',
    badge: 'Düymə İzahı',
    accentHex: '#10B981',
    whatItDoes:
      'Ad, login, parol, növbə, 20 icazə və bölmə sırasındakı bütün dəyişiklikləri yaddaşa və Audit jurnalına yazır.',
    usageExample: 'Nümunə: İcazələri tənzimlədikdən sonra dəyişikliklərin qüvvəyə minməsi üçün vurun.',
  },
  deleteStaff: {
    title: 'Əməkdaş Hesabını Sil',
    badge: 'Düymə İzahı',
    accentHex: '#EF4444',
    whatItDoes:
      'Admin tərəfindən sonradan yaradılmış əməkdaş hesabını 2-mərhələli təsdiq ilə sistemdən silir.',
    usageExample: 'Nümunə: Test məqsədilə yaradılan əlavə operator hesabını sistemdən təmizləmək.',
  },
  moveOrder: {
    title: 'Bölmə Sırasını Dəyiş',
    badge: 'Düymə İzahı',
    accentHex: '#38BDF8',
    whatItDoes:
      'Əməkdaşın öz portalındakı bölmələrin yuxarıdan-aşağıya və soldan-sağa düzülüş sırasını dəyişir.',
    usageExample: 'Nümunə: "Dispetçer & Marşrut" bölməsini əməkdaş üçün ən birinci sıraya qaldırmaq.',
  },
  toggleVisibility: {
    title: 'Görünür / Gizli',
    badge: 'Düymə İzahı',
    accentHex: '#A855F7',
    whatItDoes:
      'İcazəni ləğv etmədən seçilmiş bölməni əməkdaşın menyusundan müvəqqəti gizlədir və ya göstərir.',
    usageExample: 'Nümunə: İş yükünü azaltmaq üçün müəyyən bölməni menyudan müvəqqəti gizlətmək.',
  },
  refresh: {
    title: 'Məlumatları Yenilə',
    badge: 'Düymə İzahı',
    accentHex: '#10B981',
    whatItDoes: 'Paneldəki canlı elan, çağırış, mesaj və audit məlumatlarını dərhal yenidən oxuyur.',
    usageExample: 'Nümunə: Yeni göndərilən sifarişi və ya dəstək mesajını anında ekranda görmək.',
  },
  signOut: {
    title: 'Çıxış Düyməsi',
    badge: 'Düymə İzahı',
    accentHex: '#EF4444',
    whatItDoes: 'Hazırkı şöbə sessiyasını təhlükəsiz bağlayaraq giriş ekranına qaytarır.',
    usageExample: 'Nümunə: Növbə bitdikdə hesabı bağlayıb növbəti əməkdaşın girişinə şərait yaratmaq.',
  },
  closeSection: {
    title: 'Bağla (X)',
    badge: 'Düymə İzahı',
    accentHex: '#EF4444',
    whatItDoes: 'Açılmış bölməni, alt paneli və ya pəncərəni bağlayaraq əvvəlki əsas ekrana qaytarır.',
    usageExample: 'Nümunə: Ön izləmə və ya detal pəncərəsini bitirdikdən sonra sağ üst X ilə bağlamaq.',
  },
  reviewsSplit: {
    title: 'Verdiyi və Aldığı Rəylər',
    badge: 'Bölmə İzahı',
    accentHex: '#FACC15',
    whatItDoes:
      'İstifadəçinin usta kimi aldığı rəyləri ("Aldığı rəylər") və işsahibi kimi başqalarına yazdığı rəyləri ("Verdiyi rəylər") ayrı-ayrı göstərir.',
    usageExample:
      'Nümunə: Mübahisə zamanı istifadəçinin həm müştərilərdən aldığı qiymətləri, həm də ustalara yazdığı şərhləri qarışdırmadan yoxlamaq.',
  },
  exportPdf: {
    title: 'PDF Hesabat İxracı',
    badge: 'Düymə İzahı',
    accentHex: '#10B981',
    whatItDoes: 'Cari göstəricilər əsasında rəsmi PDF hesabat sənədi yaradaraq kompüterə endirir.',
    usageExample: 'Nümunə: İclas və ya arxiv üçün günlük əməliyyat xülasəsini PDF kimi saxlamaq.',
  },
  exportJson: {
    title: 'JSON Məlumat İxracı',
    badge: 'Düymə İzahı',
    accentHex: '#38BDF8',
    whatItDoes: 'Analitika və audit məlumatlarını texniki təhlil üçün strukturlaşdırılmış JSON faylı kimi yükləyir.',
    usageExample: 'Nümunə: Rəhbərlik hesabatını xarici analitik cədvələ köçürmək üçün endirmək.',
  },
  executiveDirective: {
    title: 'Direktor Göstərişi Göndər',
    badge: 'Düymə İzahı',
    accentHex: '#FACC15',
    whatItDoes: 'Seçilmiş hədəf qrupa rəsmi İdarə Heyəti / Direktor məktubu və tapşırığı göndərir.',
    usageExample: 'Nümunə: Bütün istifadəçilərə və ya ustalara rəsmi elan/təlimat yayımlamaq.',
  },
  roleSidebar: {
    title: '8 Şöbə Vəzifəsi Siyahısı',
    badge: 'Panel İzahı',
    accentHex: '#FACC15',
    whatItDoes:
      'Admin və Super Admindən əlavə bütün 8 şöbə vəzifəsini soldan yuxarı-aşağı sıralayır. Hər vəzifə altında bir və ya bir neçə əməkdaş yaradıla bilər.',
    usageExample:
      'Nümunə: Soldan "Maliyyə & Mühasibatlıq" seçib sağ tərəfdə onun icazələrini, bölmələrini və əməkdaşlarını idarə etmək.',
  },
} as const satisfies Record<string, AdminHelpModalContent>;
