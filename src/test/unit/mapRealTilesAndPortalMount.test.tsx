import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PortalId } from '../../core/countryConfig.ts';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthModule.tsx';
import { CustomWorkLifeMap } from '../../modules/map/CustomWorkLifeMap.tsx';
import { ONLINE_TILE_PROVIDERS } from '../../modules/map/hooks/useLeafletMap.ts';
import { loadJobs } from '../../services/worklifeStore.ts';

function MapHarness({ activePortal }: { activePortal: PortalId }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider instanceId="test_map_device" defaultPresetPortal={activePortal} allowMultiPortalDemo>
          <CustomWorkLifeMap
            persistenceScope="test_map_scope"
            activePortal={activePortal}
            jobs={loadJobs()}
            selectedProfession="all"
            onSelectProfession={vi.fn()}
            onJobsChanged={vi.fn()}
            onShowToast={vi.fn()}
          />
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('Real street map tiles, Obsidian/Daylight toggle, and portal switching mount', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('defines 3 HTTPS real-tile providers starting with Google Maps', () => {
    expect(ONLINE_TILE_PROVIDERS).toHaveLength(3);
    expect(ONLINE_TILE_PROVIDERS[0].id).toBe('google-maps');
    expect(ONLINE_TILE_PROVIDERS[0].url).toContain('google.com');
    for (const provider of ONLINE_TILE_PROVIDERS) {
      expect(provider.url.startsWith('https://')).toBe(true);
    }
  });

  it('attaches .wl-real-tile-layer on mount and preserves a live Leaflet map across portal switches', () => {
    const { container, rerender } = render(<MapHarness activePortal="worker" />);

    const assertLiveMap = () => {
      const mapRoot = container.querySelector('[data-map-palette="obsidian-gold-pro"]');
      expect(mapRoot).toBeInTheDocument();
      const pane = mapRoot?.querySelector('.leaflet-pane');
      expect(pane).toBeInTheDocument();
      expect(pane?.children.length ?? 0).toBeGreaterThan(0);
      const realTileLayer = mapRoot?.querySelector('.wl-real-tile-layer');
      expect(realTileLayer).toBeInTheDocument();
    };

    assertLiveMap();

    rerender(<MapHarness activePortal="employer" />);
    assertLiveMap();

    rerender(<MapHarness activePortal="market" />);
    assertLiveMap();
  });

  it('toggles data-map-style between obsidian and daylight on click', () => {
    const { container } = render(<MapHarness activePortal="worker" />);

    const getMapRoot = () => container.querySelector('[data-map-palette="obsidian-gold-pro"]');
    expect(getMapRoot()).toHaveAttribute('data-map-style', 'obsidian');
    expect(getMapRoot()?.className).toContain('wl-map-obsidian');

    const toggleBtn = screen.getByTestId('map-style-toggle');
    fireEvent.click(toggleBtn);
    expect(getMapRoot()).toHaveAttribute('data-map-style', 'daylight');
    expect(getMapRoot()?.className).toContain('wl-map-daylight');
    expect(container.querySelector('.leaflet-container')).toBeInTheDocument();
    expect(container.querySelector('.wl-real-tile-layer')).toBeInTheDocument();

    fireEvent.click(toggleBtn);
    expect(getMapRoot()).toHaveAttribute('data-map-style', 'obsidian');
    expect(container.querySelector('.leaflet-container')).toBeInTheDocument();
    expect(container.querySelector('.wl-real-tile-layer')).toBeInTheDocument();
  });
});
