import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { loadAdminConfig } from '../../services/worklifeStore.ts';
import { AdminUnlimitedControlCenter } from '../../modules/admin/AdminUnlimitedControlCenter.tsx';
import { AdminLiveMapSection } from '../../modules/admin/AdminLiveMapSection.tsx';
import { AdminThemesPanel } from '../../modules/admin/AdminThemesPanel.tsx';
import { ThemeProvider } from '../../core/theme.tsx';

describe('Limitsiz İdarəetmə upgrades, complete Admin ? help coverage & Admin Live Map fixes', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('1. AdminUnlimitedControlCenter has 4 tabs, ? help icons, block edit, emergency lock & JSON export/blueprints', () => {
    const cfg = loadAdminConfig();
    const onConfigUpdated = vi.fn();
    const toast = vi.fn();

    render(
      <AdminUnlimitedControlCenter
        accountUid="sa_uid"
        config={cfg}
        canEditTexts
        canManageGovernance
        onConfigUpdated={onConfigUpdated}
        onShowToast={toast}
      />
    );

    // Header & all 4 tabs have ? help icons
    expect(screen.getByTestId('admin-help-unlimited_header')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-unlimited_tab_texts')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-unlimited_tab_blocks')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-unlimited_tab_controls')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-unlimited_tab_backup')).toBeInTheDocument();

    // Clicking ? opens Azerbaijani help modal
    fireEvent.click(screen.getByTestId('admin-help-unlimited_header'));
    expect(screen.getByText('Limitsiz İdarəetmə Mərkəzi', { selector: 'h3, h4, p, div' })).toBeInTheDocument();

    // Switch to Bloklar -> create a block -> edit button works
    fireEvent.click(screen.getByTestId('admin-unlimited-tab-blocks'));
    fireEvent.change(screen.getByTestId('admin-block-title-input'), {
      target: { value: 'Kampaniya Kartı' },
    });
    fireEvent.click(screen.getByTestId('admin-block-save-btn'));
    expect(onConfigUpdated).toHaveBeenCalled();

    // Switch to İxrac & Ehtiyat -> Export JSON, Emergency Lock & Blueprints list present
    fireEvent.click(screen.getByTestId('admin-unlimited-tab-backup'));
    expect(screen.getByTestId('admin-unlimited-export-json-btn')).toBeInTheDocument();
    expect(screen.getByTestId('admin-unlimited-emergency-btn')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-unlimited_backup_export')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-unlimited_emergency_lock')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-unlimited_blueprints_list')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-unlimited-emergency-btn'));
    expect(toast).toHaveBeenCalledWith('Fövqəladə texniki fasilə aktivləşdirildi');
  });

  it('2. AdminThemesPanel renders ? help icons without nesting buttons', () => {
    render(
      <ThemeProvider>
        <AdminThemesPanel actorUid="sa_uid" onShowToast={vi.fn()} />
      </ThemeProvider>
    );
    expect(screen.getByTestId('admin-help-themes_header')).toBeInTheDocument();
    expect(screen.getAllByTestId('admin-help-themes_card').length).toBeGreaterThanOrEqual(5);
  });

  it('3. AdminLiveMapSection supports daylight/obsidian tiles, provider switcher, fit-all, zoom badge & ? icons', () => {
    const toast = vi.fn();
    render(
      <AdminLiveMapSection
        devices={[
          {
            clientId: 'dev_1',
            platform: 'pc_web',
            ip: '185.91.209.218',
            userAgentShort: 'Chrome · Windows',
            lat: 40.37767,
            lng: 49.89201,
            cityLabel: 'Baku (IP)',
            geoSource: 'ip_estimate',
            lastSeenAtIso: new Date().toISOString(),
            connectedViaSse: true,
          },
        ]}
        focusedDeviceId={null}
        onFocusDevice={vi.fn()}
        users={[]}
        onlineUidSet={new Set()}
        jobs={[]}
        callouts={[]}
        stores={[]}
        onShowToast={toast}
      />
    );

    const mapWrap = screen.getByTestId('admin-leaflet-map-container').parentElement!;
    expect(mapWrap.className).toContain('wl-map-obsidian');

    // Toggle Daylight / Night
    fireEvent.click(screen.getByTestId('admin-map-daylight-toggle'));
    expect(mapWrap.className).toContain('wl-map-daylight');

    // Switch map provider to OSM and Offline
    fireEvent.click(screen.getByTestId('admin-map-provider-osm-standard'));
    expect(toast).toHaveBeenCalledWith('Xəritə mənbəyi: OSM');
    fireEvent.click(screen.getByTestId('admin-map-provider-offline'));
    expect(toast).toHaveBeenCalledWith('Xəritə mənbəyi: Oflayn');

    // Zoom controls & badge carry data-map-control="true"
    expect(screen.getByTestId('admin-map-zoom-badge')).toHaveAttribute('data-map-control', 'true');
    expect(screen.getByTestId('admin-map-zoom-in-btn')).toHaveAttribute('data-map-control', 'true');
    expect(screen.getByTestId('admin-map-zoom-out-btn')).toHaveAttribute('data-map-control', 'true');
    expect(screen.getByTestId('admin-map-fit-all-btn')).toBeInTheDocument();

    // Complete ? help icons present on Admin Live Map
    expect(screen.getByTestId('admin-help-admin_map_section')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-map_gps_refresh')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-map_daylight_toggle')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-map_provider_switch')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-map_fit_all')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-map_zoom_controls')).toBeInTheDocument();
    expect(screen.getByTestId('admin-help-map_devices_panel')).toBeInTheDocument();
  });
});
