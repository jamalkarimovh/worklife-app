import { AdminInfoHelpButton, type AdminHelpModalContent } from './AdminInfoHelpButton.tsx';

export type AdminCornerHelpKey =
  | 'back_to_admin'
  | 'tab_overview'
  | 'tab_users'
  | 'tab_finance'
  | 'tab_jobs'
  | 'tab_menu'
  | 'tab_roles'
  | 'tab_themes'
  | 'tab_system'
  | 'tab_profile'
  | 'tab_layout'
  | 'panel_operator_dispatch_tech'
  | 'panel_director'
  | 'panel_marketing_analytics'
  | 'panel_partner_kyc'
  | 'panel_finance_accounting'
  | 'panel_hr_manager'
  | 'panel_moderation_safety'
  | 'panel_dispute_legal'
  | 'speedometer_section'
  | 'live_metrics_section'
  | 'topology_section'
  | 'command_deck_section'
  | 'event_logs_section'
  | 'nationwide_40_section'
  | 'region_search'
  | 'region_filter'
  | 'gauge_mode_switcher'
  | 'pro_director'
  | 'pro_finance_recon'
  | 'pro_finance_tax'
  | 'pro_kyc_risk'
  | 'pro_moderation_trust'
  | 'pro_dispute_evidence'
  | 'pro_hr_wfm'
  | 'pro_operator_sla'
  | 'pro_marketing_reach';

const A = '#38BDF8';

export const ADMIN_CORNER_HELP: Record<AdminCornerHelpKey, AdminHelpModalContent> = {
  back_to_admin: {
    title: 'Admin Panelinə Qayıt',
    badge: 'Keçid',
    accentHex: '#F59E0B',
    whatItDoes: 'Açıq olan vəzifə panelindən bir kliklə Admin / SuperAdmin əsas idarəetmə panelinə qaytarır.',
    usageExample: 'Operator və ya Marketinq panelini yoxladıqdan sonra sol üst küncdən geri qayıdın.',
  },
  tab_overview: {
    title: 'Əsas İcmal',
    badge: 'Sol Menyu',
    accentHex: A,
    whatItDoes: '12 canlı spidometri, Canlı Sistem Topologiyasını, əməliyyat lentini və 40 rayon statistikasını göstərir.',
    usageExample: 'Platformanın anlıq vəziyyətini izləmək üçün əsas ekran kimi istifadə edin.',
  },
  tab_users: {
    title: 'Üzvlər & Tərəfdaşlar',
    badge: 'Sol Menyu',
    accentHex: A,
    whatItDoes: 'İşsahibi, Usta, Kuryer, Market və Şirkət siyahısını idarə edir və 360° profil açır.',
    usageExample: 'Şəhər və onlayn statusuna görə istənilən istifadəçini tapın.',
  },
  tab_finance: {
    title: 'Maliyyə & Qaimələr',
    badge: 'Sol Menyu',
    accentHex: '#10B981',
    whatItDoes: 'Bank köçürmələrini, cüzdan dövriyyəsini, rəsmi çekləri və çatışmayan qaimələri göstərir.',
    usageExample: 'Çatışmayan qaimələri bir kliklə bərpa edin.',
  },
  tab_jobs: {
    title: 'Elanlar & Sifarişlər',
    badge: 'Sol Menyu',
    accentHex: A,
    whatItDoes: 'Bütün iş elanlarını, material sifarişlərini və müştəri rəylərini izləmək və moderasiya etmək üçündür.',
    usageExample: 'Açıq, icrada və ləğv edilmiş elanları filtrləyin.',
  },
  tab_menu: {
    title: 'Admin Menyu Alətləri',
    badge: 'Sol Menyu',
    accentHex: '#14B8A6',
    whatItDoes: 'Təhlükəsizlik, bildirişlər, hesabatlar, tapşırıqlar və texniki baxım alətlərini cəmləyir.',
    usageExample: 'PDF hesabat və ya 24 saatlıq qeydiyyat kartını buradan açın.',
  },
  tab_roles: {
    title: 'Yetkiləndir & Vəzifələndir',
    badge: 'Sol Menyu',
    accentHex: '#F59E0B',
    whatItDoes: '8 şöbə vəzifəsinin login, parol və 20 RBAC səlahiyyətini idarə edir.',
    usageExample: 'Yeni əməkdaş yaradın və ya mövcud icazələri yeniləyin.',
  },
  tab_themes: {
    title: 'Tema & Görünüş Mərkəzi',
    badge: 'Sol Menyu',
    accentHex: '#A855F7',
    whatItDoes: 'Admin panelinin rəng, arxa plan və kart dizayn temasını dəyişir.',
    usageExample: 'İş mühitinizə uyğun 4 temadan birini seçin.',
  },
  tab_system: {
    title: 'Sistem & Audit',
    badge: 'Sol Menyu',
    accentHex: A,
    whatItDoes: 'Sanksiyalar, CMS, rəsmi məktublar, ofis ünvanı və kriptoqrafik audit jurnalını idarə edir.',
    usageExample: 'Sistem dəyişikliklərini audit tarixçəsindən yoxlayın.',
  },
  tab_profile: {
    title: 'Admin Profili',
    badge: 'Sol Menyu',
    accentHex: '#A855F7',
    whatItDoes: 'Admin hesab məlumatlarını, şifrə dəyişikliyini və aktiv səlahiyyətləri göstərir.',
    usageExample: 'Ad, nömrə və ya şifrənizi buradan yeniləyin.',
  },
  tab_layout: {
    title: 'Dizayn Redaktoru',
    badge: 'Sol Menyu',
    accentHex: '#F59E0B',
    whatItDoes: 'Əsas və Menyu kartlarını sürüşdürərək sıranı dəyişməyə və qovluq yaratmağa imkan verir.',
    usageExample: 'Kartları özünüzə rahat qaydada düzüb təsdiqləyin.',
  },
  panel_operator_dispatch_tech: {
    title: 'Operator & Dispetçer Paneli',
    badge: 'Vəzifə Paneli',
    accentHex: '#38BDF8',
    whatItDoes: 'Canlı dəstək çatları, SIP zənglər, dispetçer xəritəsi və texniki telemetriya mərkəzini açır.',
    usageExample: 'Aktiv müraciətləri və SLA vaxtını buradan izləyin.',
  },
  panel_director: {
    title: 'Direktor Paneli',
    badge: 'Vəzifə Paneli',
    accentHex: '#FACC15',
    whatItDoes: 'Bazar likvidliyi (Match Rate), 8 şöbənin SLA icrası, audit tamlığı və direktiv məktub mərkəzi.',
    usageExample: 'Bütün şöbələrin ümumi performansını tək ekranda görün.',
  },
  panel_marketing_analytics: {
    title: 'Marketinq & Analitika Paneli',
    badge: 'Vəzifə Paneli',
    accentHex: '#EC4899',
    whatItDoes: 'Funnel, 40 şəhər tələb–təklif, kampaniyalar, market ROI, OKR və rəylər/itki analizini açır.',
    usageExample: 'Usta çatışmayan rayonlar üçün hədəfli kampaniya yayınlayın.',
  },
  panel_partner_kyc: {
    title: 'Tərəfdaşlıq & KYC Paneli',
    badge: 'Vəzifə Paneli',
    accentHex: '#F97316',
    whatItDoes: 'Risk səviyyəsi, 10 rəqəmli VÖEN yoxlaması, sənəd təsdiqi və tərəfdaş market/şirkət idarəetməsi.',
    usageExample: 'Yeni qoşulan usta və marketlərə “Təsdiqli ✓” statusu verin.',
  },
  panel_finance_accounting: {
    title: 'Maliyyə & Mühasibat Paneli',
    badge: 'Vəzifə Paneli',
    accentHex: '#10B981',
    whatItDoes: 'Gündəlik çoxtərəfli üzləşdirmə, 2026 AR vergi/DSMF/VÖEN kalkulyatoru və qaimə bərpa paneli.',
    usageExample: 'Əməliyyatlarla qaimələri qarşılaşdırıb fərqləri dərhal bağlayın.',
  },
  panel_hr_manager: {
    title: 'HR & Heyət Paneli',
    badge: 'Vəzifə Paneli',
    accentHex: '#14B8A6',
    whatItDoes: 'Aktiv növbə cədvəli, əməkdaş SLA/KPI göstəriciləri, icazə sayı və heyət siyahısının CSV ixracı.',
    usageExample: 'Növbə yükünü balanslaşdırın və xatırlatma göndərin.',
  },
  panel_moderation_safety: {
    title: 'Moderasiya & Təhlükəsizlik',
    badge: 'Vəzifə Paneli',
    accentHex: '#EF4444',
    whatItDoes: 'Vahid Etibar Balı (Trust Score 0–100), aşağı rəylər, riskli elanlar və sanksiya nəzarəti.',
    usageExample: 'Ən aşağı etibar ballı hesabları ilk sırada yoxlayın.',
  },
  panel_dispute_legal: {
    title: 'Mübahisə & Arbitraj Paneli',
    badge: 'Vəzifə Paneli',
    accentHex: '#A855F7',
    whatItDoes: 'Avtomatik sübut paketi (Evidence Packet), JSON ixracı və mərhələli arbitraj qərar mexanizmi.',
    usageExample: 'Ləğv edilən iş və ya şikayət üzrə sübutları toplayıb qərar verin.',
  },
  speedometer_section: {
    title: 'Sistemin İşləmə Sürəti',
    badge: 'Telemetriya',
    accentHex: A,
    whatItDoes: 'Ümumi sürət indeksi (1–10), Sistem MS, Maliyyə sürəti, Göndərmə, Qəbul və Ping göstəricilərini göstərir.',
    usageExample: 'Hər kartın altındakı Qövs / Şkala / Volume düyməsi ilə görünüşü dəyişin.',
  },
  live_metrics_section: {
    title: 'Canlı Metriklər (Real-Zamanlı)',
    badge: 'Telemetriya',
    accentHex: '#10B981',
    whatItDoes: 'CPU, RAM, DB, WebSocket, API cavab müddəti və şəbəkə yükünü real vaxtda izləyir.',
    usageExample: 'Yüklənmiş komponenti klikləyərək detal qrafikini açın.',
  },
  topology_section: {
    title: 'Canlı Sistem Topologiyası',
    badge: 'Arxitektura',
    accentHex: A,
    whatItDoes: 'Bütün giriş platformaları, Gateway, Server, DB, Keş, WebSocket və xarici API arasındakı əlaqə sağlamlığını göstərir.',
    usageExample: 'Yaşıl: normal · Sarı: yükdə · Qırmızı: xəta · Qırıq xətt: əlaqə yoxdur.',
  },
  command_deck_section: {
    title: 'Canlı Əməliyyat Xülasəsi',
    badge: 'İcmal',
    accentHex: A,
    whatItDoes: '4 portal üzrə canlı sayları, son aktiv elanları, material sifarişlərini və dəstək mesajlarını göstərir.',
    usageExample: 'İstənilən kartı klikləyib aidiyyatı siyahıya keçin.',
  },
  event_logs_section: {
    title: 'Sistem Hadisələri & Loglar',
    badge: 'Audit',
    accentHex: '#F59E0B',
    whatItDoes: 'Ən son sistem hadisələrini və xətalarını zaman möhürü ilə göstərir.',
    usageExample: 'Tam audit jurnalını açmaq üçün keçid düyməsinə basın.',
  },
  nationwide_40_section: {
    title: '40 Şəhər & Rayon — 5 Status',
    badge: 'Coğrafiya',
    accentHex: '#14B8A6',
    whatItDoes: 'Hər rayonda İşsahibi, Usta, Market, Kuryer və Şirkət sayını canlı göstərir və 360° profilə çıxış verir.',
    usageExample: 'İstənilən şəhərə klikləyib daxilindəki istifadəçiləri yoxlayın.',
  },
  region_search: {
    title: 'Şəhər / Rayon Axtarışı',
    badge: 'Filtr',
    accentHex: '#14B8A6',
    whatItDoes: '40 şəhər və rayon siyahısını adı ilə dərhal filtrləyir.',
    usageExample: '“Şuşa” və ya “Gəncə” yazın.',
  },
  region_filter: {
    title: 'Regional Status Filtri',
    badge: 'Filtr',
    accentHex: '#14B8A6',
    whatItDoes: 'Siyahını Hamısı (40), Qeydiyyatlı və ya Qarabağ (7) üzrə qısaldır.',
    usageExample: 'Aktiv qeydiyyatı olan rayonları tez ayırmaq üçün istifadə edin.',
  },
  gauge_mode_switcher: {
    title: 'Qövs · Şkala · Volume',
    badge: 'Görünüş',
    accentHex: A,
    whatItDoes: 'Göstəricini yarımçevrə spidometr (Qövs), üfüqi xətkeş (Şkala) və ya 10 sütunlu ekvalayzer (Volume) kimi göstərir.',
    usageExample: 'Seçiminiz avtomatik yadda saxlanılır.',
  },
  pro_director: {
    title: 'Direktor İcra Köməkçisi',
    badge: 'Pro Modul',
    accentHex: '#FACC15',
    whatItDoes: 'Bazar likvidliyini (Match Rate %), 4-tərəfli portal balansını, 8 şöbə icra sayını və audit zəncirinin tamlığını göstərir.',
    usageExample: 'Uyğunlaşma faizi azaldıqda müvafiq şöbəyə direktiv göndərin.',
  },
  pro_finance_recon: {
    title: 'Gündəlik Çoxtərəfli Üzləşdirmə',
    badge: 'Maliyyə',
    accentHex: '#10B981',
    whatItDoes: 'Cüzdan əməliyyatları, verilmiş çeklər və market sifarişləri arasındakı fərqləri aşkarlayıb CSV kimi ixrac edir.',
    usageExample: 'Çatışmayan qaimə olduqda dərhal bərpa edin.',
  },
  pro_finance_tax: {
    title: '2026 AR Vergi / DSMF / VÖEN Kalkulyatoru',
    badge: 'azTaxEngine',
    accentHex: '#10B981',
    whatItDoes: '10 rəqəmli VÖEN validasiyası (MMC / Fərdi sahibkar), 2026 əməkhaqqı vergisi/DSMF/İTS və biznes rejimlərini (2%, 18%, HoReCa 8%/6%) hesablayır.',
    usageExample: 'VÖEN və ya məbləği yazıb rəsmi hesablamanı dərhal görün.',
  },
  pro_kyc_risk: {
    title: 'Risk Təsnifatı & VÖEN Yoxlayıcı',
    badge: 'KYC / KYB',
    accentHex: '#F97316',
    whatItDoes: 'İstifadəçi və şirkətləri Aşağı/Orta/Yüksək riskə bölür və 10 rəqəmli VÖEN formatını canlı yoxlayır.',
    usageExample: 'Yüksək risk qrupunu ilk sırada yoxlayın.',
  },
  pro_moderation_trust: {
    title: 'Vahid Etibar Balı (Trust Score)',
    badge: 'Trust & Safety',
    accentHex: '#EF4444',
    whatItDoes: 'Reytinq, KYC statusu, ləğv edilən işlər və sanksiyalara əsasən hər istifadəçiyə 0–100 etibar balı verir.',
    usageExample: 'Balı aşağı düşən hesabları diqqətdə saxlayın.',
  },
  pro_dispute_evidence: {
    title: 'Avtomatik Sübut Paketi',
    badge: 'Arbitraj',
    accentHex: '#A855F7',
    whatItDoes: 'Seçilmiş iş və ya sifariş üzrə elan, PIN/QR möhür, qaimə, rəy və imtina səbəbini vahid JSON sübut paketində toplayır.',
    usageExample: 'Qərar çıxarmazdan öncə sübut paketini yoxlayıb endirin.',
  },
  pro_hr_wfm: {
    title: 'Növbə Planlaması & SLA Reytinqi',
    badge: 'WFM / HR',
    accentHex: '#14B8A6',
    whatItDoes: '8 şöbənin növbə paylanmasını, icra sayına görə SLA liderlərini, CSV heyət ixracını və xatırlatma bildirişini idarə edir.',
    usageExample: 'Yüklü növbəni balanslaşdırmaq üçün əməkdaşlara bildiriş göndərin.',
  },
  pro_operator_sla: {
    title: 'Canlı SLA Cavab Göstəricisi',
    badge: 'FRT / SLA',
    accentHex: '#38BDF8',
    whatItDoes: 'Gözləyən müraciətlərin sayına görə cavab sürəti statusunu (Optimal / Diqqət / Kritik) real vaxtda göstərir.',
    usageExample: 'Status sarı/qırmızı olduqda növbəni dərhal təmizləyin.',
  },
  pro_marketing_reach: {
    title: 'Kampaniya Effektivliyi (Reach vs. Activity)',
    badge: 'Analitika',
    accentHex: '#EC4899',
    whatItDoes: 'Hər yayınlanmış kampaniyanın hədəf şəhərindəki real istifadəçi və elan sayını müqayisəli göstərir.',
    usageExample: 'Yüksək aktivlik yaradan kampaniyaları təkrar istifadə edin.',
  },
};

export function AdminCornerHelp({
  k,
  className = 'top-0.5 left-0.5',
}: {
  k: AdminCornerHelpKey;
  className?: string;
}) {
  return (
    <AdminInfoHelpButton
      content={ADMIN_CORNER_HELP[k]}
      testId={`admin-help-${k}`}
      size="micro"
      tone="white"
      className={`absolute z-10 ${className}`}
    />
  );
}
