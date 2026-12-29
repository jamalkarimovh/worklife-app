import { AdminInfoHelpButton, type AdminHelpModalContent } from './AdminInfoHelpButton.tsx';

export type AdminCornerHelpKey =
  | 'back_to_admin'
  | 'tab_overview'
  | 'tab_users'
  | 'tab_finance'
  | 'tab_jobs'
  | 'tab_map'
  | 'tab_exchange'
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
  | 'topology_refresh'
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
  | 'pro_marketing_reach'
  | 'error_diagnostics_modal'
  | 'gauge_speed'
  | 'gauge_latency'
  | 'gauge_ops'
  | 'gauge_up'
  | 'gauge_down'
  | 'gauge_ping'
  | 'gauge_cpu'
  | 'gauge_ram'
  | 'gauge_db'
  | 'gauge_ws'
  | 'gauge_api'
  | 'gauge_network'
  | 'stat_active_users'
  | 'stat_new_24h'
  | 'stat_system_errors'
  | 'deck_employer'
  | 'deck_worker'
  | 'deck_market'
  | 'deck_courier'
  | 'deck_jobs'
  | 'deck_completed'
  | 'deck_orders'
  | 'deck_staff'
  | 'deck_recent_jobs'
  | 'deck_recent_orders'
  | 'event_logs_full_audit'
  | 'system_sections_grid'
  | 'topo_kpi_users'
  | 'topo_kpi_gateway'
  | 'topo_kpi_db'
  | 'topo_kpi_cache'
  | 'topo_kpi_errors'
  | 'topo_kpi_uptime'
  | 'pro_finance_csv'
  | 'pro_finance_anomalies'
  | 'pro_dispute_export'
  | 'pro_dispute_queue'
  | 'pro_hr_csv'
  | 'pro_hr_reminder'
  | 'pro_kyc_markets'
  | 'subtab_users_header'
  | 'subtab_finance_header'
  | 'subtab_jobs_header'
  | 'subtab_menu_header'
  | 'subtab_roles_header'
  | 'subtab_themes_header'
  | 'subtab_system_header'
  | 'subtab_profile_header'
  | 'subtab_layout_header'
  | 'admin_map_section'
  | 'audit_search'
  | 'error_autofix'
  | 'device_show_on_map'
  | 'staff_exchange_hub';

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
  tab_map: {
    title: 'Canlı Xəritə',
    badge: 'Sol Menyu',
    accentHex: '#10B981',
    whatItDoes: 'Qoşulu cihazların (PC, Android, Apple) IP/mövqeyini, elanları, kuryerləri və marketləri real xəritədə göstərir.',
    usageExample: 'Topologiyada “Xəritədə yerini göstər” düyməsinə basdıqda bura açılır.',
  },
  tab_exchange: {
    title: 'Vəzifə Mübadiləsi',
    badge: 'Sol Menyu',
    accentHex: '#D4A017',
    whatItDoes: 'Bütün 10 vəzifə arasında yazışma, sənəd paylaşımı, təsdiq sorğusu və 1 kliklə iş yönləndirmə mərkəzidir.',
    usageExample: 'Məsələn, Maliyyə qaiməsini təsdiq üçün Direktora və ya Operatora yönləndirin.',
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
  topology_refresh: {
    title: 'Topologiyanı Yenilə',
    badge: 'Real-Vaxt',
    accentHex: '#10B981',
    whatItDoes: 'Canlı sistem topologiyası, qoşulu cihazlar, IP ünvanları və server telemetriyasını anında yeniləyir.',
    usageExample: '0.2s Canlı rejim aktivdir; şəbəkə zəiflədikdə avtomatik standart yeniləməyə keçir.',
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
  error_diagnostics_modal: {
    title: 'Xəta Diaqnostika & Həll Pəncərəsi',
    badge: 'Diaqnostika',
    accentHex: '#EF4444',
    whatItDoes: 'Seçilmiş xətanın və ya topologiya qovşağının nə olduğunu, niyə yarandığını və aradan qaldırmaq üçün addımları göstərir.',
    usageExample: 'Aşağıdakı sürətli həll düymələri ilə problemi dərhal bağlayın.',
  },
  gauge_speed: { title: 'Ümumi Sürət İndeksi', badge: 'Spidometr', accentHex: A, whatItDoes: 'Platformanın 1–10 arası ümumi sürət və sağlamlıq balını göstərir.', usageExample: 'Kartı klikləyib ətraflı dinamika qrafikinə baxın.' },
  gauge_latency: { title: 'Sistem Cavab (MS)', badge: 'Spidometr', accentHex: A, whatItDoes: 'API sorğularının orta cavab müddətini millisaniyə ilə göstərir.', usageExample: 'Aşağı dəyər daha sürətli cavab deməkdir.' },
  gauge_ops: { title: 'Maliyyə Sürəti', badge: 'Spidometr', accentHex: '#10B981', whatItDoes: 'Çatışmayan qaimə və xətalara görə maliyyə axınının sağlamlıq faizini göstərir.', usageExample: 'Faiz düşərsə çatışmayan qaimələri bərpa edin.' },
  gauge_up: { title: 'Məlumat Göndərmə (Up)', badge: 'Spidometr', accentHex: '#10B981', whatItDoes: 'Cihazdan serverə gedən canlı trafik sürətini (KB/s, MB/s) göstərir.', usageExample: 'Elan və şəkil yükləmələrində yüksəlir.' },
  gauge_down: { title: 'Məlumat Qəbulu (Down)', badge: 'Spidometr', accentHex: A, whatItDoes: 'Serverdən cihaza gələn canlı məlumat axınını göstərir.', usageExample: 'Siyahı və xəritə yenilənmələrində artır.' },
  gauge_ping: { title: 'Anlıq Gecikmə (Ping)', badge: 'Spidometr', accentHex: '#FACC15', whatItDoes: 'Serverlə brauzer arasındakı gediş-gəliş gecikməsini ölçür.', usageExample: '200 ms-dən yuxarı olarsa şəbəkə zəifdir.' },
  gauge_cpu: { title: 'CPU Yükü', badge: 'Canlı Metrika', accentHex: A, whatItDoes: 'Server prosessorunun cari yüklənmə faizini göstərir.', usageExample: '80%-dən yuxarıdırsa əməliyyat yükünü izləyin.' },
  gauge_ram: { title: 'RAM Yaddaş', badge: 'Canlı Metrika', accentHex: '#10B981', whatItDoes: 'Operativ yaddaşın cari istifadəsini göstərir.', usageExample: 'Yüksek olduqda arxa plan proseslərini yoxlayın.' },
  gauge_db: { title: 'Verilənlər Bazası (DB)', badge: 'Canlı Metrika', accentHex: '#A855F7', whatItDoes: 'Saniyədə icra olunan baza/state sorğu sayını göstərir.', usageExample: 'Sinxronizasiya intensivliyini əks etdirir.' },
  gauge_ws: { title: 'WebSocket / SSE', badge: 'Canlı Metrika', accentHex: '#FACC15', whatItDoes: 'Serverə bağlı olan real-vaxt cihaz/kanal sayını göstərir.', usageExample: 'Yeni PC və ya Android qoşulduqda artır.' },
  gauge_api: { title: 'API Cavab Müddəti', badge: 'Canlı Metrika', accentHex: '#F97316', whatItDoes: 'Bütün API endpointlərinin orta cavab vaxtını göstərir.', usageExample: 'Yüksəkdirsə API Gateway qovşağını yoxlayın.' },
  gauge_network: { title: 'Ümumi Şəbəkə Trafiki', badge: 'Canlı Metrika', accentHex: '#EF4444', whatItDoes: 'Gələn və gedən şəbəkə sürətinin cəmini göstərir.', usageExample: 'Real-vaxt trafik yükünü izləməyə imkan verir.' },
  stat_active_users: { title: 'Aktiv İstifadəçilər', badge: 'Sürətli Keçid', accentHex: '#10B981', whatItDoes: 'Hazırda sistemdə aktiv olan istifadəçilərin siyahısını açır.', usageExample: 'Hər sətirdən 360° profilə keçə bilərsiniz.' },
  stat_new_24h: { title: 'Son 24 Saat Yeni', badge: 'Sürətli Keçid', accentHex: A, whatItDoes: 'Son bir gündə qeydiyyatdan keçən yeni üzvləri göstərir.', usageExample: 'Yeni üzvlərin şəhər və rolunu yoxlayın.' },
  stat_system_errors: { title: 'Sistem Xətaları', badge: 'Diaqnostika', accentHex: '#EF4444', whatItDoes: 'Bütün açıq xətaları, audit xəbərdarlıqlarını və çatışmayan qaimələri açır.', usageExample: 'Hər sətrin diaqnostikasını açıb bir kliklə həll edin.' },
  deck_employer: { title: 'İşsahibi Sayı', badge: 'Portal', accentHex: A, whatItDoes: 'Qeydiyyatlı işsahiblərinin ümumi sayını göstərir.', usageExample: 'Klikləyərək Üzvlər bölməsinə keçin.' },
  deck_worker: { title: 'Usta Sayı', badge: 'Portal', accentHex: '#14B8A6', whatItDoes: 'Ustaların ümumi və hazırda onlayn sayını göstərir.', usageExample: 'Klikləyərək usta siyahısını açın.' },
  deck_market: { title: 'Market Sayı', badge: 'Portal', accentHex: '#F59E0B', whatItDoes: 'Qeydiyyatlı tikinti marketləri və aktiv reklam sayını göstərir.', usageExample: 'Klikləyərək vitrinləri yoxlayın.' },
  deck_courier: { title: 'Kuryer Sayı', badge: 'Portal', accentHex: '#EC4899', whatItDoes: 'Kuryerlərin ümumi və canlı onlayn sayını göstərir.', usageExample: 'Klikləyərək kuryer siyahısını açın.' },
  deck_jobs: { title: 'Açıq / İcrada Elan', badge: 'Əməliyyat', accentHex: '#06B6D4', whatItDoes: 'Hazırda açıq və ya icra mərhələsində olan iş elanlarının sayıdır.', usageExample: 'Klikləyərək Elanlar bölməsini açın.' },
  deck_completed: { title: 'Tamamlanan İşlər', badge: 'Əməliyyat', accentHex: '#10B981', whatItDoes: 'PIN təsdiqi ilə uğurla yekunlaşmış işlərin sayıdır.', usageExample: 'Platformanın icra effektivliyini göstərir.' },
  deck_orders: { title: 'Material Sifarişləri', badge: 'Logistika', accentHex: '#F97316', whatItDoes: 'Marketdən ustaya yönəlmiş ümumi sifariş sayını göstərir.', usageExample: 'Klikləyərək Sifarişlər bölməsinə keçin.' },
  deck_staff: { title: 'Aktiv Heyət (8 Rol)', badge: 'İdarəetmə', accentHex: '#FACC15', whatItDoes: 'Aktiv əməkdaşların və ümumi 8 şöbə heyətinin nisbətidir.', usageExample: 'Klikləyərək Direktor panelini açın.' },
  deck_recent_jobs: { title: 'Son Aktiv Elanlar', badge: 'Canlı Lent', accentHex: '#06B6D4', whatItDoes: 'Ən son yaradılmış iş elanlarını qiymət və statusu ilə göstərir.', usageExample: 'Elana klikləyib tam siyahıya keçin.' },
  deck_recent_orders: { title: 'Son Sifarişlər & Dəstək', badge: 'Canlı Lent', accentHex: '#F59E0B', whatItDoes: 'Son material sifarişlərini və dəstək çat müraciətlərini göstərir.', usageExample: 'Operator panelinə bir kliklə keçin.' },
  event_logs_full_audit: { title: 'Tam Audit Jurnalı', badge: 'Keçid', accentHex: '#F59E0B', whatItDoes: 'Bütün zaman möhürlü təhlükəsizlik və əməliyyat qeydlərini açır.', usageExample: 'Kim, nə vaxt və hansı dəyişikliyi etdiyini yoxlayın.' },
  system_sections_grid: { title: 'Sistem Bölmələri', badge: 'Naviqasiya', accentHex: A, whatItDoes: 'Admin panelinin əsas bölmələrinə sürətli kart keçidləridir.', usageExample: 'Dizayn rejimində kartların yerini dəyişə bilərsiniz.' },
  topo_kpi_users: { title: 'Üzvlər / Real Cihazlar', badge: 'Topologiya', accentHex: A, whatItDoes: 'Qeydiyyatlı üzvləri və platforma üzrə real qoşulu cihazları (PC, Android, Apple) göstərir.', usageExample: 'Heç bir təxmini faiz istifadə edilmir — canlı heartbeat sayılır.' },
  topo_kpi_gateway: { title: 'Gateway Throughput', badge: 'Topologiya', accentHex: '#F59E0B', whatItDoes: 'Saniyədəki API sorğu sayını və p95 cavab müddətini göstərir.', usageExample: 'HTTP 5xx yaranarsa qırmızı rəngə keçir.' },
  topo_kpi_db: { title: 'DB Sağlamlıq', badge: 'Topologiya', accentHex: '#3B82F6', whatItDoes: 'CRDT state saxlama qatının sağlamlıq faizini və gecikməsini göstərir.', usageExample: '100% sağlamlıq sinxron bazanı göstərir.' },
  topo_kpi_cache: { title: 'Keş & WebSocket', badge: 'Topologiya', accentHex: '#14B8A6', whatItDoes: 'Keş uğur faizini (Hit Rate) və aktiv canlı kanal sayını göstərir.', usageExample: 'Ping artarsa şəbəkəni yoxlayın.' },
  topo_kpi_errors: { title: 'Xəta / 5xx Dərəcəsi', badge: 'Diaqnostika', accentHex: '#EF4444', whatItDoes: 'Açıq xəta və çatışmayan qaimə faizini göstərir. Kliklədikdə diaqnostika pəncərəsi açılır.', usageExample: 'Üzərinə klikləyib xətanın səbəbini və həllini görün.' },
  topo_kpi_uptime: { title: 'Uptime & Sistem Yükü', badge: 'Topologiya', accentHex: '#10B981', whatItDoes: 'Sistemin fasiləsiz işləmə faizini (SLA) və CPU/RAM nisbətini göstərir.', usageExample: '99%+ uptime sabit işi göstərir.' },
  pro_finance_csv: { title: 'Üzləşdirmə CSV İxrac', badge: 'İxrac', accentHex: '#10B981', whatItDoes: 'Gündəlik cüzdan, qaimə və imtina sifariş xülasəsini CSV faylı kimi endirir.', usageExample: 'Mühasibat hesabatı üçün yükləyin.' },
  pro_finance_anomalies: { title: 'Anomaliya & Qaimə Risk Siyahısı', badge: 'Nəzarət', accentHex: '#EF4444', whatItDoes: 'Çatışmayan qaimə və imtina edilən sifarişləri ayrıca göstərir və 1 kliklə bərpa imkanı verir.', usageExample: 'Hər sətrə klikləyib diaqnostikanı görün və bərpa edin.' },
  pro_dispute_export: { title: 'Sübut Paketini Yüklə (JSON)', badge: 'İxrac', accentHex: '#A855F7', whatItDoes: 'Seçilmiş elana aid sifariş, qaimə, rəy və PIN statusunu JSON faylı kimi endirir.', usageExample: 'Hüquqi/arbitraj arxivləmə üçün istifadə edin.' },
  pro_dispute_queue: { title: 'Ləğv & Şikayət Risk Növbəsi', badge: 'Arbitraj', accentHex: '#F97316', whatItDoes: 'Ləğv edilən işlər, imtina sifarişləri və 1–2★ rəyləri avtomatik toplayır.', usageExample: '"Arbitraja Ötür" ilə işi dərhal qərar formasına doldurun.' },
  pro_hr_csv: { title: 'Heyət CSV İxrac', badge: 'İxrac', accentHex: '#14B8A6', whatItDoes: 'Bütün 8 şöbə əməkdaşının növbə, status, icra sayı və icazə cədvəlini endirir.', usageExample: 'HR hesabatlılığı üçün istifadə edin.' },
  pro_hr_reminder: { title: '1-Klik HR Xatırlatma', badge: 'Bildiriş', accentHex: '#14B8A6', whatItDoes: 'Seçilmiş əməkdaşa və ya bütün heyətə rəsmi növbə və SLA xatırlatma bildirişi göndərir.', usageExample: 'Növbə dəyişikliyi öncəsi komandaya xəbərdarlıq göndərin.' },
  pro_kyc_markets: { title: 'Tərəfdaş Market Performansı', badge: 'KYB / Market', accentHex: '#F59E0B', whatItDoes: 'Hər marketin aktiv reklam sayı, sifariş sayı və çatdırılma icra faizini göstərir.', usageExample: 'Aşağı icra faizi olan marketlərlə əlaqə saxlayın.' },
  subtab_users_header: { title: 'Üzvlər & Tərəfdaşlar İdarəetməsi', badge: 'Bölmə', accentHex: A, whatItDoes: 'Bütün rollar üzrə istifadəçi axtarışı, filtr, status dəyişikliyi və 360° profil baxışı.', usageExample: 'İstənilən üzvün kartını açıb fəaliyyətini yoxlayın.' },
  subtab_finance_header: { title: 'Maliyyə & Qaimələr Bölməsi', badge: 'Bölmə', accentHex: '#10B981', whatItDoes: 'Cüzdan dövriyyəsi, rəsmi çek/qaimələr və çatışmayan sənədlərin bərpası.', usageExample: 'Xətalı qaiməyə klikləyib diaqnostikanı açın.' },
  subtab_jobs_header: { title: 'Elanlar, Sifarişlər & Rəylər', badge: 'Bölmə', accentHex: A, whatItDoes: 'İş elanlarını, material sifarişlərini və müştəri rəylərini idarə və moderasiya edir.', usageExample: 'Status filtrləri ilə aktiv işləri ayırın.' },
  subtab_menu_header: { title: 'Admin Alətlər Menyusu', badge: 'Bölmə', accentHex: '#14B8A6', whatItDoes: 'Gündəlik hesabat, bildiriş, təhlükəsizlik və texniki baxım kartlarını cəmləyir.', usageExample: 'İstənilən kartı açıb funksiyanı icra edin.' },
  subtab_roles_header: { title: 'Yetkiləndirmə & 8 Şöbə RBAC', badge: 'Bölmə', accentHex: '#F59E0B', whatItDoes: '8 vəzifənin giriş məlumatlarını və 20 qranulyar icazəsini idarə edir.', usageExample: 'İcazələri açarkən/bağlayarkən sual işarəsindən izahına baxın.' },
  subtab_themes_header: { title: 'Tema & Görünüş Mərkəzi', badge: 'Bölmə', accentHex: '#A855F7', whatItDoes: 'Admin panelinin rəng palitrasını və arxa plan kontrastını dəyişir.', usageExample: 'Seçiminiz dərhal yadda saxlanılır.' },
  subtab_system_header: { title: 'Sistem Parametrləri & Audit', badge: 'Bölmə', accentHex: A, whatItDoes: 'Sanksiyalar, CMS mətni, rəsmi məktublar və audit jurnalını idarə edir.', usageExample: 'Bütün dəyişikliklər zaman möhürü ilə qeydə alınır.' },
  subtab_profile_header: { title: 'Admin Hesab Profili', badge: 'Bölmə', accentHex: '#A855F7', whatItDoes: 'Giriş etmiş Admin/SuperAdmin profili, şifrə yeniləmə və aktiv sessiya məlumatı.', usageExample: 'Təhlükəsizlik üçün şifrəni mütəmadi yeniləyin.' },
  subtab_layout_header: { title: 'Düzülüş & Dizayn Redaktoru', badge: 'Bölmə', accentHex: '#F59E0B', whatItDoes: 'Bölmə kartlarının sırasını dəyişməyə, qovluq yaratmağa və gizlətməyə imkan verir.', usageExample: 'Düzülüşü tənzimləyib "Təsdiqlə" düyməsini sıxın.' },
  admin_map_section: { title: 'Admin Canlı Xəritə Bölməsi', badge: 'Xəritə', accentHex: '#10B981', whatItDoes: 'Real vaxtda qoşulu cihazların IP mövqeyini, elanları, kuryerləri və marketləri interaktiv xəritədə göstərir.', usageExample: 'Aşağıdakı siyahıdan istənilən cihazı seçib xəritədə fokuslayın.' },
  audit_search: { title: 'Audit Jurnalı Axtarışı', badge: 'Axtarış', accentHex: '#F59E0B', whatItDoes: 'Qaimə kodu, seriya nömrəsi, elan nömrəsi, köçürmə ID-si və ya audit açarı ilə aidiyyatı əməliyyatı dərhal tapır.', usageExample: 'Xəta pəncərəsindən kopyaladığınız kodu buraya yapışdırın.' },
  error_autofix: { title: 'Avtomatik Düzəlt', badge: 'Bərpa', accentHex: '#10B981', whatItDoes: 'Çatışmayan qaimələri bərpa edir, açıq sistem xətalarını bağlayır və sinxronizasiyanı avtomatik yeniləyir.', usageExample: 'Bir kliklə bütün bərpa edilə bilən xətaları aradan qaldırın.' },
  device_show_on_map: { title: 'Xəritədə Yerini Göstər', badge: 'Mövqe', accentHex: '#38BDF8', whatItDoes: 'Admin / SuperAdmin Xəritə bölməsini açıb seçilmiş cihazın IP/GPS koordinatına dərhal fokuslanır.', usageExample: 'Cihazın hansı bölgədən qoşulduğunu yoxlayın.' },
  staff_exchange_hub: { title: 'Vəzifələrarası Mübadilə Mərkəzi', badge: 'Bütün Rollar', accentHex: '#D4A017', whatItDoes: 'Operator, Direktor, Marketinq, Maliyyə, KYC, HR, Moderasiya, Arbitraj, Admin və SuperAdmin arasında yazışma, fayl mübadiləsi, təsdiq və iş yönləndirmə aparır.', usageExample: 'Hər sənədə avtomatik EX- seriya kodu verilir və Audit Jurnalına yazılır.' },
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
