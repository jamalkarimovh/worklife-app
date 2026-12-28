import type { AdminHelpModalContent } from './AdminInfoHelpButton.tsx';

export type MarketingHelpKey =
  | 'mkt_sidebar_profile'
  | 'mkt_nav_analytics'
  | 'mkt_nav_regions'
  | 'mkt_nav_campaigns'
  | 'mkt_nav_promos'
  | 'mkt_nav_goals'
  | 'mkt_nav_feedback'
  | 'mkt_nav_future'
  | 'mkt_nav_profile'
  | 'mkt_nav_signout'
  | 'mkt_header_search'
  | 'mkt_header_refresh'
  | 'mkt_header_close'
  | 'mkt_period_filter'
  | 'mkt_kpi_users'
  | 'mkt_kpi_jobs'
  | 'mkt_kpi_promos'
  | 'mkt_kpi_campaigns'
  | 'mkt_export_bar'
  | 'mkt_export_pdf'
  | 'mkt_export_csv'
  | 'mkt_export_json'
  | 'mkt_funnel'
  | 'mkt_funnel_recover'
  | 'mkt_portals'
  | 'mkt_professions'
  | 'mkt_professions_toggle'
  | 'mkt_professions_campaign'
  | 'mkt_regions_table'
  | 'mkt_region_filter'
  | 'mkt_region_sort'
  | 'mkt_region_launch'
  | 'mkt_campaign_presets'
  | 'mkt_campaign_audience'
  | 'mkt_campaign_send'
  | 'mkt_campaign_history'
  | 'mkt_campaign_reuse'
  | 'mkt_campaign_delete'
  | 'mkt_promo_create'
  | 'mkt_promo_toggle'
  | 'mkt_promo_delete'
  | 'mkt_promo_roi'
  | 'mkt_goal_add'
  | 'mkt_goal_inc_one'
  | 'mkt_goal_progress'
  | 'mkt_goal_sync'
  | 'mkt_goal_delete'
  | 'mkt_churn_summary'
  | 'mkt_churn_recover_btn'
  | 'mkt_reviews_summary'
  | 'mkt_suggestions_list'
  | 'mkt_suggestion_campaign_btn'
  | 'mkt_future_locked'
  | 'mkt_future_referral'
  | 'mkt_future_ai'
  | 'mkt_future_budget'
  | 'mkt_future_abtest'
  | 'mkt_settings_themes'
  | 'mkt_settings_density'
  | 'mkt_settings_toggles'
  | 'mkt_settings_shift'
  | 'mkt_settings_save'
  | 'mkt_settings_sync'
  | 'mkt_settings_test_notify'
  | 'mkt_settings_reset'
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
  mkt_header_close: {
    title: 'Paneli / Bölməni Bağla (X)',
    badge: 'Üst Panel',
    accentHex: A,
    whatItDoes: 'Alt bölmədəsinizsə əsas Analitika İcmalına qaytarır; əsas bölmədəsinizsə paneli bağlayır.',
    usageExample: 'İşiniz bitdikdə və ya əsas ekrana qayıtmaq üçün klikləyin.',
  },
  mkt_period_filter: {
    title: 'Dövr Filtri',
    badge: 'Analitika',
    accentHex: A,
    whatItDoes: 'Elan, sifariş, konversiya qıfı, itki faizi və peşə sıralamasını seçilmiş vaxt intervalına görə filtrləyir.',
    usageExample: '“Bugün” və ya “7 gün” seçərək son kampaniyanın effektini yoxlayın.',
  },
  mkt_export_bar: {
    title: 'Hesabat İxracı Paneli',
    badge: 'İxrac',
    accentHex: A,
    whatItDoes: 'İnvestor və rəhbərlik üçün canlı baza göstəricilərini PDF, CSV və JSON formatında ixrac edir.',
    usageExample: 'Aylıq iclasdan öncə Excel (CSV) və PDF hesabatı yükləyin.',
  },
  mkt_funnel_recover: {
    title: 'İtki Üçün Kampaniya',
    badge: 'Geri Qazanma',
    accentHex: '#F59E0B',
    whatItDoes: 'Ləğv edilən və ya ustasız qalan elanlar üçün hazır geri qazanma kampaniyasını doldurub Kampaniyalar bölməsini açır.',
    usageExample: 'İtki faizi artdıqda bir kliklə istifadəçilərə aktivləşdirmə bildirişi göndərin.',
  },
  mkt_professions_toggle: {
    title: 'Bütün Peşələri Göstər',
    badge: 'Kateqoriya',
    accentHex: A,
    whatItDoes: 'Peşələr üzrə tələbat siyahısını Top 9 və ya bütün 18 ixtisas arasında dəyişir.',
    usageExample: 'Bütün kateqoriyalardakı elan tələbatını tam görmək üçün açın.',
  },
  mkt_professions_campaign: {
    title: 'Bu Peşə Üçün Kampaniya',
    badge: 'Sürətli Əməliyyat',
    accentHex: A,
    whatItDoes: 'Seçilmiş peşə üzrə usta və ya işsahibi kampaniya mətnini avtomatik doldurur.',
    usageExample: 'Təcili elanları çox olan peşəyə dərhal yeni ustalar cəlb edin.',
  },
  mkt_nav_feedback: {
    title: 'Rəylər & İtki Analizi',
    badge: 'Keyfiyyət',
    accentHex: A,
    whatItDoes: 'Ləğv olunan elanları, imtina edilən market sifarişlərini, müştəri reytinqini və istifadəçi təkliflərini canlı göstərir.',
    usageExample: 'Şikayət və itkiləri izləyib vaxtında kampaniya ilə cavab verin.',
  },
  mkt_churn_summary: {
    title: 'Ləğv & Qırılma (İtki) Analizi',
    badge: 'İtki Analizi',
    accentHex: '#EF4444',
    whatItDoes: 'Ustasız gözləyən açıq elanları, ləğv edilən işləri, imtina olunan market sifarişlərini və ümumi itki faizini hesablayır.',
    usageExample: 'Hansı mərhələdə itki çoxdursa, dərhal müdaxilə kampaniyası yaradın.',
  },
  mkt_churn_recover_btn: {
    title: 'Geri Qazanma Kampaniyası Yarat',
    badge: 'Böyümə',
    accentHex: '#F59E0B',
    whatItDoes: 'Açıq və ləğv olunan elanlar üçün hazır mətnli kampaniyanı Kampaniyalar ekranına göndərir.',
    usageExample: 'Ustasız elanların bağlanması üçün ustalara sürətli çağırış göndərin.',
  },
  mkt_reviews_summary: {
    title: 'Müştəri Reytinqi & Son Rəylər',
    badge: 'Məmnuniyyət',
    accentHex: '#10B981',
    whatItDoes: 'Tamamlanmış işlər üzrə real ulduz ortalamasını, 5★ payını və son müştəri rəylərini göstərir.',
    usageExample: 'Yüksək reytinqli xidmətləri reklam kampaniyalarında önə çıxarın.',
  },
  mkt_suggestions_list: {
    title: 'İstifadəçi Təklifləri & Şikayətlər',
    badge: 'Geri Bildirim',
    accentHex: '#38BDF8',
    whatItDoes: 'İstifadəçilərin sistem, idarə heyəti və operatora yazdığı təklifləri canlı olaraq toplayır.',
    usageExample: 'Təkrarlanan tələbləri analiz edib məhsul və kampaniya planına daxil edin.',
  },
  mkt_suggestion_campaign_btn: {
    title: 'Təklifdən Kampaniya Hazırla',
    badge: 'Sürətli Əməliyyat',
    accentHex: A,
    whatItDoes: 'Seçilmiş təklifin mətnini Kampaniyalar formasına köçürərək cavab kampaniyası açmağa imkan verir.',
    usageExample: 'Yeni xidmət sorğusuna uyğun rayon/portal üzrə elan yayın.',
  },
  mkt_region_filter: {
    title: 'Regional Status Filtri',
    badge: 'Coğrafiya',
    accentHex: A,
    whatItDoes: '40 şəhər/rayonu “Usta çatışmır”, “Balanslı”, “Böyümə zonası” və “Qarabağ (7)” üzrə filtrləyir.',
    usageExample: 'Yalnız usta çatışmayan rayonları ayırıb prioritet kampaniya qurun.',
  },
  mkt_region_sort: {
    title: 'Cədvəl Sıralaması',
    badge: 'Coğrafiya',
    accentHex: A,
    whatItDoes: 'Regionları tələbə, çatışmazlıq fərqinə və ya əlifba sırasına (A–Z) görə sıralayır.',
    usageExample: 'Ən böyük çatışmazlıq olan şəhəri ilk sətirdə görün.',
  },
  mkt_campaign_history: {
    title: 'Göndərilmiş Kampaniyalar Arxivi',
    badge: 'Arxiv',
    accentHex: A,
    whatItDoes: 'Əvvəl yayınlanmış bütün kampaniyaları, hədəf portalı, şəhəri və tarixini göstərir.',
    usageExample: 'Uğurlu kampaniyanı təkrar yükləyin və ya köhnəsini silin.',
  },
  mkt_campaign_reuse: {
    title: 'Kampaniyanı Təkrar Yüklə',
    badge: 'Sürət',
    accentHex: '#38BDF8',
    whatItDoes: 'Seçilmiş kampaniyanın başlıq, şəhər, portal və mətnini yeni kampaniya formasına köçürür.',
    usageExample: 'Mövsümi kampaniyanı cüzi dəyişikliklə yenidən göndərin.',
  },
  mkt_campaign_delete: {
    title: 'Kampaniyanı Sil',
    badge: 'Arxiv',
    accentHex: '#EF4444',
    whatItDoes: 'Kampaniya qeydini arxivdən silir və əməliyyatı audit jurnalında qeyd edir.',
    usageExample: 'Səhv və ya köhnəlmiş kampaniya qeydini təmizləyin.',
  },
  mkt_campaign_audience: {
    title: 'Təxmini Hədəf Auditoriyası',
    badge: 'Dəqiqlik',
    accentHex: '#10B981',
    whatItDoes: 'Seçilmiş portal və şəhərə görə neçə qeydiyyatlı istifadəçinin hədəfləndiyini canlı hesablayır.',
    usageExample: 'Kampaniyanı yayınlamadan öncə çatdırılacaq kütləni yoxlayın.',
  },
  mkt_promo_delete: {
    title: 'Reklamı Sil',
    badge: 'Nəzarət',
    accentHex: '#EF4444',
    whatItDoes: 'Market reklam/vitrin bannerini canlı siyahıdan tamamilə silir.',
    usageExample: 'Bitmiş və ya yanlış əlavə olunmuş reklamı ləğv edin.',
  },
  mkt_promo_roi: {
    title: 'Market Performans & Sifariş ROI',
    badge: 'Təchizat Analizi',
    accentHex: '#F59E0B',
    whatItDoes: 'Hər tikinti marketinin aktiv reklam, ümumi sifariş, çatdırılan sifariş və icra faizini canlı hesablayır.',
    usageExample: 'Tərəfdaş marketə reklamının real sifariş gətirib-gətirmədiyini göstərin.',
  },
  mkt_goal_inc_one: {
    title: '+1 İrəliləyiş',
    badge: 'OKR',
    accentHex: '#10B981',
    whatItDoes: 'Seçilmiş böyümə hədəfinin cari sayını 1 vahid artırır.',
    usageExample: 'Hər yeni usta və ya market qoşulmasını dəqiq qeyd edin.',
  },
  mkt_goal_sync: {
    title: 'Canlı Saydan Yenilə',
    badge: 'Canlı Sinxron',
    accentHex: '#38BDF8',
    whatItDoes: 'Seçilmiş şəhər və portal üzrə real qeydiyyatlı istifadəçi və ya market sayını avtomatik hesablayıb hədəfə yazır.',
    usageExample: 'Əl ilə saymaq əvəzinə bir kliklə real bazadan yeniləyin.',
  },
  mkt_future_referral: {
    title: 'Referral Bonus (Kilidli)',
    badge: 'Pilot Sonrası',
    accentHex: '#10B981',
    whatItDoes: '“Dostunu dəvət et” dəvət linkləri və bonus mexanizmi pilotdan sonra aktivləşdiriləcək.',
    usageExample: 'Hazırda heç bir saxta bonus və ya ödəniş yaradılmır.',
  },
  mkt_future_ai: {
    title: 'AI Tələb Proqnozlaşdırması (Kilidli)',
    badge: 'Pilot Sonrası',
    accentHex: '#A855F7',
    whatItDoes: '40 şəhər/rayon üzrə mövsümi usta və material tələbatını AI ilə öncədən təxmin edəcək.',
    usageExample: 'Kifayət qədər tarixi məlumat toplandıqda aktiv ediləcək.',
  },
  mkt_future_budget: {
    title: 'Market Abunəlik & Büdcə (Kilidli)',
    badge: 'Pilot Sonrası',
    accentHex: '#F59E0B',
    whatItDoes: 'AniPay / m10 ödəniş şlüzləri ilə ödənişli vitrin reklam paketləri və büdcə ROI modulu.',
    usageExample: 'Pilot rejimində ödəniş axınları bilərəkdən bağlı saxlanılır.',
  },
  mkt_future_abtest: {
    title: 'Çoxdilli SEO & A/B Test (Kilidli)',
    badge: 'Pilot Sonrası',
    accentHex: '#38BDF8',
    whatItDoes: 'AZ/TR/RU/EN dillərində kampaniya mətnlərini müqayisəli sınaqdan keçirmək üçün gələcək modul.',
    usageExample: 'İki fərqli başlığı test edib daha çox dönüşüm gətirəni seçmək üçün planlanıb.',
  },
  mkt_settings_density: {
    title: 'Görünüş Sıxlığı',
    badge: 'Dizayn',
    accentHex: A,
    whatItDoes: 'Panel kartları və boşluqları “Rahat” və ya “Yığcam” rejimə keçirir.',
    usageExample: 'Kiçik noutbuk ekranında daha çox məlumat görmək üçün “Yığcam” seçin.',
  },
  mkt_settings_toggles: {
    title: 'İş Axını & Şəhər Ayarları',
    badge: 'Ayarlar',
    accentHex: A,
    whatItDoes: 'Varsayılan kampaniya şəhərini, avtomatik bulud sinxronunu, kampaniya və həftəlik hesabat xəbərdarlıqlarını idarə edir.',
    usageExample: 'Əsas işlədiyiniz şəhəri seçin ki, yeni formalarda avtomatik gəlsin.',
  },
  mkt_settings_save: {
    title: 'Növbəni Yadda Saxla',
    badge: 'Profil',
    accentHex: '#10B981',
    whatItDoes: 'Daxil edilmiş növbə saatını profilinizə yazır və buludla sinxronlaşdırır.',
    usageExample: 'Məs. “09:30–18:30” yazıb saxlayın.',
  },
  mkt_settings_sync: {
    title: 'Bulud Sinxronlaşdır',
    badge: 'Sinxron',
    accentHex: '#38BDF8',
    whatItDoes: 'Bütün analitik məlumatları, kampaniyaları, reklamları və OKR hədəflərini serverlə dərhal yeniləyir.',
    usageExample: 'Başqa cihazda edilən dəyişiklikləri görmək üçün klikləyin.',
  },
  mkt_settings_test_notify: {
    title: 'Test Bildirişi Göndər',
    badge: 'Yoxlama',
    accentHex: '#F59E0B',
    whatItDoes: 'Ekran bildirişinin (toast) düzgün işlədiyini yoxlamaq üçün sınaq mesajı çıxarır.',
    usageExample: 'Kampaniya xəbərdarlıqlarının göründüyünə əmin olun.',
  },
  mkt_settings_reset: {
    title: 'Ayarları Sıfırla',
    badge: 'Sıfırlama',
    accentHex: '#F59E0B',
    whatItDoes: 'Dizayn temasını, görünüş sıxlığını və bütün şəxsi panel ayarlarını standart vəziyyətə qaytarır.',
    usageExample: 'Görünüşü “Dərin Dəniz” ilkin rejiminə qaytarmaq üçün basın.',
  },
};
