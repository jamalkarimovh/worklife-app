# WorkLife v3 (`jamal3`) — Layihə Vəziyyəti

**Tarix:** 2026-12-07 01:30 (+04:00)  
**Qovluq:** `C:\Users\Admin\Desktop\jamal3`  
**Canlı Preview:** `$env:PORT = '5180'; npm.cmd run dev` → `http://localhost:5180` (4 yan-yana Android cihaz səhnəsi + yerli Bakı Canvas xəritə qatı `bakuFallbackTileLayer.ts`)  
**Son Təsdiqlənmiş Commit:** `88eb84c`

## Əsas Yeniliklər (v3 — Google Play & BigEye/AI Ready)

1. **Tam Azərbaycan Bazarı Dəstəyi:**
   - **18 Peşə / Xidmət Sahəsi** (6 mövcud + 12 yeni AZ sektoru), **12 Şirkət (B2B) Kateqoriyası**.
   - **9 Yerli Ödəniş Reli:** Birbank, ABB, PASHA Bank, m10, MilliÖN, AniPay (AZQR), Bank Kartı (Escrow), Google Pay, Nağd.
   - **2026 Vergi & Əməkhaqqı Mühərriki (`azTaxEngine.ts`):** VÖEN yoxlaması, 2026 qeyri-neft özəl sektor Gəlir Vergisi, DSMF, İTS, İşsizlikdən sığorta, 18% ƏDV və 2%/6%/8% Sadələşdirilmiş vergi.
   - **Şirkətlər (B2B) Portalı (`CompanyB2BModule.tsx`):** Şirkət profili & VÖEN, Vakansiya/Tender, e-Qaimə (SİMA/ASAN İmza), ƏMAS 48 saatlıq elektron əmək müqaviləsi və Smeta idarəçiliyi.
2. **Real-Time Çat & Offline-First Sinxronizasiya:**
   - İş verən ↔ Usta arasında proqram içi canlı çat (`JobChatModal` + `chatStore`).
   - Idempotency açarlı offline mutasiya növbəsi (`offlineSync.ts` + `/api/v1/sync/batch`).
3. **Gələcək BigEye & AI Nəzarət İnfrastrukturu:**
   - Hash-zəncirli dəyişdirilməz Audit Jurnalı (`auditLedger.ts`).
   - Canlı Konfiqurasiya & Müdaxilə Mühərriki (`policyEngine.ts`) + BigEye RBAC API (`/api/v1/bigeye/*`).
   - AI Telemetriya Bus & Anomaliya Aşkarlanması (`aiControlBus.ts` + `/api/v1/ai/*`).
4. **Google Play Market Hazırlığı:**
   - Android `compileSdk = 35` / `targetSdk = 35`, R8/ProGuard optimizasiyası, `bundleRelease` (`.aab`).
   - Gizlilik Siyasəti, İstifadə Şərtləri, Data Safety bəyannaməsi, proqram içi + veb `/account-deletion` hesab silmə axını (`PLAY_STORE_CHECKLIST.md`).

## Son Sessiya Yaddaşı (2026-12-07 — Commit `88eb84c`)

### Tamamlanan 4-Rol İş Axını Yenilikləri
1. **Top Bar Çat Düyməsi, Oxunmamış Sayğac və Real-Time Çat:**
   - `TopBar.tsx` daxilində Gecə/Gündüz düyməsinin solunda oxunmamış sayğaclı Çat düyməsi (`topbar-chat-btn` / `topbar-chat-badge`).
   - `DeliveryMapView.tsx` içində Usta ↔ Kuryer çat bug-ı düzəldildi (kuryer mesajları canlı görür və birbaşa cavab yaza bilir).
   - `chatStore.ts` (`getUnifiedChatThreads`, `sendUnifiedChatMessage`, `markChatThreadRead`) və `UnifiedChatHubModal.tsx` İşverən ↔ Usta ↔ Market ↔ Kuryer əlaqəsini vahid axında sinxronlaşdırdı; düymə mətnləri ikonlarla qısaldıldı (`Bolt`, `Uber`, `Waze`, `Təhvil verdim`, `Təhvil aldım`, `İmtina`, `İşi bitir`, `Əlaqə`, `Çat`).
2. **İşverən Rezervlərinin Qruplaşdırılması:**
   - `PendingReservationsSection.tsx` ilk 3 rezervi birbaşa göstərir, 3-dən artıq olanları açılıb-bağlanan `+N rezerv` kartında toplayır.
3. **"Bağla" vs Qırmızı 2-Addımlı "İmtina" Düyməsi:**
   - `JobPrimaryActionBar.tsx` və `jobsStore.ts` (`workerWithdrawFromJob`): `Bağla` yalnız UI kartını bağlayır; qırmızı `İmtina` ustanı təsdiqlənmiş işdən çıxarıb elanı yenidən xəritəyə açır və `notificationBuilder.ts` ilə İşverənə bildiriş göndərir.
4. **Ustanın Marketləri Görməsi, Yanıb-Sönən Market Bildirişi, Sabit QR & 3 Mərhələli Təhvil:**
   - Usta qəbul edildikdə yaxın marketlər həm xəritədə, həm də `MenuScreen.tsx` (`m`/`km` məsafə + `Əlaqə`) bölməsində açılır.
   - `MarketMapView.tsx` və `mapIcons.ts` (`wl-alert-blink`) yanıb-sönən bildiriş göstərir, toxunduqda Usta Məlumat Kartı və canlı çat açılır.
   - Kuryerin sabit QR kodu (`WL-KURYER-2026`) toxunduqda modal kimi böyüyür; **ardıcıl 3-addımlı təhvil** (`dispatched` -> kuryer `"Təhvil verdim"` (`courier_delivered`) -> yalnız bundan sonra usta `"Təhvil aldım"` (`delivered`)) `WorkerMaterialOrdersList.tsx` və `WorkerCargoModal.tsx`-də sərt şəkildə tətbiq edilib.
5. **2-Mərhələli PİN (`Təsdiqlə` → `İşi bitir`), Profil Tarixçəsi & Avtomatik İşverən Qiymətləndirməsi:**
   - `WorkerHandoverPinForm.tsx`: düzgün PİN təsdiqindən sonra sahə kilidlənir və düymə `İşi bitir` düyməsinə çevrilir.
   - Bitmiş işlər `ProfileScreen.tsx` (`worker-completed-history`) tarixçəsinə düşür və İşverənə avtomatik `EmployerAutoRatingModal.tsx` (1–5 ulduz + rəy) açılır.

### Təsdiqlənmiş Yoxlama Bazası (Baseline)
- `npm.cmd run typecheck` (`tsc --noEmit`): 0 xəta
- `npm.cmd run lint` (`eslint .`): 0 xəta
- `npm.cmd run test` (`vitest run`): **21/21 test faylı, 61/61 test** keçdi (`workflowUpgrades.test.tsx` daxil olmaqla)
- `npm.cmd run build` (`vite build`): uğurlu (`dist/`)
- `releases/WorkLife-v3-debug.apk`: `4,118,036` bayt · SHA-256 `331535901FE6C188BE750B4F8A60744E1FFA52F19E17EFEF98ED4C3CA75B0259`
- `releases/WorkLife-v3-release.aab`: `1,823,924` bayt · SHA-256 `7F2E0CA06D156ACAD9C0EF6AEDD6AAFC2B6B5551D211412F507291714C521634`
- Canlı 4-cihazlı brauzer preview (`http://localhost:5180`): `final_step_55.png` ilə təsdiqləndi.

### Sabah Davam Etmək Üçün Növbəti Addımlar
1. İstifadəçinin 4-cihazlı canlı testdən sonra verəcəyi əlavə UI/UX və ya biznes məntiqi düzəlişlərini tətbiq etmək.
2. Real xəritə tile provayderi açarı və istehsal backend / Firebase / PostgreSQL konfiqurasiyasını qoşmaq.
3. Google Play Console release imzalama açarı (keystore) və marketə yükləmə mərhələsini tamamlamaq (`PLAY_STORE_CHECKLIST.md`).
4. Növbəti mərhələdə **BigEye** şirkət idarəetmə tətbiqini WorkLife-ın `/api/v1/bigeye/*` və `/api/v1/ai/*` interfeyslərinə qoşmaq.

## Tam Yenidənqurma Vəziyyəti (2026-12-07 — v4 Buraxılışı)

- **Şirkətlər Deaktivasiyası:** `HomeModule`, `MenuScreen`, `OwnedPortalsCard`, `CompanyMapView` daxilində `"Gələcəkdə mümkün olacaq"` kilidli bildirişlə deaktiv edilib (`BigEye/AI` gələcək modulu qorunub).
- **Səhifələr Arası Yaddaş (`draftPersistence.ts`):** Tab/subview, xəritə kamerası, iş yaratma formu, iş/market/kuryer seçimləri avtomatik saxlanılır.
- **4-Rəngli Bolt/Uber Xəritə & AZ YHQ Marşrut:** `bakuFallbackTileLayer.ts` (`light`/`dark`), `mobilityService.ts` + `useRoadRoutes.ts` (`driving` vs `walking` AZ YHQ manevrləri, avtomatik marşrut).
- **Qəbz / Çek Göndərişi:** `ShareReceiptButton` / `ShareReceiptModal` / `receiptFormat.ts` → `[QƏBZ]` kartı kimi çatda göndərilir.
- **İşverən Yenilikləri:** Inline `"Elan yarat"` + `"Peşə seç"` (18 peşə), ilk 3 rezerv + 4-cü `+N rezerv` düyməsi xəritənin altında birbaşa görünür, 1–3 icra olunan iş tam izolyasiya edilib (`inprog-section-*`).
- **Usta, Market & Kuryer:** `"Əlaqəyə gir"`, 1/10+ yanıb-sönən `MarketWorkerRequestsModal` (`Əlaqəni qəbul et`), `X` ilə bağlanan bildirişlər, tarix/saat/gün/ay/il filtrli yalnız Market `MarketArchiveView`, Kuryer `Fərdi olaraq` / `Şirkət olaraq` (`Gələcəkdə istifadəyə yararlı olacaq`), unikal sabit `WL-KRY-*` sistem QR kodu + ardıcıl 3-addımlı təhvil.
- **Yoxlama Nəticələri:** `tsc --noEmit` (0), `eslint .` (0), `vitest run` (**22/22 test faylı, 67/67 test**), `vite build` (uğurlu), `WorkLife-v3-debug.apk` (`4,360,980` bayt, SHA-256 `413516EF7D89BD47BF63C8DD8919133D9A3B5C7CD083095F4E044077890BA15C`), `WorkLife-v3-release.aab` (`1,827,421` bayt, SHA-256 `E64F2073317CA743D65510740EB988582B33A55EC8DE681BEC3153AAA1D5B3F0`), canlı preview `final_step_66.png`.

## Real Test Düzəlişləri və v5 Yenilikləri (2026-12-07)

1. **Kuryer – Usta – Market Təhvil-Təslim və Canlı İzləmə:**
   - `DeliveryMapView.tsx` + `marketStore.ts`: Kuryer `"Malı təhvil aldım"` (`courierConfirmPickupFromMarket`) və `"Təhvil aldığım malı ustaya təhvil verdim"` (`completeMaterialDelivery`).
   - `ProfileScreen.tsx`: Usta profilində `worker-profile-courier-orders` bölməsində kuryer məlumatı üzərində `"Malı təhvil aldım"` (`confirmMaterialReceivedByWorker`) təsdiq düyməsi.
   - `MarketMapView.tsx` & `CourierTrackingModal.tsx`: Marketdə `"Kuryer İzləmə"` canlı izləmə modalı (step irəliləməsi və koordinat) + Usta təsdiqindən sonra `"Kuryer təhvil verdi və Usta malı təhvil aldı!"` bildiriş banneri (`notificationBuilder.ts` + `market-handover-completed-banner`).
2. **Sağ Üst `X` Düymələri & Alt Panel State Qorunması (IndexedStack Keep-Alive):**
   - `App.tsx`: Alt panel (`BottomNav`) tabları unmount edilmir (`mountedTabs` + `hidden`/`block`), xəritəyə qayıdanda `resize` hadisəsi göndərilir.
   - `MarketMapView.tsx`, `DeliveryMapView.tsx`, `ProfileScreen.tsx`, `WorkerMapView.tsx`, `CompletedJobsRatingSection.tsx`: kart və pəncərələrdə sağ üst `X` bağlama/təmizləmə düymələri.
3. **Auth Hüquqları və AR Konstitusiyası / Plagiat-Dələduzluq Qadağası:**
   - `AuthScreen.tsx` aşağısında `"© 2026 WorkLife · Bütün istifadəçi hüquqları qorunur"`.
   - `RulesTermsModal.tsx` & `PrivacyScreen.tsx`: Azərbaycan Respublikasının Konstitusiyası və qanunvericiliyi çərçivəsi, plagiat (plaqarizm), dələduzluq, saxta elan və saxta sifarişlərə qadağa bəndləri.
4. **Ayarlar → "Tema" Rəng Sistemi & Avtomatik Dil / Türk dili (`tr`):**
   - `theme.tsx`, `index.css`, `SettingsScreen.tsx`: 6 canlı rəng teması (`Okean Firuzəyi`, `Kral Göyü`, `Zümrüd Yaşılı`, `Günəş Qızılı`, `Nar Çiçəyi`, `Qrafit Minimal`).
   - `i18n.tsx`, `tr.ts`, `countryConfig.ts`, `azMarketCatalog.ts`, `quickTasks.ts`, `locales.test.ts`: telefonun dilini avtomatik oxuyan `detectSystemLanguage()` + tam 4-dilli (`az`, `tr`, `ru`, `en`) sinxron lüğətlər.
5. **Dəstək Media Çatı, Profil → Şəxsi Mesajlar & Bolt/Uber/Waze Launcher:**
   - `SupportScreen.tsx` & `supportStore.ts`: şəkil yükləmə və səs yazma/oxutma (`<img>`, `<audio controls>`).
   - `PersonalMessagesScreen.tsx`, `AccountHubScreen.tsx`, `ProfileScreen.tsx`, `chatStore.ts`: `Profil → Mesajlar → Şəxsi mesajlar`.
   - `externalAppLauncher.ts`, `JobMobilityTransitPanel.tsx`, `DeliveryMapView.tsx`: Bolt, Uber, Waze dərin keçidləri və gələcək partnyor adaptasiyası.
6. **Yoxlama Nəticələri (v5):**
   - `npm.cmd run typecheck` (`tsc --noEmit`): 0 xəta
   - `npm.cmd run lint` (`eslint .`): 0 xəta
   - `npm.cmd run test` (`vitest run`): **23/23 test faylı, 76/76 test** keçdi (`worklifeV5FeedbackSuite.test.tsx` daxil olmaqla)
   - `npm.cmd run build` (`vite build`): uğurlu (`dist/`)
   - `releases/WorkLife-v3-debug.apk`: `4,285,343` bayt · SHA-256 `8370489DF08BDFA04C9A29722E80F9DA835EC93A7F36A1F40F235D5D496594ED`
   - `releases/WorkLife-v3-release.aab`: `1,841,317` bayt · SHA-256 `997818BDD91379301578BF2FA494FD032CC4BD89932F0091EAFBD1B717797E13`

## Vizual Kimlik #69 / #03 / #4 və Tam Terminologiya + Dil Təmizliyi (v5.1 — 2026-12-07)

1. **Loqo #69 (`Negativ Məkan WL`) & Açılış Ekranı #03 (`Midnight Cobalt`):**
   - `WorkLifeLogo69.tsx` + `public/favicon.svg` + `public/app-icon-69.svg` + `TopBar.tsx` + `AuthScreen.tsx`.
   - `SplashScreen.tsx`: 2 saniyəlik `#0B1120` Midnight Cobalt açılış ekranı + pilləli dolma şkalası (`0% → 24% → 54% → 82% → 100%`).
   - Android resursları (`ic_launcher_background.xml`, `ic_launcher_foreground.xml`, `mipmap-*/ic_launcher*.png`, `drawable*/splash.png`) Loqo #69 ilə yenilənib.
2. **Rəsmi Xəritə #4 (`Obsidian Gold Pro`):**
   - `bakuFallbackTileLayer.ts`: `OBSIDIAN_GOLD_PRO_PALETTE` (`#111113` land, `#1C1C20` su/blok, `#2D2D33` yol, `#3A3A42` sərhəd, `#F59E0B` qızılı aksent, `rgba(245, 158, 11, 0.32)` marşrut parıltısı, `#A1A1AA` etiket, `#18181B`/`#27272A` kartlar).
   - `CustomWorkLifeMap.tsx`, `mapIcons.ts`, `MapCanvas.tsx`, `index.css`: Obsidian Gold Pro ikili marşrut parıltısı, dönmə nöqtələri və `km • dəq` ETA nişanları.
3. **"İşverən → İşsahibi" Əvəzlənməsi və 100% Dil Təmizliyi (`AZ / TR / RU / EN`):**
   - Bütün `src/` və `index.html` fayllarında `işverən`/`iş verən`/`işəgötürən` terminləri **0 qalıqla** `İşsahibi` ilə əvəz edilib.
   - `az.ts`, `tr.ts`, `ru.ts`, `en.ts`, `i18n.tsx`, `supportStore.ts`, `chatStore.ts`, `SettingsScreen.tsx`, `SupportScreen.tsx`, `PersonalMessagesScreen.tsx`, `RulesTermsModal.tsx`, `PrivacyScreen.tsx`, `CompanyMapView.tsx`, `HomeModule.tsx`, `MenuScreen.tsx`, `ProfileScreen.tsx`, `DualAndroidStage.tsx`, `AuthScreen.tsx` daxil bütün UI 100% seçilmiş dildə işləyir.
4. **Yoxlama Nəticələri (`npm run verify` + Android):**
   - `npm.cmd run verify` (`tsc --noEmit`, `eslint .`, `vitest run`, `vite build`): **26/26 test faylı, 85/85 test** keçdi (`terminologyAndLanguageAudit.test.tsx` və `brandIdentityAndVisualFlow.test.tsx` daxil).
   - `releases/WorkLife-v3-debug.apk`: `4,299,157` bayt · SHA-256 `7EC30E4E70D384970E85713994DC575658FC5D0F23C837E8DC22456645EACC2E`
   - `releases/WorkLife-v3-release.aab`: `1,870,905` bayt · SHA-256 `E570A4C82C3CCD81A8CB979D63E2FE091A15962CBB901990A9E5B74F08ABCDEC`
