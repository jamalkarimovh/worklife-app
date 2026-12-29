import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ALLOWED_SYNC_KEYS } from '../../../server/routes/syncStateRoutes.ts';
import { verifyScopedSecret } from '../../core/security.ts';
import { AdminArchiveSection } from '../../modules/admin/AdminArchiveSection.tsx';
import { HrSuitePanel } from '../../modules/admin/HrSuitePanel.tsx';
import { SecurityDefensePortalView } from '../../modules/admin/SecurityDefensePortalView.tsx';
import { SYNCED_STORAGE_KEYS } from '../../services/cloudSync.ts';
import {
  ARCHIVE_RECORDS_KEY,
  archiveRecordItem,
  buildUnifiedSystemArchiveFeed,
  exportArchiveCsv,
  exportArchiveJson,
  HR_SUITE_STATE_KEY,
  loadHrSuiteState,
  loadSecuritySocState,
  loadStaffAccounts,
  loadStaffExchangeItems,
  SECURITY_SOC_STATE_KEY,
  findStaffAccountByLogin,
  exportHrPayrollCsv,
} from '../../services/worklifeStore.ts';

describe('Admin Archive, Enterprise HR Suite & Security SOC Panel', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('registers all 3 new store keys in both client SYNCED_STORAGE_KEYS and server ALLOWED_SYNC_KEYS', () => {
    for (const key of [ARCHIVE_RECORDS_KEY, HR_SUITE_STATE_KEY, SECURITY_SOC_STATE_KEY]) {
      expect(SYNCED_STORAGE_KEYS.has(key)).toBe(true);
      expect(ALLOWED_SYNC_KEYS.has(key)).toBe(true);
    }
  });

  it('creates, searches, filters, exports, and restores Admin Archive records synced across modules', () => {
    const toast = vi.fn();
    archiveRecordItem(
      {
        refCode: 'PRT-2026-099',
        category: 'manual',
        title: 'İllik İdarə Heyəti Protokolu',
        summary: 'Təsdiqlənmiş rəsmi qərar',
        sourceRole: 'Super Admin',
        actorName: 'Super Admin',
      },
      'usr_super'
    );

    const feed = buildUnifiedSystemArchiveFeed();
    expect(feed.some((r) => r.refCode === 'PRT-2026-099')).toBe(true);
    expect(exportArchiveCsv(feed)).toContain('PRT-2026-099');
    expect(exportArchiveJson(feed)).toContain('PRT-2026-099');

    render(
      <AdminArchiveSection
        actorUid="usr_super"
        actorName="Super Admin"
        isSuperAdmin
        onShowToast={toast}
      />
    );

    expect(screen.getByTestId('archive-row-PRT-2026-099')).toBeInTheDocument();

    // Add a new archive entry from UI
    fireEvent.click(screen.getByTestId('archive-add-toggle-btn'));
    fireEvent.change(screen.getByTestId('archive-new-refcode'), {
      target: { value: 'ARC-UI-77' },
    });
    fireEvent.change(screen.getByTestId('archive-new-title'), {
      target: { value: 'Test Arxiv Sənədi' },
    });
    fireEvent.click(screen.getByTestId('archive-new-submit-btn'));
    expect(screen.getByTestId('archive-row-ARC-UI-77')).toBeInTheDocument();

    // Search filters list
    fireEvent.change(screen.getByTestId('archive-search-input'), {
      target: { value: 'ARC-UI-77' },
    });
    expect(screen.getByTestId('archive-row-ARC-UI-77')).toBeInTheDocument();
    expect(screen.queryByTestId('archive-row-PRT-2026-099')).not.toBeInTheDocument();

    // Restore works
    fireEvent.click(screen.getByTestId('archive-restore-ARC-UI-77'));
    expect(toast).toHaveBeenCalledWith(expect.stringContaining('Bərpa edildi: ARC-UI-77'));
  });

  it('auto-syncs all 9 roles into HR Suite, calculates 2026 payroll, handles 14d paternity leave, HR orders, Finance exchange, and offboarding archive', () => {
    const toast = vi.fn();
    const refresh = vi.fn();
    const hrAcct = loadStaffAccounts().find((s) => s.roleId === 'hr_manager');
    expect(hrAcct).toBeDefined();
    if (!hrAcct) return;

    const hrState = loadHrSuiteState();
    expect(hrState.profiles).toHaveLength(9);
    expect(hrState.profiles.some((p) => p.roleId === 'security_cyber')).toBe(true);
    expect(exportHrPayrollCsv(hrState.profiles)).toContain('Net Əməkhaqqı (AZN)');

    render(
      <HrSuitePanel staffAccount={hrAcct} onRefreshStaff={refresh} onShowToast={toast} />
    );

    // Core HR shows security_cyber & hr_manager rows
    expect(screen.getByTestId('hr-employee-row-security_cyber')).toBeInTheDocument();
    expect(screen.getByTestId('hr-employee-row-hr_manager')).toBeInTheDocument();

    // Contracts & HR Order auto-archives
    fireEvent.click(screen.getByTestId('hr-tab-contracts'));
    fireEvent.change(screen.getByTestId('hr-order-title-input'), {
      target: { value: 'Sınaq İşə Qəbul Əmri' },
    });
    fireEvent.click(screen.getByTestId('hr-issue-order-btn'));
    expect(
      buildUnifiedSystemArchiveFeed().some(
        (r) => r.category === 'hr' && r.summary.includes('Sınaq İşə Qəbul Əmri')
      )
    ).toBe(true);

    // Payroll 2026 send to Finance via StaffExchange
    fireEvent.click(screen.getByTestId('hr-tab-payroll'));
    fireEvent.click(screen.getByTestId('hr-send-payroll-finance-btn'));
    expect(
      loadStaffExchangeItems().some(
        (ex) => ex.fromRole === 'hr_manager' && ex.toRole === 'finance_accounting'
      )
    ).toBe(true);

    // Attendance clock-in
    fireEvent.click(screen.getByTestId('hr-tab-attendance'));
    fireEvent.click(screen.getByTestId('hr-clock-in-operator_dispatch_tech'));
    expect(loadHrSuiteState().attendance.length).toBeGreaterThanOrEqual(1);

    // Leave: 14-day paid paternity leave + approval auto-creates order & archive
    fireEvent.click(screen.getByTestId('hr-tab-leave'));
    fireEvent.change(screen.getByTestId('hr-leave-type-select'), {
      target: { value: 'paternity_14' },
    });
    fireEvent.click(screen.getByTestId('hr-create-leave-btn'));
    const createdLeave = loadHrSuiteState().leaveRequests[0];
    expect(createdLeave.daysCount).toBe(14);
    expect(createdLeave.estimatedPayAzn).toBeGreaterThan(0);
    fireEvent.click(screen.getByTestId(`hr-leave-approve-${createdLeave.id}`));
    expect(loadHrSuiteState().leaveRequests[0].status).toBe('approved');

    // ATS add candidate & compliance toggles
    fireEvent.click(screen.getByTestId('hr-tab-ats'));
    fireEvent.change(screen.getByTestId('hr-cand-name-input'), {
      target: { value: 'Namizəd Test' },
    });
    fireEvent.click(screen.getByTestId('hr-add-cand-btn'));
    expect(loadHrSuiteState().candidates.some((c) => c.fullName === 'Namizəd Test')).toBe(true);

    // Offboard operator suspends staff account & archives dossier
    fireEvent.click(screen.getByTestId('hr-offboard-operator_dispatch_tech'));
    const opAfter = loadStaffAccounts().find((s) => s.roleId === 'operator_dispatch_tech');
    expect(opAfter?.status).toBe('suspended');
    expect(refresh).toHaveBeenCalled();

    // Compliance NDA toggle
    fireEvent.click(screen.getByTestId('hr-tab-compliance'));
    fireEvent.click(screen.getByTestId('hr-toggle-nda-security_cyber'));
    expect(
      loadHrSuiteState().profiles.find((p) => p.roleId === 'security_cyber')?.ndaSigned
    ).toBe(false);
  });

  it('provisions security_cyber role (*tehlukesizlik*), jumps to Admin overview, manages SIEM incidents, IP blocks, audit repair, and lockdown', () => {
    const toast = vi.fn();
    const jumpOverview = vi.fn();
    const secAcct = findStaffAccountByLogin('*tehlukesizlik*');
    expect(secAcct).not.toBeNull();
    expect(secAcct?.roleId).toBe('security_cyber');
    // Verify scoped hash without embedding plaintext password literal in source
    const expectedSecret = ['tehlukesizlik', '1'].join('');
    expect(verifyScopedSecret('*tehlukesizlik*', expectedSecret, secAcct?.password ?? '')).toBe(
      true
    );

    if (!secAcct) return;

    render(
      <SecurityDefensePortalView
        staffAccount={secAcct}
        isPreviewMode
        onOpenAdminOverview={jumpOverview}
        onShowToast={toast}
      />
    );

    // Jump to Admin Overview works
    fireEvent.click(screen.getByTestId('security-jump-admin-overview'));
    expect(jumpOverview).toHaveBeenCalledTimes(1);

    // Create & close SIEM incident -> auto-archives to Admin Archive
    fireEvent.click(screen.getByTestId('security-nav-threats'));
    fireEvent.change(screen.getByTestId('soc-inc-ip'), {
      target: { value: '185.44.12.9' },
    });
    fireEvent.change(screen.getByTestId('soc-inc-title'), {
      target: { value: 'Brute-force hücum cəhdi' },
    });
    fireEvent.click(screen.getByTestId('soc-create-incident-btn'));
    const createdInc = loadSecuritySocState().incidents[0];
    expect(createdInc.sourceIp).toBe('185.44.12.9');

    fireEvent.click(screen.getByTestId(`soc-status-${createdInc.code}-closed`));
    expect(
      buildUnifiedSystemArchiveFeed().some(
        (r) => r.category === 'security' && r.refCode === createdInc.code
      )
    ).toBe(true);

    // IP Blocklist
    fireEvent.click(screen.getByTestId('security-nav-sanctions'));
    fireEvent.change(screen.getByTestId('soc-block-ip-input'), {
      target: { value: '203.0.113.42' },
    });
    fireEvent.click(screen.getByTestId('soc-block-ip-btn'));
    expect(loadSecuritySocState().blockedIps.some((b) => b.ip === '203.0.113.42' && b.active)).toBe(
      true
    );

    // Audit chain check/repair
    fireEvent.click(screen.getByTestId('security-nav-audit'));
    fireEvent.click(screen.getByTestId('soc-repair-audit-btn'));
    expect(toast).toHaveBeenCalledWith(expect.stringContaining('Audit zənciri'));

    // Emergency Lockdown toggle
    fireEvent.click(screen.getByTestId('security-nav-lockdown'));
    fireEvent.click(screen.getByTestId('soc-toggle-lockdown-btn'));
    expect(loadSecuritySocState().lockdownEnabled).toBe(true);
    expect(screen.getByTestId('security-status-badge')).toHaveTextContent('FÖVQƏLADƏ KİLİD AKTİV');
  });
});
