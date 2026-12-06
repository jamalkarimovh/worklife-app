# WorkLife v3 (`jamal3`) — Layihə Vəziyyəti

**Tarix:** 2026-12-06  
**Qovluq:** `C:\Users\Admin\Desktop\jamal3`  
**Canlı Preview:** `npm.cmd run dev` → `http://localhost:5179`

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
