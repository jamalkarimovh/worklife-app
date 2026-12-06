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
