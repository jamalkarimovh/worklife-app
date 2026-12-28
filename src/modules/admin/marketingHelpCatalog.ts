import type { AdminHelpModalContent } from './AdminInfoHelpButton.tsx';

export type MarketingHelpKey =
  | 'mkt_sidebar_profile'
  | 'mkt_nav_analytics'
  | 'mkt_nav_regions'
  | 'mkt_nav_campaigns'
  | 'mkt_nav_promos'
  | 'mkt_nav_goals'
  | 'mkt_nav_future'
  | 'mkt_nav_profile'
  | 'mkt_nav_signout'
  | 'mkt_header_search'
  | 'mkt_header_refresh'
  | 'mkt_kpi_users'
  | 'mkt_kpi_jobs'
  | 'mkt_kpi_promos'
  | 'mkt_kpi_campaigns'
  | 'mkt_funnel'
  | 'mkt_portals'
  | 'mkt_professions'
  | 'mkt_export_pdf'
  | 'mkt_export_csv'
  | 'mkt_export_json'
  | 'mkt_regions_table'
  | 'mkt_region_launch'
  | 'mkt_campaign_presets'
  | 'mkt_campaign_send'
  | 'mkt_promo_create'
  | 'mkt_promo_toggle'
  | 'mkt_goal_add'
  | 'mkt_goal_progress'
  | 'mkt_goal_delete'
  | 'mkt_future_locked'
  | 'mkt_settings_themes'
  | 'mkt_settings_shift'
  | 'mkt_settings_permissions';

const A = '#EC4899';

export const MARKETING_HELP_CATALOG: Record<MarketingHelpKey, AdminHelpModalContent> = {
  mkt_sidebar_profile: {
    title: 'Marketinq Meneceri Kartı',
    badge: 'Sol Menyu',
    accentHex: A,
    whatItDoes: 'Daxil olmuş Marketinq & Analitika əməkdaşının adını, loqinini (*marketinganalitika*) və iş növbəsini göstərir.',
    usageExample: 'Cari növbənizin aktiv olduğunu buradan təsdiqləyin.',
  },
  mkt_nav_analytics: {
    title: 'Analitika İcmalı',
    badge: 'Əsas Bölmə',
    accentHex: A,
    whatItDoes: 'KPI kartlarını, 4 mərhələli konversiya qıfını (Funnel), 4 portal paylanmasını və peşə tələbatını göstərir.',
    usageExample: 'Platformanın gündəlik böyümə dinamikasını bu ekrandan izləyin.',
  },
  mkt_nav_regions: {
    title: '40 Şəhər & Tələb–Təklif',
    badge: 'Regional Analiz',
    accentHex: A,
    whatItDoes: 'Azərbaycanın 40 şəhər/rayonunda elan (tələb), usta (təklif) və market sayını müqayisə edir.',
    usageExample: '“Usta çatışmır” görünən rayon üçün 1 kliklə hədəfli kampaniya açın.',
  },
  mkt_nav_campaigns: {
    title: 'Kampaniyalar & Bildirişlər',
    badge: 'Marketinq',
    accentHex: A,
    whatItDoes: 'Hədəf portal və şəhər seçərək rəsmi kampaniya bildirişləri yaratmaq və arxivə baxmaq üçündür.',
    usageExample: 'Mövsümi hazır şablondan seçib saniyələr içində kampaniya yayınlayın.',
  },
  mkt_nav_promos: {
    title: 'Market Reklam & Vitrin',
    badge: 'Təchizat & Reklam',
    accentHex: A,
    whatItDoes: 'Tikinti marketlərinin reklam/vitrin bannerlərini yaradır, aktiv/fasilə edir və aktivliyini göstərir.',
    usageExample: 'Tərəfdaş market üçün yeni kampaniya banneri əlavə edib canlı vitrində açın.',
  },
  mkt_nav_goals: {
    title: 'Böyümə Hədəfləri (OKR)',
    badge: 'Planlaşdırma',
    accentHex: A,
    whatItDoes: 'Şəhər və portal üzrə hədəf istifadəçi/elan saylarını qeyd edir və irəliləyişi izləyir.',
    usageExample: '“Gəncə: 50 yeni usta” kimi hədəf yaradıb nəticəni yeniləyin.',
  },
  mkt_nav_future: {
    title: 'Gələcək Modullar (Kilidli)',
    badge: 'Pilot Sonrası',
    accentHex: '#F59E0B',
    whatItDoes: 'Ödəniş və AI inteqrasiyası tələb edən gələcək marketinq modullarını şəffaf şəkildə göstərir.',
    usageExample: 'Pilot bitdikdən sonra bu modullar mərhələli aktiv ediləcək.',
  },
  mkt_nav_profile: {
    title: 'Ayarlar & Profil',
    badge: 'Hesab',
    accentHex: A,
    whatItDoes: '4 fərqli rəng/dizayn temasını, iş növbəsini, bulud sinxronizasiyasını və 20 RBAC icazəsini idarə edir.',
    usageExample: 'İstədiyiniz gündüz və ya tünd temanı seçib dərhal tətbiq edin.',
  },
  mkt_nav_signout: {
    title: 'Çıxış',
    badge: 'Təhlükəsizlik',
    accentHex: A,
    whatItDoes: 'Marketinq & Analitika sessiyasını təhlükəsiz bağlayıb giriş ekranına qaytarır.',
    usageExample: 'İş bitdikdə hesabınızdan çıxış etməyi unutmayın.',
  },
  mkt_header_search: {
    title: 'Qlobal Axtarış (Ctrl+K)',
    badge: 'Üst Panel',
    accentHex: A,
    whatItDoes: '40 rayon, kampaniya, reklam və peşə göstəriciləri üzrə canlı axtarış aparır.',
    usageExample: '“Şuşa” və ya “santexnik” yazıb dərhal filtrləyin.',
  },
  mkt_header_refresh: {
    title: 'Yenilə (Canlı Sinxron)',
    badge: 'Sinxron',
    accentHex: A,
    whatItDoes: 'Bütün analitik rəqəmləri yeniləyir və bulud serveri ilə sinxronlaşdırır.',
    usageExample: 'Ən son sifariş və qeydiyyatları görmək üçün klikləyin.',
  },
  mkt_kpi_users: {
    title: 'Qeydiyyatlı İstifadəçilər',
    badge: 'KPI',
    accentHex: A,
    whatItDoes: 'Platformadakı ümumi və hazırda onlayn olan istifadəçilərin sayını göstərir.',
    usageExample: 'Böyümə kampaniyalarından sonra artımı buradan izləyin.',
  },
  mkt_kpi_jobs: {
    title: 'Elan & Material Zənciri',
    badge: 'KPI',
    accentHex: A,
    whatItDoes: 'Bütün yaradılmış elanları və tikinti market material sifarişlərini cəmləyir.',
    usageExample: 'Tamamlanma faizini konversiya qıfı ilə müqayisə edin.',
  },
  mkt_kpi_promos: {
    title: 'Aktiv Market Reklamları',
    badge: 'KPI',
    accentHex: A,
    whatItDoes: 'Canlı vitrində yayımlanan aktiv market banner və reklamlarının sayını göstərir.',
    usageExample: 'Üzərinə klikləyərək Market Reklam & Vitrin bölməsini açın.',
  },
  mkt_kpi_campaigns: {
    title: 'Göndərilmiş Kampaniyalar',
    badge: 'KPI',
    accentHex: A,
    whatItDoes: 'Hədəf auditoriyalara yayınlanmış rəsmi marketinq kampaniyalarının cəmini göstərir.',
    usageExample: 'Yeni kampaniya üçün Kampaniyalar bölməsinə keçin.',
  },
  mkt_funnel: {
    title: 'Konversiya Qıfı (Funnel)',
    badge: 'Analitika',
    accentHex: A,
    whatItDoes: 'Qeydiyyatdan başlayaraq tamamlanmış işə qədər hər mərhələdə neçə faiz istifadəçinin irəlilədiyini göstərir.',
    usageExample: 'Ən çox itki olan mərhələni tapıb hədəfli kampaniya planlayın.',
  },
  mkt_portals: {
    title: '4 Portal Paylanması',
    badge: 'Bazar Balansı',
    accentHex: A,
    whatItDoes: 'İşsahibi, Usta, Market və Kuryer rolları üzrə istifadəçi balansını göstərir.',
    usageExample: 'Hansı portalda say azdırsa, cəlbedici kampaniyanı ora yönəldin.',
  },
  mkt_professions: {
    title: 'Peşələr Üzrə Tələbat',
    badge: 'Kateqoriya',
    accentHex: A,
    whatItDoes: 'Hansı usta ixtisasına daha çox elan və təcili çağırış gəldiyini sıralayır.',
    usageExample: 'Ən çox tələb olunan peşə üzrə sosial şəbəkə reklamı planlayın.',
  },
  mkt_export_pdf: {
    title: 'PDF Hesabat',
    badge: 'İxrac',
    accentHex: A,
    whatItDoes: 'İnvestor və rəhbərlik üçün rəsmi gündəlik analitik hesabatı PDF formatında yükləyir.',
    usageExample: 'Həftəlik rəhbərlik iclası üçün sənədi ixrac edin.',
  },
  mkt_export_csv: {
    title: 'CSV Hesabat (Excel)',
    badge: 'İxrac',
    accentHex: A,
    whatItDoes: 'KPI-lar və 40 rayon tələb–təklif cədvəlini UTF-8 CSV formatında ixrac edir.',
    usageExample: 'Dərin analiz üçün faylı Excel-də açın.',
  },
  mkt_export_json: {
    title: 'JSON Məlumat İxracı',
    badge: 'İxrac',
    accentHex: A,
    whatItDoes: 'Analitika xülasəsini texniki və ya arxiv məqsədilə JSON faylı kimi yükləyir.',
    usageExample: 'Ehtiyat hesabat arxivləməsi üçün istifadə edin.',
  },
  mkt_regions_table: {
    title: '40 Şəhər / Rayon Balansı',
    badge: 'Coğrafiya',
    accentHex: A,
    whatItDoes: 'Bakı, Naxçıvan MR, regionlar və Qarabağ/Şərqi Zəngəzur daxil 40 rayonu tələb/təklif üzrə göstərir.',
    usageExample: 'Axtarışla istənilən rayonu tapıb usta çatışmazlığını qiymətləndirin.',
  },
  mkt_region_launch: {
    title: 'Bu Rayon Üçün Kampaniya',
    badge: 'Sürətli Əməliyyat',
    accentHex: A,
    whatItDoes: 'Seçilmiş şəhəri kampaniya formasına avtomatik doldurub Kampaniyalar bölməsini açır.',
    usageExample: 'Usta çatışmayan rayona dərhal bildiriş göndərin.',
  },
  mkt_campaign_presets: {
    title: 'Mövsümi Hazır Şablonlar',
    badge: 'Sürət',
    accentHex: A,
    whatItDoes: 'Yay, payız, market vitrini və Qarabağ bərpa kampaniyaları üçün hazır mətnləri doldurur.',
    usageExample: 'Şablonu seçib mətni istədiyiniz kimi redaktə edin.',
  },
  mkt_campaign_send: {
    title: 'Kampaniyanı Yayınla',
    badge: 'Əməliyyat',
    accentHex: A,
    whatItDoes: 'Kampaniyanı yaddaşa yazır, bulud bazasına sinxronlaşdırır və audit jurnalında qeydiyyata alır.',
    usageExample: 'Başlıq, hədəf portal, şəhər və mətni doldurub basın.',
  },
  mkt_promo_create: {
    title: 'Yeni Market Reklamı Yarat',
    badge: 'Vitrin',
    accentHex: A,
    whatItDoes: 'Seçilmiş tikinti marketi üçün canlı xəritə/vitrin kampaniya banneri əlavə edir.',
    usageExample: 'Tərəfdaş marketin yeni endirim elanını dərhal aktivləşdirin.',
  },
  mkt_promo_toggle: {
    title: 'Reklamı Aktiv / Fasilə Et',
    badge: 'Nəzarət',
    accentHex: A,
    whatItDoes: 'Mövcud market reklam bannerini bir kliklə canlı yayında açır və ya dayandırır.',
    usageExample: 'Kampaniya bitdikdə reklamı fasiləyə qoyun.',
  },
  mkt_goal_add: {
    title: 'Yeni Böyümə Hədəfi (OKR)',
    badge: 'Plan',
    accentHex: A,
    whatItDoes: 'Şəhər, portal və hədəf say üzrə yeni marketinq məqsədi yaradır.',
    usageExample: 'Aylıq usta və ya market qoşulma hədəfinizi yazın.',
  },
  mkt_goal_progress: {
    title: 'İrəliləyişi Yenilə (+1 / +5)',
    badge: 'Plan',
    accentHex: A,
    whatItDoes: 'Hədəf üzrə cari göstəricini artırır və hədəfə çatdıqda avtomatik “Tamamlandı” edir.',
    usageExample: 'Hər yeni nəticəni dərhal qeyd edin.',
  },
  mkt_goal_delete: {
    title: 'Hədəfi Sil',
    badge: 'Plan',
    accentHex: A,
    whatItDoes: 'Artıq lazım olmayan hədəf qeydini siyahıdan silir.',
    usageExample: 'Bağlanmış və ya köhnəlmiş OKR bəndini çıxarın.',
  },
  mkt_future_locked: {
    title: 'Gələcək Mərhələ (Kilidli)',
    badge: 'Pilot Sonrası',
    accentHex: '#F59E0B',
    whatItDoes: 'Ödəniş şlüzü, referral və AI inteqrasiyası tələb edən gələcək modulları aydın kilidlə göstərir.',
    usageExample: 'Hazırkı pilot mərhələsində heç bir real pul/ödəniş axını açılmayıb.',
  },
  mkt_settings_themes: {
    title: '4 Fərqli Dizayn Teması',
    badge: 'Görünüş',
    accentHex: A,
    whatItDoes: 'Dərin Dəniz, Zümrüd Nordik, Kral Obsidyan və İlıq Gündüz temaları arasında dərhal keçid edir.',
    usageExample: 'Rahat oxunarlıq üçün istədiyiniz temanı seçin; seçim buludda saxlanılır.',
  },
  mkt_settings_shift: {
    title: 'Profil & İş Növbəsi',
    badge: 'Ayarlar',
    accentHex: A,
    whatItDoes: 'Marketinq menecerinin iş növbəsi saatlarını yeniləyir və yaddaşda saxlayır.',
    usageExample: 'Saatı dəyişib “Yadda Saxla” düyməsini basın.',
  },
  mkt_settings_permissions: {
    title: '20 RBAC Vəzifə İcazəsi',
    badge: 'Təhlükəsizlik',
    accentHex: A,
    whatItDoes: 'Bu hesab üçün açıq və məhdudlaşdırılmış bütün 20 sistem icazəsini şəffaf göstərir.',
    usageExample: 'Səlahiyyət dəyişikliyi yalnız Admin / Super Admin tərəfindən edilir.',
  },
};
