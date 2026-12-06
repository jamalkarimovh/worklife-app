# WorkLife v3 (`jamal3`) — Azərbaycan Bazarı Araşdırması, Tam Audit, 100x Miqyaslanma, BigEye & AI Arxitekturası

**Tarix:** 2026-12-06  
**İş qovluğu:** `C:\Users\Admin\Desktop\jamal3`  
**Texnoloji Stack:** React 19 + TypeScript 5.7 (strict) + Vite 6 + Tailwind CSS v4 + Leaflet 1.9 + Capacitor 6 (Android Target SDK 35) + Express 4 (`tsx`)

---

## MƏRHƏLƏ 1: Azərbaycan Bazarı Araşdırması və Köhnə Proqramın Tam Auditi

### 1.1 Azərbaycan İş, Biznes, Vergi və Ödəniş Ekosistemi (2025–2026 Aktual Faktları)

1. **ƏMAS (Əmək və Məşğulluq Altsistemi) və Elektron Əmək Müqavilələri:**
   - 2025–2026-cı illər üzrə bütün dövlət, iri/orta/kiçik/mikro sahibkarlar və ailə kəndli təsərrüfatları üçün əmək müqavilələrinin bağlanması, dəyişdirilməsi və xitamı yalnız **ƏMAS** üzərindən gücləndirilmiş elektron imza ilə icra olunur.
   - Müqaviləyə edilən əlavə və dəyişikliklər tərəflər tərəfindən **48 saat ərzində** elektron təsdiqlənməlidir, əks halda layihə avtomatik ləğv olunur (`expiresAtIso` sahəsi ilə modelləşdirilib).
   - ƏMAS həmçinin ezamiyyət, tam maddi məsuliyyət müqaviləsi və əmək sənədlərinin rəqəmsal imzalanmasını dəstəkləyir.

2. **VÖEN, ASAN İmza, SİMA İmza və e-Qaimə:**
   - **VÖEN (10 rəqəmli Vergi Ödəyicisinin Eyniləşdirmə Nömrəsi):** Hüquqi şəxslər üçün son rəqəm `1`, fiziki şəxs sahibkarlar üçün `2` ilə bitir (`validateVoen` funksiyası).
   - **ASAN İmza** (mobil operator SIM/eSIM əsaslı) və **SİMA İmza** (AzInTelecom bulud biometrik rəqəmsal imzası) elektron müqavilə və e-Qaimə imzalanmasında standartdır.
   - **e-Qaimə (Elektron Qaimə-Faktura):** Malların/işlərin/xidmətlərin təqdim edilməsi zamanı vergi rejiminə uyğun tərtib olunur.

3. **2026 Vergi və Sosial Ayırmalar Çərçivəsi:**
   - **ƏDV:** Standart dərəcə **18%** (12 aylıq dövriyyə 200,000 AZN-i keçdikdə məcburi ƏDV qeydiyyatı).
   - **Sadələşdirilmiş vergi:** Ümumi fəaliyyət üzrə **2%**; ictimai iaşədə **8%** (nağdsız POS dövriyyəsi üçün **6%** güzəştli dərəcə).
   - **Gəlir Vergisi (Qeyri-neft özəl sektoru, 2026 keçidi):** 2019–2025 güzəşti bitdikdən sonra 2026-da mərhələli keçid:
     - ≤ 2,500 AZN/ay: **3%** (əsas iş yerində 200 AZN güzəşt tətbiq oluna bilər)
     - 2,501 – 8,000 AZN/ay: **75 AZN + 2,500 AZN-dən yuxarı hissənin 10%-i**
     - > 8,000 AZN/ay: **625 AZN + 8,000 AZN-dən yuxarı hissənin 14%-i**
     - *(2027-də alt pillə 5%, 2028-də 7%; standart/neft/dövlət sektorunda ≤2,500 AZN 14%, >2,500 AZN 350 + 25%).*
   - **DSMF (Məcburi Dövlət Sosial Sığorta):**
     - ≤ 200 AZN: işçi **3%**, işəgötürən **22%**
     - 200 – 8,000 AZN: işçi **6 AZN + 10%**, işəgötürən **44 AZN + 15%**
     - > 8,000 AZN: işçi **786 AZN + 10%**, işəgötürən **1,214 AZN + 11%**
   - **İTS (İcbari Tibbi Sığorta, 2026 baza həddi 2,500 AZN):**
     - ≤ 2,500 AZN: işçi **2%**, işəgötürən **2%**
     - > 2,500 AZN: **50 AZN + 2,500-dən yuxarı hissənin 0.5%-i** (hər tərəf)
   - **İşsizlikdən Sığorta:** İşçi **0.5%** + işəgötürən **0.5%** (cəmi 1%).

4. **Azərbaycan Ödəniş Sistemləri (9 Aktiv Rel):**
   - **Birbank (Kapital Bank)**, **ABB (ABB Mobile / Business API)**, **PASHA Bank**, **m10 (PashaPay QR/Cüzdan)**, **MilliÖN (Terminal)**, **AniPay / AZQR (Mərkəzi Bank A2A)**, **Bank Kartı (Visa/Mastercard Escrow)**, **Google Pay**, **Nağd (10% komissiya — BigEye siyasəti ilə canlı dəyişdirilə bilən)**.

5. **Genişlənmiş Peşə və Şirkət Kateqoriyaları:**
   - **18 Peşə / Xidmət Sahəsi:** Köhnə 6 (`electrician`, `plumber`, `internet`, `hvac`, `handyman`, `cleaning`) + 12 yeni AZ sektoru (`construction`, `auto_service`, `logistics_moving`, `it_digital`, `accounting_legal`, `appliance_repair`, `security_cctv`, `horeca_catering`, `education_tutor`, `beauty_wellness`, `gardening_agro`, `event_media`).
   - **12 Şirkət Kateqoriyası (B2B):** Tikinti, IT/Rəqəmsal, Logistika, Pərakəndə/Ticarət, HoReCa/Turizm, Sənaye, Maliyyə/Konsaltinq, Səhiyyə, Təhsil, Aqro, Media/Tədbir, Təhlükəsizlik.

---

### 1.2 Köhnə Proqramın Tam Auditi və Feature Parity Checklist (Sıfır İxtisar)

- [x] **Autentifikasiya & Profillər:** Standart Giriş/Qeydiyyat, AZ mobil operator girişi, Gmail razılıq girişi, Qaydalar & Təhlükəsizlik modalı, 8 rəqəmli unikal ID kod, 4-cihazlı izolyasiya + `native_android`, Çox-rol profilləri (`employer`, `worker`, `market`, `delivery`, + aktivləşdirilmiş `company`), Məcburi profil/maşın şəkilləri.
- [x] **İş Verən (Employer):** 18 peşəli elan sihirbazı, hazır şablonlar, kamera/qalereya foto, GPS və Bolt-üslublu xəritə seçimi, çoxlu ödəniş üsulu, Təcili işarəsi, Komanda/Briqada işi (`2/3/5/8/10`), Rezervasiya siyahısı, Usta Profili baxışı, Təsdiq/Rədd/Yenidən açma/2-mərhələli Ləğv, Təhvil PIN kodu, Zəng/WhatsApp + **Real-time Proqram İçi Çat**, "Marketləri göstər" açarı, Ustasız Birbaşa Market sifarişi, 1–5 ulduz + Rəy.
- [x] **Usta (Worker):** Onlayn/Oflayn radar, Abunəlik paket radiusu (`3km / 15km / 50km`), Təsdiqə qədər təxmini koordinat / sonra dəqiq ünvan, 4 rəqəmli Təhvil PIN, OSRM marşrut + Bolt/Uber/Bakı Avtobus/Metro, Marketdən material sifarişi + **Real-time Çat**, Sarı karqo izləmə modalı və "Malı təhvil aldım".
- [x] **Market:** Mağaza profili, filial seçici, 4 KPI, Günlük Sifariş Limiti, Sifariş/Kuryer/Vitrin&Reklam tabları, QR Skayner (`QrScannerModal`), Kuryer çağırışı & izləmə, Market xəritəsi (3 qat).
- [x] **Çatdırılma / Karqo:** `WL-KURYER-2026` QR şəxsiyyəti, 2 şəkil + maşın kartı, 3 mərhələli çağırış axını (`calling`→`accepted_viewing`→`en_route`→`arrived`), 1 aktiv çağırış kilidi, Waze dərin keçidi, Təhvil təsdiqi.
- [x] **Bildirişlər, Cüzdan, Menyu, Simulyator:** Real-time bildirişlər + dərin naviqasiya, 8 rəqəmli ID ilə balans artımı, Luhn 16 rəqəmli karta çıxarış, Escrow/Xalis/Market ödəniləcək, Hash-zəncirli Audit Jurnalı, Peşələr (18 peşə + axtarış/filtr), Abunəliklər, Dəstək & Təkliflər, Dil (`AZ`/`RU`/`EN`) + Tema (`Light`/`Dark`), 4-Android Cihazlı canlı önizləmə, Hesab silmə.

---

## MƏRHƏLƏ 2: 100x Miqyaslanma, BigEye Bağlantısı və AI Nəzarəti Arxitekturası

### 2.1 Feature-Based Clean Architecture & 100x Miqyaslanma

```text
src/
├── core/
│   ├── countryConfig.ts      # Ölkə, 9 ödəniş reli, abunəlik tarifləri, feature flag-lər
│   ├── azMarketCatalog.ts    # 18 AZ peşəsi, 12 şirkət kateqoriyası, AZ ödəniş/e-imza kataloqu
│   ├── azTaxEngine.ts        # VÖEN validator + 2026 PIT/DSMF/İTS/ƏDV/Sadələşdirilmiş vergi mühərriki
│   ├── auditLedger.ts        # Dəyişdirilməz SHA/deterministic hash-zəncirli Audit Jurnalı
│   ├── policyEngine.ts       # BigEye Remote Control & Policy Override mühərriki
│   ├── bigeyeContracts.ts    # BigEye 9 profili üçün əlaqəli (relational) data müqavilələri
│   ├── aiControlBus.ts       # AI Telemetriya Bus, HeuristicRiskAdapter, HTTPS/SSRF webhooklar
│   ├── offlineSync.ts        # Idempotency açarlı Offline-First sinxronizasiya növbəsi
│   ├── security.ts           # PII izolyasiyası, salted SHA-256, XSS escapeHtml, Luhn, audit wrapper
│   ├── storage.ts            # LRU cache + Pagination + Safe localStorage adapter
│   ├── theme.tsx             # Dark/Light tema sistemi
│   └── locales/{az,ru,en}.ts # 100% paritetli 3-dilli tərcümə
├── shared/                   # ModalSheet, JobChatModal, ErrorBoundary, NetworkStatusBanner, utils
├── services/store/           # jobsStore, marketStore, courierStore, walletStore, supportStore, chatStore, enterpriseStore, eventBus
├── modules/
│   ├── auth/                 # AuthContext, StandardAuthForm, PhoneAuthForm, GmailConsentModal, RulesTermsModal
│   ├── portals/              # HomeModule (5 aktiv portal: employer, worker, market, delivery, company)
│   ├── professions/          # ProfessionsModule (18 peşə + axtarış + sektor filtri)
│   ├── company/              # CompanyB2BModule (Şirkət/VÖEN, Vakansiya, e-Qaimə/ƏMAS/Smeta, BigEye/AI status)
│   ├── map/                  # CustomWorkLifeMap + 5 portal görünüşü + OSRM/GPS hook-ları
│   ├── employer/             # İş verən sihirbazı, briqada, rezervasiya, çat, reytinq
│   ├── worker/               # Usta paneli, nəqliyyat, PIN, material sifarişi, çat, karqo
│   ├── market/               # Market sahibi idarəetməsi, kuryerlər, QR skan, vitrin
│   ├── notifications/        # Real-time bildiriş generatoru və oxunma izləyicisi
│   ├── payments/             # 9 ödəniş reli, 2026 AZ Vergi Kalkulyatoru, Escrow/Çıxarış, Audit zənciri
│   └── menu/                 # Profil, Abunəlik, Dəstək, Ayarlar, Google Play Gizlilik & Hesab Silmə
└── server/
    ├── app.ts                # Express API (/api/v1/*) + rate limiter + təhlükəsizlik başlıqları
    └── routes/{bigeyeRoutes.ts, aiRoutes.ts} # BigEye RBAC & AI Supervision server nöqtələri
```

### 2.2 Verilənlər Bazası Cədvəl & İndeks Planı (100x Multi-Tenant PostgreSQL Blueprint)

- **`companies` (`id PK`, `voen UNIQUE`, `category`, `status`, `esign_provider`)** — İndekslər: `(voen)`, `(status, category)`.
- **`users` (`uid PK`, `tenant_id FK nullable`, `user_id_code UNIQUE`, `role`, `status`)** — İndekslər: `(tenant_id, status)`, `(user_id_code)`.
- **`jobs` (`id PK`, `tenant_id FK nullable`, `employer_id`, `profession_id`, `status`, `price`, `created_at`)** — İndekslər: `(status, profession_id, created_at DESC)`, `(tenant_id, status)`.
- **`electronic_invoices` (`id PK`, `tenant_id FK`, `number UNIQUE`, `regime`, `vat_amount`, `total_amount`, `sign_method`, `status`)** — İndekslər: `(tenant_id, status, issued_at DESC)`.
- **`emas_contracts` (`id PK`, `tenant_id FK`, `employee_uid`, `gross_salary`, `sign_status`, `expires_at`)** — İndekslər: `(tenant_id, sign_status, expires_at)`.
- **`project_smetas` (`id PK`, `tenant_id FK`, `job_id`, `total_amount`, `status`)** — İndekslər: `(tenant_id, status)`.
- **`accounting_ledger` (`id PK`, `tenant_id FK`, `entry_type`, `account_code`, `amount`, `tax_component`, `created_at`)** — İndekslər: `(tenant_id, created_at DESC)`, `(account_code)`.
- **`audit_logs` (`id PK`, `sequence UNIQUE`, `prev_hash`, `entry_hash`, `tenant_id`, `actor_uid`, `action`, `source`, `created_at`)** — Append-only; İndekslər: `(sequence DESC)`, `(tenant_id, action, created_at DESC)`.
- **`ai_telemetry_events` (`id PK`, `event_type`, `risk_score`, `severity`, `actor_uid`, `created_at`)** — İndekslər: `(severity, created_at DESC)`, `(risk_score DESC)`.

### 2.3 Gələcək BigEye Bağlantısı (9 Profil üzrə Canlı Oxuma & Müdaxilə)

BigEye tətbiqi bu mərhələdə yaradılmır, lakin Worklife daxilində aşağıdakı qatlar tam hazırdır:
1. **Dəyişdirilməz Audit Log (`src/core/auditLedger.ts`):** Hər kritik hadisə əvvəlki yazının `entryHash`-inə bağlanır (`prevHash -> entryHash`). İstənilən müdaxilə `verifyAuditChain()` ilə aşkarlanır.
2. **Mərkəzi Konfiqurasiya & Müdaxilə Qatı (`src/core/policyEngine.ts` + `/api/v1/bigeye/*`):**
   - `commissionRatePercent`, `maxSingleJobPriceAzn`, `maxDailyWithdrawAzn`, `enabledPaymentRails`, `featureFlags`, `suspendedEntityIds`, `maintenanceMode` canlı olaraq BigEye `director` rolu ilə yenilənə və geri qaytarıla (`rollbackPolicy`) bilir.
   - `setEntitySuspension` vasitəsilə şübhəli şirkət və ya istifadəçinin yeni elan/ödəniş yaratması anında bloklanır.
3. **9 BigEye Profili üçün API & Data Müqavilələri (`src/core/bigeyeContracts.ts` & `buildBigEyeExecutiveSnapshot`):**
   - `director`, `accounting`, `documents`, `payments`, `tax`, `revenue`, `smeta`, `statements`, `audit` rolları üzrə strict RBAC (`/api/v1/bigeye/*`).

### 2.4 Gələcək Süni İntellekt (AI) Nəzarəti Hazırlığı (`src/core/aiControlBus.ts` + `/api/v1/ai/*`)

- Hər kritik domen hadisəsi `emitTelemetryEvent` ilə AI Bus-a axır.
- Daxili `HeuristicRiskAdapter` yüksək məbləğ (>2000 AZN), sürətli ləğv, yanlış PIN cəhdləri, etibarsız VÖEN, bloklanmış hesab və policy override hadisələrini 0–100 bal ilə qiymətləndirir (`riskScore >= 55` -> Anomaliya).
- `registerAiAdapter` gələcəkdə xarici LLM/ML fraud mühərrikinin qoşulmasını sıfır refraktorinqlə təmin edir.
- Xarici AI webhook-ları yalnız `https://` + SSRF özəl IP bloklaması + HMAC-SHA256 imza ilə qeydə alınır.
