import { AdminInfoHelpButton, type AdminHelpModalContent } from './AdminInfoHelpButton.tsx';

export type AdminCornerHelpKey =
  | 'back_to_admin'
  | 'tab_overview'
  | 'tab_users'
  | 'tab_finance'
  | 'tab_jobs'
  | 'tab_map'
  | 'tab_exchange'
  | 'tab_archive'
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
  | 'panel_security_cyber'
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
  | 'staff_exchange_hub'
  // Limitsiz İdarəetmə
  | 'unlimited_header'
  | 'unlimited_tab_texts'
  | 'unlimited_tab_blocks'
  | 'unlimited_tab_controls'
  | 'unlimited_tab_backup'
  | 'unlimited_live_preview'
  | 'unlimited_cms_editor'
  | 'unlimited_cms_save'
  | 'unlimited_cms_reset'
  | 'unlimited_cms_catalog'
  | 'unlimited_block_creator'
  | 'unlimited_block_list'
  | 'unlimited_feature_switches'
  | 'unlimited_global_limits'
  | 'unlimited_backup_export'
  | 'unlimited_emergency_lock'
  | 'unlimited_blueprints_list'
  // Admin Xəritə
  | 'map_filter_devices'
  | 'map_filter_jobs'
  | 'map_filter_couriers'
  | 'map_filter_markets'
  | 'map_gps_refresh'
  | 'map_daylight_toggle'
  | 'map_provider_switch'
  | 'map_fit_all'
  | 'map_city_presets'
  | 'map_zoom_controls'
  | 'map_devices_panel'
  // Missing Admin sub-sections & controls
  | 'themes_header'
  | 'themes_card'
  | 'menu_tools_header'
  | 'menu_tool_card'
  | 'tasks_header'
  | 'tasks_create_form'
  | 'tasks_list'
  | 'duties_header'
  | 'duties_tab_roles'
  | 'duties_tab_admin'
  | 'duties_tab_professions'
  | 'metric_detail_header'
  | 'metric_detail_chart'
  | 'sys_tab_sanctions'
  | 'sys_tab_cms'
  | 'sys_tab_letters'
  | 'sys_tab_office'
  | 'sys_tab_audit'
  | 'sys_tab_super'
  | 'sys_undo_btn'
  | 'admin_top_sync_btn'
  | 'super_create_admin'
  | 'super_admins_list'
  | 'super_operators_center'
  | 'inspector_360_header'
  | 'exchange_composer'
  | 'exchange_filters'
  // Arxiv
  | 'archive_search'
  | 'archive_filter'
  | 'archive_add'
  | 'archive_restore'
  | 'archive_export'
  | 'archive_sync'
  // HR Suite
  | 'hr_tab_core'
  | 'hr_tab_contracts'
  | 'hr_tab_payroll'
  | 'hr_tab_attendance'
  | 'hr_tab_leave'
  | 'hr_tab_ats'
  | 'hr_tab_compliance'
  | 'hr_tab_analytics'
  | 'hr_send_finance'
  | 'hr_archive_order'
  // Security SOC
  | 'sec_admin_overview'
  | 'sec_threats'
  | 'sec_topology_map'
  | 'sec_audit_chain'
  | 'sec_ip_sanctions'
  | 'sec_lockdown'
  | 'sec_export'
  | 'sec_new_incident'
  // AI AGENT & AI DEDEKTİV
  | 'sec_ai_agent'
  | 'sec_ai_agent_auto'
  | 'sec_ai_agent_scan'
  | 'sec_ai_agent_mitigate'
  | 'sec_ai_agent_sim'
  | 'sec_ai_agent_cmd'
  | 'sec_ai_detective'
  | 'sec_ai_detective_run'
  | 'sec_ai_detective_osint'
  | 'sec_ai_detective_dossier'
  | 'sec_ai_detective_export'
  | 'sec_ai_detective_archive'
  | 'sec_ai_detective_escalate'
  | 'sec_rate_limit'
  | 'sec_firewall_toggle'
  | 'sec_xss_toggle'
  | 'sec_maint_toggle'
  | 'sec_audit_repair'
  | 'sec_ip_block_btn'
  | 'sec_user_sanction_btn'
  // Limitsiz İdarəetmə (Tam ? əhatəsi)
  | 'unlimited_tab_presets'
  | 'unlimited_cms_edited_filter'
  | 'unlimited_cms_edit_row'
  | 'unlimited_cms_reset_row'
  | 'unlimited_block_save'
  | 'unlimited_block_duplicate'
  | 'unlimited_block_edit_btn'
  | 'unlimited_block_move_btn'
  | 'unlimited_block_toggle_btn'
  | 'unlimited_block_delete_btn'
  | 'unlimited_block_filter'
  | 'unlimited_feature_toggle_btn'
  | 'unlimited_save_limits_btn'
  | 'unlimited_backup_import'
  | 'unlimited_archive_snapshot'
  | 'unlimited_preset_apply'
  | 'unlimited_ai_bridge'
  | 'unlimited_blueprint_delete';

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
  panel_security_cyber: {
    title: 'Təhlükəsizlik & Kiber Müdafiə (SOC)',
    badge: 'Vəzifə Paneli',
    accentHex: '#22D3EE',
    whatItDoes: 'Admin canlı göstəriciləri, kiber hücum monitorinqi, IP blok, SHA-256 audit zəncir təmiri və fövqəladə kilid mərkəzi.',
    usageExample: 'Təhdidləri izləyin, IP bloklayın və bir kliklə Admin Əsas bölməsinə keçin.',
  },
  tab_archive: {
    title: 'Sistem Arxivi (Admin & SuperAdmin)',
    badge: 'Sol Menyu',
    accentHex: '#D4A017',
    whatItDoes: 'Bütün sistem və vəzifə panellərindən tamamlanmış elan, qaimə, arbitraj, HR əmri, sanksiya və SOC hadisələrini sinxron arxivləyir.',
    usageExample: 'Kod və ya kateqoriya ilə köhnə sənədi tapın, bərpa edin və ya CSV/JSON ixrac edin.',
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
  // Limitsiz İdarəetmə
  unlimited_header: { title: 'Limitsiz İdarəetmə Mərkəzi', badge: 'Super Nəzarət', accentHex: '#FACC15', whatItDoes: 'Proqramdakı bütün mətnləri, dinamik blokları, modul açarlarını, fövqəladə qıfılı və ehtiyat JSON ixracını tək mərkəzdən idarə edir.', usageExample: 'Yuxarıdakı 4 tab arasında keçid edib canlı önizləməyə baxın.' },
  unlimited_tab_texts: { title: 'Mətnlər Redaktoru', badge: 'Tab', accentHex: '#F59E0B', whatItDoes: 'Proqramdakı istənilən düymə, başlıq və bildiriş mətnini yenidən yığmadan canlı dəyişməyə imkan verir.', usageExample: 'Açar sözü seçin, yeni mətni yazın və yadda saxlayın.' },
  unlimited_tab_blocks: { title: 'Dinamik Bloklar', badge: 'Tab', accentHex: A, whatItDoes: 'İstənilən portalda yeni kart, kampaniya bloku və ya elan bölməsi yaradıb sırasını və görünürlüyünü idarə edir.', usageExample: 'Hər bloku sonradan redaktə edə, gizlədə və ya silə bilərsiniz.' },
  unlimited_tab_controls: { title: 'Sistem Qaydaları', badge: 'Tab', accentHex: '#10B981', whatItDoes: 'Qeydiyyat, elan paylaşımı, market sifarişi, kuryer çatdırılması, çat və rəy modullarını real vaxtda açıb-bağlayır.', usageExample: 'Komissiya faizini, axtarış radiusunu və üst banneri buradan tənzimləyin.' },
  unlimited_tab_backup: { title: 'İxrac & Ehtiyat Mərkəzi', badge: 'Tab', accentHex: '#A855F7', whatItDoes: 'Bütün admin tənzimləmələrini JSON faylı kimi endirir, 1-klik fövqəladə fasilə açır və Pult elementlərini izləyir.', usageExample: 'Böyük dəyişiklikdən əvvəl JSON ehtiyat nüsxəsini yükləyin.' },
  unlimited_live_preview: { title: 'Canlı Önizləmə', badge: 'Real-Vaxt', accentHex: '#06B6D4', whatItDoes: 'Dəyişdiyiniz banner, mətn, blok, komissiya və radius dəyərlərinin tətbiqdə necə görünəcəyini dərhal əks etdirir.', usageExample: 'Yadda saxlamazdan öncə nəticəni burada yoxlayın.' },
  unlimited_cms_editor: { title: 'Mətn & Düymə Adı Redaktoru', badge: 'CMS', accentHex: '#F59E0B', whatItDoes: 'Seçilmiş tərcümə açarının canlı dəyərini dəyişdirir və dərhal bütün istifadəçilərə tətbiq edir.', usageExample: 'Məsələn: "nav.menu" açarını seçib yeni ad yazın.' },
  unlimited_cms_save: { title: 'Mətni Yadda Saxla', badge: 'Əməliyyat', accentHex: '#10B981', whatItDoes: 'Yeni mətn dəyişikliyini sistem yaddaşına yazır və Audit Jurnalında qeyd edir.', usageExample: 'Yanlışlıq olarsa "Hamısını sıfırla" ilə geri qaytara bilərsiniz.' },
  unlimited_cms_reset: { title: 'Bütün Mətnləri Sıfırla', badge: 'Bərpa', accentHex: '#EF4444', whatItDoes: 'Əl ilə dəyişdirilmiş bütün mətnləri proqramın ilkin standart variantına qaytarır.', usageExample: 'Yalnız hamısını silmək istədikdə basın.' },
  unlimited_cms_catalog: { title: 'Proqram Yazıları Kataloqu', badge: 'Axtarış', accentHex: A, whatItDoes: 'Azərbaycan dilindəki bütün interfeys açarlarını axtarıb bir kliklə redaktə formasına yükləyir.', usageExample: 'Axtarışda "Xəritə" və ya "Elan" yazaraq açarı tapın.' },
  unlimited_block_creator: { title: 'Yeni Limitsiz Bölmə / Kart', badge: 'Konstruktor', accentHex: A, whatItDoes: 'Seçilmiş rol və yerləşmə (Əsas / Menyu / Üst Zolaq) üçün yeni dinamik kart yaradır və ya mövcud bloku yeniləyir.', usageExample: 'Başlıq və təsvir yazıb "Bloku Əlavə Et" düyməsini sıxın.' },
  unlimited_block_list: { title: 'Aktiv Dinamik Bloklar Siyahısı', badge: 'Siyahı', accentHex: '#F59E0B', whatItDoes: 'Yaradılmış blokların sırasını yuxarı/aşağı dəyişməyə, redaktə etməyə, gizlətməyə və silməyə imkan verir.', usageExample: 'Qələm ikonu ilə bloku formaya yükləyib yeniləyin.' },
  unlimited_feature_switches: { title: 'Qlobal Modul Açarları', badge: 'Nəzarət', accentHex: '#10B981', whatItDoes: '6 əsas platforma axınını (qeydiyyat, elan, market, kuryer, çat, rəy) anında aktiv və ya deaktiv edir.', usageExample: 'Texniki iş zamanı yalnız müvafiq modulu müvəqqəti dayandırın.' },
  unlimited_global_limits: { title: 'Komissiya, Radius & Banner', badge: 'Limitlər', accentHex: '#FACC15', whatItDoes: 'Xidmət komissiyasını (%), maksimum axtarış radiusunu (km) və bütün istifadəçilərə görünən üst elan zolağını dəyişir.', usageExample: 'Banner boş qalarsa üst zolaq avtomatik gizlənir.' },
  unlimited_backup_export: { title: 'Konfiqurasiya JSON İxracı', badge: 'Ehtiyat', accentHex: A, whatItDoes: 'Bütün mətn düzəlişləri, dinamik bloklar, modul açarları və limitləri JSON faylı kimi kompüterə endirir.', usageExample: 'Gələcək bərpa və arxiv üçün saxlayın.' },
  unlimited_emergency_lock: { title: 'Fövqəladə Texniki Fasilə', badge: 'Təcili Qıfıl', accentHex: '#EF4444', whatItDoes: 'Bir kliklə texniki baxım bannerini aktivləşdirib yeni qeydiyyat və elan paylaşımını müvəqqəti bağlayır/açır.', usageExample: 'Server yeniləməsi və ya təcili təhlükəsizlik zamanı istifadə edin.' },
  unlimited_blueprints_list: { title: 'Pult Konstruktor Elementləri', badge: 'Pult', accentHex: '#D4AF37', whatItDoes: 'Dizayn Pultundan yaradılmış bütün ekran-bağlı düymə və bölmələrin (WL-BTN / WL-SEC) siyahısını göstərir.', usageExample: 'Lazım olmayan elementləri buradan bir kliklə silə bilərsiniz.' },
  // Admin Xəritə
  map_filter_devices: { title: 'Cihazlar Qatı', badge: 'Xəritə Filtr', accentHex: A, whatItDoes: 'PC, Android və Apple qoşulu cihaz markerlərini xəritədə göstərir və ya gizlədir.', usageExample: 'Yalnız real qoşulmaları izləmək üçün aktiv saxlayın.' },
  map_filter_jobs: { title: 'Elanlar Qatı', badge: 'Xəritə Filtr', accentHex: '#F59E0B', whatItDoes: 'Aktiv və təyin olunmuş iş elanlarını (# nömrəsi ilə) xəritədə göstərir.', usageExample: 'Təcili elanlar qırmızı rəngdə seçilir.' },
  map_filter_couriers: { title: 'Kuryerlər Qatı', badge: 'Xəritə Filtr', accentHex: '#14B8A6', whatItDoes: 'Canlı kuryer çağırışlarını və onların cari koordinatlarını (K) göstərir.', usageExample: 'Çatdırılma sıxlığını izləmək üçün istifadə edin.' },
  map_filter_markets: { title: 'Marketlər Qatı', badge: 'Xəritə Filtr', accentHex: '#F97316', whatItDoes: 'Qeydiyyatlı tikinti marketlərini (M) xəritədə işarələyir.', usageExample: 'Marketlərin bölgələr üzrə paylanmasını yoxlayın.' },
  map_gps_refresh: { title: 'Dəqiq GPS Yenilə', badge: 'Geolokasiya', accentHex: '#10B981', whatItDoes: 'Brauzerdən yüksək dəqiqlikli GPS koordinatını yenidən istəyir və server telemetriyası ilə sinxronlaşdırır.', usageExample: 'GPS icazəsi verilməzsə real IP mövqeyi istifadə edilir.' },
  map_daylight_toggle: { title: 'Gündüz / Gecə Rejimi', badge: 'Görünüş', accentHex: '#FACC15', whatItDoes: 'Xəritə altlığını aydın Gündüz və ya tünd Obsidian Gecə üslubuna keçirir.', usageExample: 'İşıqlı otaqda Gündüz, gecə növbəsində Gecə seçin.' },
  map_provider_switch: { title: 'Xəritə Provayderi', badge: 'Mənbə', accentHex: A, whatItDoes: 'Google Maps, OpenStreetMap, Esri və ya daxili Oflayn Bakı vektor xəritəsi arasında canlı keçid edir.', usageExample: 'İnternet zəiflədikdə "Oflayn" rejiminə keçin.' },
  map_fit_all: { title: 'Hamısını Göstər', badge: 'Kamera', accentHex: '#10B981', whatItDoes: 'Xəritə kamerasını ekrandakı bütün görünən cihaz, elan, kuryer və marketləri əhatə edəcək səviyyəyə gətirir.', usageExample: 'Uzaqlaşdıqda və ya fokus itdikdə bir kliklə hamısını görün.' },
  map_city_presets: { title: 'Şəhər Keçidləri', badge: 'Sürətli Fokus', accentHex: '#14B8A6', whatItDoes: 'Xəritə mərkəzini dərhal Bakı, Sumqayıt, Gəncə, Şuşa və ya Naxçıvana yönəldir.', usageExample: 'Regionlardakı aktivliyi tez yoxlayın.' },
  map_zoom_controls: { title: 'Yaxınlaşdır / Uzaqlaşdır', badge: 'Zoom', accentHex: A, whatItDoes: 'Xəritə miqyasını sabit +1 / -1 addımla idarə edir və cari Zoom səviyyəsini göstərir.', usageExample: 'Siçan təkəri ilə də geri sıçrama olmadan zoom edə bilərsiniz.' },
  map_devices_panel: { title: 'Qoşulu Cihazlar & IP Siyahısı', badge: 'Real-Vaxt', accentHex: A, whatItDoes: 'Bütün aktiv cihazların platformasını, IP ünvanını, dəqiqlik mənbəyini (GPS/IP/Lokal) və koordinatlarını siyahılayır.', usageExample: '"Xəritədə Göstər" düyməsi kameranı həmin cihaza yönəldir.' },
  // Missing Admin sub-sections & controls
  themes_header: { title: 'Qlobal Tema & Dizayn Mərkəzi', badge: 'Görünüş', accentHex: '#A855F7', whatItDoes: 'Bütün proqram və Admin paneli üçün rəng, kontrast, kart və struktur stilini seçir.', usageExample: '5 peşəkar temadan birini seçərək dərhal tətbiq edin.' },
  themes_card: { title: 'Tema Seçim Kartı', badge: 'Stil', accentHex: '#D4AF37', whatItDoes: 'Seçilmiş temanın rəng palitrasını, gündüz/gecə kontrastını və kart üslubunu canlı aktivləşdirir.', usageExample: 'Kart üzərinə toxunun — dəyişiklik avtomatik yadda saxlanılır.' },
  menu_tools_header: { title: 'Admin Menyu Alətləri', badge: 'Bölmə', accentHex: '#14B8A6', whatItDoes: 'Təhlükəsizlik, vəzifələr, mübahisələr, hesabatlar və qısa keçid alətlərini qruplaşdırır.', usageExample: 'Lazımi kateqoriyanı açıb əməliyyat alətinə keçin.' },
  menu_tool_card: { title: 'Alət Kartı', badge: 'Keçid', accentHex: A, whatItDoes: 'Seçilmiş idarəetmə, hesabat və ya təhlükəsizlik modulunu dərhal açır.', usageExample: 'Dizayn rejimində kartların yerini dəyişə bilərsiniz.' },
  tasks_header: { title: 'Admin Tapşırıqlar Mərkəzi', badge: 'İdarəetmə', accentHex: '#10B981', whatItDoes: 'Gözləyən yoxlama, qaimə, şikayət və sistem tapşırıqlarını yaradıb əməkdaşlara təyin edir.', usageExample: 'Açıq xəta və çatışmayan qaimələrə buradan birbaşa keçin.' },
  tasks_create_form: { title: 'Yeni Tapşırıq Forması', badge: 'Yarat', accentHex: A, whatItDoes: 'Kateqoriya, vaciblik və məsul admin seçərək yeni tapşırıq əlavə edir.', usageExample: 'Başlıq yazıb "Əlavə et" düyməsini sıxın.' },
  tasks_list: { title: 'Tapşırıqlar Siyahısı', badge: 'İcra', accentHex: '#F59E0B', whatItDoes: 'Tapşırıqları Gözləyir → İcrada → Tamamlandı mərhələləri üzrə irəli aparır.', usageExample: 'Filtr və axtarışla gecikən işləri ayırın.' },
  duties_header: { title: 'Vəzifələr & Peşə Kataloqu', badge: 'Struktur', accentHex: A, whatItDoes: 'Platforma portalları, admin rolları və peşə kateqoriyalarının aktivliyini idarə edir.', usageExample: 'İstənilən peşəni müvəqqəti deaktiv edə və ya aça bilərsiniz.' },
  duties_tab_roles: { title: 'Portal Vəzifələri', badge: 'Tab', accentHex: '#14B8A6', whatItDoes: 'İşsahibi, Usta, Market, Kuryer və Şirkət portallarının canlı statistikasını göstərir.', usageExample: 'Kartdan həmin rolun üzvlərinə keçin.' },
  duties_tab_admin: { title: 'Admin & İdarə Heyəti Rolları', badge: 'Tab', accentHex: '#F59E0B', whatItDoes: 'Operator, Maliyyə, Audit və SuperAdmin şöbələrinin səlahiyyət xülasəsini göstərir.', usageExample: 'Müvafiq idarəetmə bölməsinə birbaşa keçin.' },
  duties_tab_professions: { title: 'Peşə Kateqoriyaları', badge: 'Tab', accentHex: A, whatItDoes: 'Sistemdəki bütün usta peşələrini axtarıb aktiv/passiv etməyə imkan verir.', usageExample: 'İstifadə edilməyən kateqoriyanı müvəqqəti bağlayın.' },
  metric_detail_header: { title: 'Metrika Ətraflı Baxış', badge: 'Telemetriya', accentHex: A, whatItDoes: 'Seçilmiş spidometrin canlı dəyərini, dinamikasını və performans statusunu böyük formada göstərir.', usageExample: 'Geri düyməsi ilə Əsas İcmala qayıdın.' },
  metric_detail_chart: { title: 'Canlı Zaman Qrafiki', badge: 'Dinamika', accentHex: '#10B981', whatItDoes: 'Seçilmiş göstəricinin son ölçmələrdəki dəyişmə trendini vizuallaşdırır.', usageExample: 'Sıçrayışları vaxtında müəyyən edin.' },
  sys_tab_sanctions: { title: 'Sanksiya & Ban', badge: 'Sistem Tab', accentHex: '#EF4444', whatItDoes: 'Aktiv xəbərdarlıqları, müvəqqəti blokları və ban qərarlarını idarə edir.', usageExample: 'Məhdudiyyəti qaldırmaq üçün buradan baxın.' },
  sys_tab_cms: { title: 'Limitsiz İdarəetmə', badge: 'Sistem Tab', accentHex: '#FACC15', whatItDoes: 'Canlı mətn redaktoru, dinamik bloklar, modul açarları, fövqəladə qıfıl və ehtiyat JSON ixracını açır.', usageExample: 'Bütün qlobal parametrlər buradadır.' },
  sys_tab_letters: { title: 'İdarə Heyəti Məktubları', badge: 'Sistem Tab', accentHex: '#A855F7', whatItDoes: 'Rəsmi bildiriş, xəbərdarlıq və təklif məktublarını göndərir və tarixçəni göstərir.', usageExample: 'Çatlardan ayrı rəsmi yazışma üçündür.' },
  sys_tab_office: { title: 'Ofis & Ayarlar', badge: 'Sistem Tab', accentHex: '#10B981', whatItDoes: 'Rəsmi ofis ünvanı, əlaqə kanalları və əsas platforma ayarlarını yeniləyir.', usageExample: 'Ofis ünvanını dəyişib yadda saxlayın.' },
  sys_tab_audit: { title: 'Kriptoqrafik Audit Jurnalı', badge: 'Sistem Tab', accentHex: A, whatItDoes: 'Bütün dəyişiklikləri zaman möhürü və hash zənciri ilə axtarışlı şəkildə saxlayır.', usageExample: 'Kod və ya seriya nömrəsi ilə sənəd tapın.' },
  sys_tab_super: { title: 'Super Admin · Adminlər', badge: 'Sistem Tab', accentHex: '#F59E0B', whatItDoes: 'Alt-admin hesablarını yaradır, icazələrini idarə edir və fəaliyyətini izləyir.', usageExample: 'Yalnız Super Adminə görünür.' },
  sys_undo_btn: { title: 'Geri Al (Undo)', badge: 'Təhlükəsizlik', accentHex: '#FACC15', whatItDoes: 'Sistem və Limitsiz İdarəetmədə edilən son konfiqurasiya dəyişikliyini 1 kliklə geri qaytarır.', usageExample: 'Səhv dəyişiklikdən dərhal sonra sıxın.' },
  admin_top_sync_btn: { title: 'Canlı Sinxronizasiya (Yenilə)', badge: 'Sinxron', accentHex: '#10B981', whatItDoes: 'Serverdən ən son istifadəçi, elan, sifariş, cihaz və telemetriya məlumatlarını dərhal çəkir.', usageExample: 'Dəyişiklikdən sonra anında yoxlamaq üçün basın.' },
  super_create_admin: { title: 'Yeni Alt-Admin Yarat', badge: 'Super Admin', accentHex: '#F59E0B', whatItDoes: 'Login, parol və qranulyar icazələrlə yeni köməkçi admin hesabı əlavə edir.', usageExample: 'Hər adminə yalnız lazım olan səlahiyyəti verin.' },
  super_admins_list: { title: 'Bütün Adminlər Siyahısı', badge: 'Super Admin', accentHex: '#F59E0B', whatItDoes: 'Aktiv və bloklanmış alt-adminləri, son fəaliyyət və icazə saylarını göstərir.', usageExample: 'İstənilən adminin icazəsini canlı yeniləyin.' },
  super_operators_center: { title: 'Operatorlar Nəzarət Mərkəzi', badge: 'Super Admin', accentHex: '#06B6D4', whatItDoes: 'Operatorların onlayn statusunu, cavab sayını və aktiv söhbət yükünü izləyir.', usageExample: 'Növbə yükünü balanslaşdırın.' },
  inspector_360_header: { title: '360° İstifadəçi Müfəttişi', badge: 'Profil', accentHex: A, whatItDoes: 'Seçilmiş üzvün profili, cüzdanı, elanları, sifarişləri, rəyləri və sanksiyalarını tək pəncərədə göstərir.', usageExample: 'Qərar çıxarmazdan öncə tam tarixçəni yoxlayın.' },
  exchange_composer: { title: 'Yeni Mübadilə Göndər', badge: 'Əlaqə', accentHex: '#D4A017', whatItDoes: 'İstənilən vəzifə roluna EX- seriya nömrəli mesaj, fayl əlavəsi və ya təsdiq sorğusu göndərir.', usageExample: 'Sənədi yönləndirmək üçün hədəf rolu seçin.' },
  exchange_filters: { title: 'Mübadilə Filtrləri', badge: 'Axtarış', accentHex: A, whatItDoes: 'Gələn, göndərilən və təsdiq gözləyən sənədləri dərhal ayırır.', usageExample: 'Axtarışa EX- kodunu yazıb sənədi tapın.' },
  // Arxiv
  archive_search: { title: 'Arxiv Axtarışı', badge: 'Arxiv', accentHex: '#D4A017', whatItDoes: 'Referans kodu (JOB-, EMR-, SOC-, EX-, ARB-), başlıq, mənbə rol və icraçı üzrə bütün arxivdə axtarış edir.', usageExample: 'Kodunu yapışdırıb aidiyyati sənədi dərhal tapın.' },
  archive_filter: { title: 'Arxiv Kateqoriya & Status Filtri', badge: 'Arxiv', accentHex: A, whatItDoes: 'Elan, qaimə, arbitraj, sanksiya, dəstək, mübadilə, HR və təhlükəsizlik arxivlərini süzgəcdən keçirir.', usageExample: 'Yalnız "HR & Kadr Əmrləri" və ya "Bərpa edilmiş" qeydləri göstərin.' },
  archive_add: { title: 'Yeni Manual Arxiv Qeydi', badge: 'Arxiv', accentHex: '#10B981', whatItDoes: 'Admin və ya Super Admin tərəfindən xüsusi sənəd, qərar və ya qeydi birbaşa arxivə əlavə edir.', usageExample: 'Rəsmi protokol nömrəsi ilə arxivləmə yaradın.' },
  archive_restore: { title: 'Arxivdən Bərpa Et', badge: 'Arxiv', accentHex: '#10B981', whatItDoes: 'Arxivlənmiş qeydi silmədən "Bərpa edilib" statusuna keçirir və Audit jurnalına yazır.', usageExample: 'Səhvən arxivlənmiş qeydi geri qaytarmaq üçün sıxın.' },
  archive_export: { title: 'Arxiv İxracı (JSON / CSV)', badge: 'Arxiv', accentHex: A, whatItDoes: 'Süzgəcdən keçirilmiş arxiv siyahısını CSV (Excel) və ya JSON faylı kimi endirir.', usageExample: 'Rəhbərlik hesabatı üçün arxiv kopyası çıxarın.' },
  archive_sync: { title: 'Sinxron Sistem Arxivi', badge: 'Sinxron', accentHex: '#10B981', whatItDoes: 'Bütün 8+ moduldan (Elan, Qaimə, Arbitraj, Sanksiya, Operator, Mübadilə, HR, SOC) avtomatik sinxron məlumat çəkir.', usageExample: 'HR-də verilən hər əmr və SOC-da bağlanan hadisə buraya düşür.' },
  // HR Suite
  hr_tab_core: { title: 'Ştat Cədvəli & İşçi Dosyesi', badge: 'HR Modul 1/8', accentHex: '#14B8A6', whatItDoes: 'Bütün 9 şöbə rolunun əməkdaş dosyesini, FİN, iş rejimi (Ofis/Remote/Hibrid), növbə və maaşını idarə edir.', usageExample: 'İstənilən əməkdaşın maaşını və ya iş rejimini yeniləyin.' },
  hr_tab_contracts: { title: 'ƏMAS Müqavilələr & Əmrlər', badge: 'HR Modul 2/8', accentHex: '#14B8A6', whatItDoes: 'ƏMAS qeydiyyatı, ASAN/SİMA İmza hazırlığı, maddi məsuliyyət və rəsmi HR əmrlərini idarə edir.', usageExample: 'Verilən hər əmr avtomatik Arxivə göndərilir.' },
  hr_tab_payroll: { title: 'Əməkhaqqı & 2026 AR Vergi', badge: 'HR Modul 3/8', accentHex: '#10B981', whatItDoes: '2026 Azərbaycan Vergi Məcəlləsi (azTaxEngine) ilə brutto→net, gəlir vergisi, DSMF, İTS və işsizlik hesablayır.', usageExample: 'Bir kliklə CSV ixrac edin və ya Maliyyəyə göndərin.' },
  hr_tab_attendance: { title: 'İşə Giriş–Çıxış (Davamiyyət)', badge: 'HR Modul 4/8', accentHex: '#38BDF8', whatItDoes: 'Gündəlik Clock-In / Clock-Out, gecikmə dəqiqələri və əlavə iş saatlarını (overtime) qeydə alır.', usageExample: 'Remote və ya Ofis rejimində giriş/çıxışı vurun.' },
  hr_tab_leave: { title: 'Məzuniyyət & İcazələr (2025–2026 ƏM)', badge: 'HR Modul 5/8', accentHex: '#F59E0B', whatItDoes: 'Min. 21 günlük əsas məzuniyyət, 14 günlük ödənişli atalıq məzuniyyəti, bülleten və icazələri idarə edir.', usageExample: 'Təsdiqlənən sorğu avtomatik HR əmri yaradıb Arxivə düşür.' },
  hr_tab_ats: { title: 'İşə Qəbul (ATS), Onboarding & Offboarding', badge: 'HR Modul 6/8', accentHex: '#A855F7', whatItDoes: 'Namizəd axını, 4 addımlı Onboarding yoxlama siyahısı və hesabı dayandıran Offboarding prosesi.', usageExample: 'Offboarding əməkdaşın girişini bağlayır və dosyesini arxivləyir.' },
  hr_tab_compliance: { title: 'Məxfilik (NDA), SƏTƏM & İntizam', badge: 'HR Modul 7/8', accentHex: '#EF4444', whatItDoes: 'NDA razılaşmaları, SƏTƏM təhlükəsizlik təlimi, daxili siyasətlər və intizam/kənarlaşdırma qeydləri.', usageExample: 'Xəbərdarlıq və ya kənarlaşdırma əmri birbaşa Arxivdə saxlanılır.' },
  hr_tab_analytics: { title: 'KPI, Təlim & HR Analitika', badge: 'HR Modul 8/8', accentHex: '#EC4899', whatItDoes: 'KPI balı (0–100), təlim/sertifikat qeydiyyatı və orta maaş/davamiyyət/remote statistikaları.', usageExample: 'Aylıq KPI nəticəsini yeniləyib təlim əlavə edin.' },
  hr_send_finance: { title: 'Maliyyəyə Göndər (Mübadilə)', badge: 'Sinxron', accentHex: '#10B981', whatItDoes: 'Aylıq əməkhaqqı cədvəli xülasəsini EX- seriya kodu ilə birbaşa Maliyyə şöbəsinin Mübadilə qutusuna göndərir.', usageExample: 'Ödəniş təsdiqi üçün tək kliklə yönləndirin.' },
  hr_archive_order: { title: 'HR Əmri Yarat & Arxivlə', badge: 'Arxiv', accentHex: '#D4A017', whatItDoes: 'Rəsmi HR əmri yaradır və eyni anda Admin/SuperAdmin Arxiv bölməsinə sinxron nüsxəsini əlavə edir.', usageExample: 'İşə qəbul, məzuniyyət və ya ezamiyyət əmri verin.' },
  // Security SOC
  sec_admin_overview: { title: 'Admin Əsas & Sistem Göstəriciləri', badge: 'SOC', accentHex: '#22D3EE', whatItDoes: 'Birbaşa Admin Əsas bölməsinə keçid edir və ya canlı spidometr, topologiya və sistem sağlamlığını göstərir.', usageExample: 'Hücum zamanı CPU, RAM və gecikmə sıçrayışını dərhal yoxlayın.' },
  sec_threats: { title: 'Kiber Hücumlar & Təhdid (SIEM)', badge: 'SOC', accentHex: '#EF4444', whatItDoes: 'Brute-force, rate-limit, XSS, şübhəli IP və icazəsiz giriş hadisələrini izləyir və idarə edir.', usageExample: 'Hadisəni "Bağlandı" edəndə avtomatik Təhlükəsizlik Arxivinə düşür.' },
  sec_topology_map: { title: 'Canlı Xəritə & Cihaz IP', badge: 'SOC', accentHex: '#38BDF8', whatItDoes: 'Qoşulu cihazların coğrafi yerini və IP ünvanlarını canlı xəritədə göstərir.', usageExample: 'Şübhəli cihazı tək kliklə IP blok siyahısına atın.' },
  sec_audit_chain: { title: 'Kriptoqrafik Audit Zənciri', badge: 'SOC', accentHex: '#10B981', whatItDoes: 'SHA-256 hash zəncirinin bütövlüyünü yoxlayır, pozuntu olarsa təmir edir və axtarışlı jurnal təqdim edir.', usageExample: 'Hər hansı şübhədən sonra "Zənciri Təmir Et" düyməsini sıxın.' },
  sec_ip_sanctions: { title: 'IP Blok & Hesab Sanksiyaları', badge: 'SOC', accentHex: '#F97316', whatItDoes: 'IP ünvanlarını bloklayır/açır və qayda pozan istifadəçi hesablarına blok/xəbərdarlıq tətbiq edir.', usageExample: 'Hücum mənbəyi olan IP-ni 1 kliklə bloklayın.' },
  sec_lockdown: { title: 'Fövqəladə Kilid & Müdafiə Siyasəti', badge: 'Kritik', accentHex: '#EF4444', whatItDoes: 'Fövqəladə kilid (Lockdown), texniki baxım elanı, sərt Firewall, XSS qoruması və Rate-Limit ayarlarını idarə edir.', usageExample: 'Kritik DDoS/hücum anında Fövqəladə Kilidi dərhal aktiv edin.' },
  sec_export: { title: 'SOC Hesabat İxracı', badge: 'SOC', accentHex: '#22D3EE', whatItDoes: 'Təhlükəsizlik hadisələrini, IP bloklarını və audit zəncir vəziyyətini JSON və ya CSV kimi endirir.', usageExample: 'İnsident sonrası rəsmi hesabat kimi saxlayın.' },
  sec_new_incident: { title: 'Yeni Təhlükəsizlik Hadisəsi', badge: 'SOC', accentHex: '#F59E0B', whatItDoes: 'Aşkarlanmış kiber təhdid və ya şübhəli IP barədə rəsmi SOC insidenti yaradır.', usageExample: 'Tip, kritik səviyyə və mənbə IP daxil edib qeydə alın.' },
  // AI AGENT & AI DEDEKTİV
  sec_ai_agent: { title: 'AGENT · AI Avtonom Müdafiə', badge: 'AI Motor 1/2', accentHex: '#10B981', whatItDoes: 'Sistemin təhlükəsizliyini davamlı skan edən, kiber hücumları aşkarlayan, audit zəncirini təmir edən və şübhəli IP-ləri bloklayan süni intellekt müdafiə motorudur.', usageExample: 'Dərhal Skan, Avtomatik Zərərsizləşdir və ya Hücum Testini işə salın.' },
  sec_ai_agent_auto: { title: 'Avto-Müdafiə Açarları & Həssaslıq', badge: 'AI AGENT', accentHex: '#10B981', whatItDoes: 'AGENT-in avtomatik reaksiya rejimini və həssaslığını (Balans / Sərt / Paranoid) təyin edir.', usageExample: 'Hücum riski yüksəldikdə “Sərt” və ya “Paranoid” seçin.' },
  sec_ai_agent_scan: { title: 'Dərhal Skan Et', badge: 'AI AGENT', accentHex: '#22D3EE', whatItDoes: 'Audit zəncirini, Firewall/XSS statusunu, Rate-Limit ayarını, açıq SOC insidentlərini və cihaz IP-lərini yoxlayıb 0–100 müdafiə balı çıxarır.', usageExample: 'Növbə başlayanda 1 kliklə sistem sağlamlığını yoxlayın.' },
  sec_ai_agent_mitigate: { title: 'Avtomatik Zərərsizləşdir', badge: 'AI AGENT', accentHex: '#10B981', whatItDoes: 'Aşkarlanmış riskləri avtomatik bağlayır: audit zəncirini təmir edir, Firewall/XSS açır və kritik IP-ləri bloklayır.', usageExample: 'Aktiv təhdidlər varsa bir kliklə neytrallaşdırın.' },
  sec_ai_agent_sim: { title: 'Təhlükəsiz Hücum Testi (Simulyasiya)', badge: 'AI AGENT', accentHex: '#F59E0B', whatItDoes: 'RFC-5737 sınaq IP-si (198.51.100.77) ilə real istifadəçilərə toxunmadan brute-force testi yaradıb AGENT-in avtomatik bloklama reaksiyasını yoxlayır.', usageExample: 'Müdafiə sisteminin işlədiyini canlı sübut etmək üçün basın.' },
  sec_ai_agent_cmd: { title: 'AGENT Komanda Konsolu', badge: 'AI AGENT', accentHex: '#38BDF8', whatItDoes: 'Təbii Azərbaycan dilində əmrləri (“skan”, “zərərsizləşdir”, “audit təmir”, “test simulyasiya”) qəbul edib icra edir.', usageExample: '“skan et” və ya “hücum testi et” yazıb Enter basın.' },
  sec_ai_detective: { title: 'DEDEKTİV · AI Kəşfiyyat & Təhqiqat', badge: 'AI Motor 2/2', accentHex: '#A855F7', whatItDoes: 'Hücum edən tərəf (IP, SOC kodu, istifadəçi ID/adı) haqqında maksimum müdafiə məlumatı toplayıb rəsmi dosye hazırlayır.', usageExample: 'IP və ya hadisə kodunu yazaraq dərin təhqiqat başladın.' },
  sec_ai_detective_run: { title: 'Dərin Təhqiqat Başlat', badge: 'AI DEDEKTİV', accentHex: '#A855F7', whatItDoes: 'Audit jurnalı, SOC insidentləri, cihaz telemetriyası, sanksiyalar və IP/Subnet bazasından bütün əlaqəli izləri birləşdirir.', usageExample: 'Nəticədə 0–100 Risk Skoru, MITRE taktikaları və xronologiya yaranır.' },
  sec_ai_detective_osint: { title: 'Canlı IP Geo/ISP (OSINT)', badge: 'AI DEDEKTİV', accentHex: '#38BDF8', whatItDoes: 'İctimai IP ünvanları üçün ölkə, şəhər, ISP, təşkilat, ASN və saat qurşağını canlı ipwho.is sorğusu ilə əldə edir (oflayn/LAN olduqda təhlükəsiz geri düşür).', usageExample: 'Xarici şübhəli IP araşdırarkən açıq saxlayın.' },
  sec_ai_detective_dossier: { title: 'Hücumçu Dosyesi (Attacker Dossier)', badge: 'AI DEDEKTİV', accentHex: '#F59E0B', whatItDoes: 'Şəbəkə/ISP, cihaz izi, əlaqəli istifadəçi, hücum vektorları, MITRE taktikaları və sübut xronologiyasını vahid hesabatda göstərir.', usageExample: 'Qərar vermədən öncə risk skorunu və xronologiyanı oxuyun.' },
  sec_ai_detective_export: { title: 'Dosye İxracı (JSON / CSV)', badge: 'AI DEDEKTİV', accentHex: '#22D3EE', whatItDoes: 'Toplanmış hücumçu dosyesini rəsmi JSON və ya bütün dosyələri CSV formatında endirir.', usageExample: 'Hüquqi/texniki sübut kimi saxlayın.' },
  sec_ai_detective_archive: { title: 'Dosyeni Arxivə Göndər', badge: 'Sinxron', accentHex: '#D4A017', whatItDoes: 'Hazırlanmış DEDEKTİV dosyesini birbaşa Admin/SuperAdmin Arxiv bölməsinə sinxron saxlayır.', usageExample: 'Təhqiqat bitdikdən sonra arxivləyin.' },
  sec_ai_detective_escalate: { title: 'Direktor / Hüquqa Göndər', badge: 'Mübadilə', accentHex: '#A855F7', whatItDoes: 'Dosye xülasəsini EX- seriya nömrəli sənəd kimi birbaşa Direktor və ya Hüquq şöbəsinə göndərir.', usageExample: 'Rəsmi tədbir və sanksiya təsdiqi üçün yönləndirin.' },
  sec_rate_limit: { title: 'Rate-Limit (Dəqiqədə Maks. Sorğu)', badge: 'Müdafiə', accentHex: '#F59E0B', whatItDoes: 'Bir IP-dən dəqiqə ərzində göndərilə biləcək maksimum sorğu sayını (RPM) təyin edir.', usageExample: 'Bot/DDoS artanda dəyəri 60–120 aralığına salın.' },
  sec_firewall_toggle: { title: 'Firewall Sərt Rejim', badge: 'Müdafiə', accentHex: '#10B981', whatItDoes: 'Şübhəli nümunəli və icazəsiz sorğulara qarşı sərt süzgəc qaydalarını açıb-bağlayır.', usageExample: 'Həmişə AKTİV saxlamaq tövsiyə olunur.' },
  sec_xss_toggle: { title: 'XSS & Link Qoruması', badge: 'Müdafiə', accentHex: '#22D3EE', whatItDoes: 'Zərərli skript (HTML/JS) və şübhəli keçidlərin icrasını bloklayır.', usageExample: 'Təhlükəsizlik üçün AKTİV saxlayın.' },
  sec_maint_toggle: { title: 'Texniki Baxım Elanı', badge: 'Əməliyyat', accentHex: '#F59E0B', whatItDoes: 'Bütün istifadəçilərə sistemdə texniki yoxlama getdiyini göstərən yuxarı banneri açıb-bağlayır.', usageExample: 'Yeniləmə zamanı aktivləşdirin.' },
  sec_audit_repair: { title: 'Zənciri Yoxla & Təmir Et', badge: 'Audit', accentHex: '#10B981', whatItDoes: 'Bütün SHA-256 audit qeydlərinin hash ardıcıllığını yenidən hesablayıb zəncir pozuntusunu təmir edir.', usageExample: 'Pozuntu xəbərdarlığı gördükdə basın.' },
  sec_ip_block_btn: { title: 'IP Ünvanı Blokla', badge: 'Sanksiya', accentHex: '#F97316', whatItDoes: 'Seçilmiş IP ünvanını dərhal aktiv blok siyahısına əlavə edir və auditdə qeydə alır.', usageExample: 'Hücum mənbəyi olan IP-ni 1 kliklə kəsin.' },
  sec_user_sanction_btn: { title: 'İstifadəçiyə 24s Blok', badge: 'Sanksiya', accentHex: '#EF4444', whatItDoes: 'Qayda pozan və ya şübhəli hesaba dərhal 24 saatlıq məhdudiyyət tətbiq edir.', usageExample: 'SOC hadisəsi ilə bağlı hesabı müvəqqəti dondurun.' },
  // Limitsiz İdarəetmə (Tam ? əhatəsi)
  unlimited_tab_presets: { title: 'Hazır Sistem Rejimləri & AI Körpü', badge: 'Limitsiz Tab 5', accentHex: '#22D3EE', whatItDoes: '1 kliklə hazır platforma rejimlərini (Standart, Pik Saat, Pilot, Tam Kilid) tətbiq edir və SOC AI AGENT/DEDEKTİV ilə canlı körpü yaradır.', usageExample: 'Kritik vəziyyətdə “Tam Kilid” rejimini dərhal aktivləşdirin.' },
  unlimited_cms_edited_filter: { title: 'Yalnız Redaktə Olunanlar', badge: 'Filtr', accentHex: '#F59E0B', whatItDoes: 'Minlərlə yazı arasından yalnız Admin tərəfindən dəyişdirilmiş mətnləri süzüb göstərir.', usageExample: 'Hansı mətnləri özəlləşdirdiyinizi dərhal görün.' },
  unlimited_cms_edit_row: { title: 'Mətni Redaktə Formasına Yüklə', badge: 'Düymə', accentHex: '#F59E0B', whatItDoes: 'Seçilmiş açar sözü və hazır mətni yuxarıdakı canlı redaktora köçürür.', usageExample: 'Dəyişiklik edib “Mətni yadda saxla” basın.' },
  unlimited_cms_reset_row: { title: 'Tək Mətni İlkin Hala Qaytar', badge: 'Düymə', accentHex: '#EF4444', whatItDoes: 'Yalnız seçilmiş açar sözün dəyişikliyini silib ilkin sistem mətninə qaytarır.', usageExample: 'Səhv dəyişdirilmiş bir yazını bərpa edin.' },
  unlimited_block_save: { title: 'Dinamik Bloku Yadda Saxla', badge: 'Düymə', accentHex: '#38BDF8', whatItDoes: 'Yeni dinamik bölmə/kart yaradır və ya redaktə edilən bloku yeniləyir.', usageExample: 'Kampaniya və ya xüsusi elan blokunu əlavə edin.' },
  unlimited_block_duplicate: { title: 'Bloku Kopyala (Duplicate)', badge: 'Düymə', accentHex: '#A855F7', whatItDoes: 'Mövcud dinamik blokun eynisini “Kopya” olaraq bir kliklə yaradır.', usageExample: 'Oxşar elan kartlarını sıfırdan yazmadan çoxaldın.' },
  unlimited_block_edit_btn: { title: 'Bloku Redaktə Et', badge: 'Düymə', accentHex: '#38BDF8', whatItDoes: 'Blokun başlıq, təsvir, rol, yerləşmə və rəngini yuxarı formaya yükləyir.', usageExample: 'Mövcud elanın mətnini yeniləyin.' },
  unlimited_block_move_btn: { title: 'Blok Sırasını Dəyiş', badge: 'Düymə', accentHex: '#94A3B8', whatItDoes: 'Bloku siyahıda bir pillə yuxarı və ya aşağı sürüşdürür.', usageExample: 'Vacib elanı ən üstə qaldırın.' },
  unlimited_block_toggle_btn: { title: 'Bloku Göstər / Gizlət', badge: 'Düymə', accentHex: '#F59E0B', whatItDoes: 'Bloku silmədən istifadəçilər üçün görünən və ya gizli edir.', usageExample: 'Bitmiş aksiyanı müvəqqəti gizlədin.' },
  unlimited_block_delete_btn: { title: 'Bloku Sil', badge: 'Düymə', accentHex: '#EF4444', whatItDoes: 'Seçilmiş dinamik bloku sistemdən silir (Geri Al ilə qaytarıla bilər).', usageExample: 'Artıq lazım olmayan kartı təmizləyin.' },
  unlimited_block_filter: { title: 'Blok Rol Filtri', badge: 'Filtr', accentHex: '#38BDF8', whatItDoes: 'Dinamik blokları yalnız seçilmiş portala (İşsahibi, Usta, Market, Kuryer, Şirkət) görə ayırır.', usageExample: 'Yalnız Market bloklarını yoxlayın.' },
  unlimited_feature_toggle_btn: { title: 'Modul Açarı (Açıq / Bağlı)', badge: 'Düymə', accentHex: '#10B981', whatItDoes: 'Seçilmiş platforma modulunu real vaxtda bütün istifadəçilər üçün açır və ya bağlayır.', usageExample: 'Müvəqqəti texniki işdə “Elan Paylaşımı”nı bağlayın.' },
  unlimited_save_limits_btn: { title: 'Qlobal Qaydaları Tətbiq Et', badge: 'Düymə', accentHex: '#F59E0B', whatItDoes: 'Xidmət komissiyası, maksimum axtarış radiusu və üst banneri canlı tətbiq edir.', usageExample: 'Dəyişikliklərdən sonra təsdiq üçün basın.' },
  unlimited_backup_import: { title: 'JSON Ehtiyat Nüsxədən Bərpa (Import)', badge: 'Ehtiyat', accentHex: '#A855F7', whatItDoes: 'Əvvəl ixrac edilmiş JSON faylından bütün mətn, blok, açar və limit ayarlarını yoxlayaraq geri yükləyir.', usageExample: 'Köhnə işlək konfiqurasiyaya qayıtmaq üçün JSON yapışdırın.' },
  unlimited_archive_snapshot: { title: 'Arxivə Snapshot Yaz', badge: 'Sinxron', accentHex: '#D4A017', whatItDoes: 'Cari Limitsiz İdarəetmə vəziyyətinin tam nüsxəsini Admin/SuperAdmin Arxiv bölməsinə tarixlə saxlayır.', usageExample: 'Böyük dəyişiklikdən əvvəl 1 kliklə arxiv nüsxəsi alın.' },
  unlimited_preset_apply: { title: 'Hazır Rejimi Tətbiq Et', badge: 'Rejim', accentHex: '#22D3EE', whatItDoes: 'Bir kliklə bütün modul açarlarını, radiusu, banneri və müdafiə səviyyəsini seçilmiş şablona uyğunlaşdırır.', usageExample: '“Standart İş Rejimi” ilə bütün normal funksiyaları açın.' },
  unlimited_ai_bridge: { title: 'SOC AI AGENT & DEDEKTİV Körpüsü', badge: 'AI Sinxron', accentHex: '#10B981', whatItDoes: 'Limitsiz İdarəetmə içindən birbaşa Təhlükəsizlik AI motorlarının vəziyyətini izləyir, Avto-Müdafiəni dəyişir və sürətli skan başladır.', usageExample: 'Paneldən çıxmadan təhlükəsizlik statusunu yoxlayın.' },
  unlimited_blueprint_delete: { title: 'Pult Elementini Sil', badge: 'Konstruktor', accentHex: '#EF4444', whatItDoes: 'Pult konstruktorundan yaradılmış xüsusi düymə və ya bölməni silir.', usageExample: 'Artıq istifadə olunmayan test düyməsini təmizləyin.' },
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
