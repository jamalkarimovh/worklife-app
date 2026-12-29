import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminUnlimitedControlCenter } from '../../modules/admin/AdminUnlimitedControlCenter.tsx';
import { SecurityDefensePortalView } from '../../modules/admin/SecurityDefensePortalView.tsx';
import {
  buildUnifiedSystemArchiveFeed,
  classifyIpAddress,
  executeAgentCommand,
  exportDetectiveDossierCsv,
  exportDetectiveDossierJson,
  findStaffAccountByLogin,
  investigateWithDetectiveAi,
  loadAdminConfig,
  loadSecuritySocState,
  loadStaffExchangeItems,
  runAgentDefenseScan,
  createSecurityIncident,
} from '../../services/worklifeStore.ts';

describe('SOC AI Engines (AGENT & DEDEKTİV) & Upgraded Limitsiz İdarəetmə', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('runs AI AGENT defense scan, auto-mitigates critical incidents, and responds to natural Azerbaijani commands', () => {
    // Seed a critical incident and weaken policy
    createSecurityIncident(
      {
        type: 'brute_force',
        severity: 'critical',
        title: 'Çoxsaylı uğursuz giriş cəhdi',
        details: 'Admin girişinə təkrar cəhd',
        sourceIp: '198.51.100.45',
      },
      'soc_test'
    );

    const scanRes = runAgentDefenseScan({
      actorUid: 'soc_test',
      actorName: 'SOC Test',
      autoMitigate: true,
    });

    expect(scanRes.findings.length).toBeGreaterThan(0);
    expect(scanRes.postureScore).toBeGreaterThanOrEqual(80);
    const socAfter = loadSecuritySocState();
    expect(socAfter.blockedIps.some((b) => b.ip === '198.51.100.45' && b.active)).toBe(true);
    expect(socAfter.incidents[0].status).toBe('mitigated');
    expect(socAfter.agentActions.length).toBeGreaterThan(0);

    // Command interpreter safe simulation test
    const cmdRes = executeAgentCommand('təhlükəsiz hücum test simulyasiyası', {
      actorUid: 'soc_test',
      actorName: 'SOC Test',
    });
    expect(cmdRes.executedAction).toBe('simulation_mitigated');
    expect(cmdRes.reply).toContain('198.51.100.77');
    expect(loadSecuritySocState().blockedIps.some((b) => b.ip === '198.51.100.77')).toBe(true);
  });

  it('runs AI DEDEKTİV forensic engine, correlates incidents/sanctions/MITRE tactics, and exports JSON/CSV', () => {
    expect(classifyIpAddress('192.168.1.5').ipClass).toBe('private_lan');
    expect(classifyIpAddress('127.0.0.1').ipClass).toBe('loopback');
    expect(classifyIpAddress('8.8.8.8').isPublic).toBe(true);

    createSecurityIncident(
      {
        type: 'xss_attempt',
        severity: 'high',
        title: 'XSS payload cəhdi',
        details: 'Elan başlığında skript cəhdi',
        sourceIp: '203.0.113.88',
      },
      'soc_test'
    );

    const dossier = investigateWithDetectiveAi({
      query: '203.0.113.88',
      actorUid: 'soc_test',
      actorName: 'SOC Dedektiv',
      liveGeoOverride: {
        country: 'Almaniya',
        city: 'Frankfurt',
        isp: 'Test Hosting GmbH',
        org: 'Cloud Corp',
        asn: 'AS64496',
        timezone: 'Europe/Berlin',
        source: 'ipwho_live',
      },
    });

    expect(dossier.resolvedIp).toBe('203.0.113.88');
    expect(dossier.geo.country).toBe('Almaniya');
    expect(dossier.geo.asn).toBe('AS64496');
    expect(dossier.correlatedIncidentsCount).toBe(1);
    expect(dossier.mitreTactics.some((t) => t.includes('TA0001'))).toBe(true);
    expect(dossier.riskScore).toBeGreaterThanOrEqual(40);
    expect(exportDetectiveDossierJson(dossier)).toContain('203.0.113.88');
    expect(exportDetectiveDossierCsv([dossier])).toContain('Frankfurt');
  });

  it('renders AI AGENT & AI DEDEKTİV tabs inside SecurityDefensePortalView with Archive & Director handoff', async () => {
    const secAcct = findStaffAccountByLogin('*tehlukesizlik*');
    expect(secAcct).not.toBeNull();
    if (!secAcct) return;
    const toast = vi.fn();

    render(
      <SecurityDefensePortalView
        staffAccount={secAcct}
        isPreviewMode
        onShowToast={toast}
      />
    );

    // AI AGENT tab
    fireEvent.click(screen.getByTestId('security-nav-agent_ai'));
    expect(screen.getByTestId('security-ai-agent-view')).toBeInTheDocument();
    expect(screen.getAllByTestId('admin-help-sec_ai_agent').length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByTestId('agent-sim-btn'));
    expect(loadSecuritySocState().incidents.some((i) => i.sourceIp === '198.51.100.77')).toBe(true);

    // AI DEDEKTİV tab
    fireEvent.click(screen.getByTestId('security-nav-detective_ai'));
    expect(screen.getByTestId('security-ai-detective-view')).toBeInTheDocument();
    expect(screen.getAllByTestId('admin-help-sec_ai_detective').length).toBeGreaterThanOrEqual(2);
    fireEvent.change(screen.getByTestId('detective-target-input'), {
      target: { value: '198.51.100.77' },
    });
    fireEvent.click(screen.getByTestId('detective-run-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('detective-active-dossier')).toBeInTheDocument();
    });

    // Send dossier to Admin Archive & Director Exchange
    fireEvent.click(screen.getByTestId('detective-archive-btn'));
    expect(buildUnifiedSystemArchiveFeed().some((r) => r.category === 'security')).toBe(true);
    fireEvent.click(screen.getByTestId('detective-escalate-btn'));
    expect(
      loadStaffExchangeItems().some(
        (ex) => ex.fromRole === 'security_cyber' && ex.toRole === 'director'
      )
    ).toBe(true);
  });

  it('upgrades AdminUnlimitedControlCenter with 5th tab (Rejimlər & AI), block duplication, JSON import, archive snapshot, and full ? help', () => {
    const toast = vi.fn();
    let cfg = loadAdminConfig();
    const onConfigUpdated = vi.fn((next) => {
      cfg = next;
    });

    const { rerender } = render(
      <AdminUnlimitedControlCenter
        accountUid="usr_super"
        config={cfg}
        canEditTexts
        canManageGovernance
        onConfigUpdated={onConfigUpdated}
        onShowToast={toast}
      />
    );

    // Check ? help icons on all 5 tabs
    expect(screen.getByTestId('admin-help-unlimited_tab_texts')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-unlimited_tab_blocks')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-unlimited_tab_controls')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-unlimited_tab_backup')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-unlimited_tab_presets')).toBeInTheDocument();

    // Edited-only filter toggle
    fireEvent.click(screen.getByTestId('admin-cms-edited-only-btn'));
    expect(screen.getByTestId('admin-help-unlimited_cms_edited_filter')).toBeInTheDocument();

    // Blocks tab: create + duplicate block
    fireEvent.click(screen.getByTestId('admin-unlimited-tab-blocks'));
    fireEvent.change(screen.getByTestId('admin-block-title-input'), {
      target: { value: 'Kampaniya Kartı' },
    });
    fireEvent.click(screen.getByTestId('admin-block-save-btn'));
    expect(onConfigUpdated).toHaveBeenCalled();

    rerender(
      <AdminUnlimitedControlCenter
        accountUid="usr_super"
        config={cfg}
        canEditTexts
        canManageGovernance
        onConfigUpdated={onConfigUpdated}
        onShowToast={toast}
      />
    );

    const firstBlockId = cfg.customBlocks[0]?.id;
    expect(firstBlockId).toBeDefined();
    fireEvent.click(screen.getByTestId(`admin-block-dup-${firstBlockId}`));
    expect(cfg.customBlocks.length).toBeGreaterThanOrEqual(2);

    // Backup tab: Archive Snapshot + JSON Import
    fireEvent.click(screen.getByTestId('admin-unlimited-tab-backup'));
    fireEvent.click(screen.getByTestId('admin-unlimited-archive-snapshot-btn'));
    expect(
      buildUnifiedSystemArchiveFeed().some((r) => r.sourceRole === 'Limitsiz İdarəetmə')
    ).toBe(true);
    fireEvent.change(screen.getByTestId('admin-unlimited-import-json-input'), {
      target: {
        value: JSON.stringify({
          textOverrides: { 'nav.home': 'Ana Səhifə (Bərpa)' },
          systemSettings: { maxSearchRadiusKm: 333 },
        }),
      },
    });
    fireEvent.click(screen.getByTestId('admin-unlimited-import-json-btn'));
    expect(toast).toHaveBeenCalledWith(expect.stringContaining('bərpa edildi'));

    // 5th tab: Rejimlər & AI Bridge
    fireEvent.click(screen.getByTestId('admin-unlimited-tab-presets'));
    expect(screen.getByTestId('unlimited-ai-bridge-card')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-unlimited_ai_bridge')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('unlimited-preset-peak'));
    expect(toast).toHaveBeenCalledWith(expect.stringContaining('Pik Saat'));
    fireEvent.click(screen.getByTestId('unlimited-ai-scan-btn'));
    expect(loadSecuritySocState().agentActions.length).toBeGreaterThan(0);
  });
});
