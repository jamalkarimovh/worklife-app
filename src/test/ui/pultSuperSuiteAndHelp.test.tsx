import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GlobalDesignStudioOverlay } from '../../modules/admin/GlobalDesignStudioOverlay.tsx';
import {
  alignBlueprintElements,
  BLUEPRINT_ICON_LIST,
  computeAnchoredBlueprintBounds,
  computeSmartSnapResult,
  createBlueprintElement,
  distributeBlueprintElements,
  getBlueprintsForContext,
  isBlueprintVisibleToViewer,
  loadCustomBlueprints,
} from '../../modules/admin/customBlueprintStore.ts';
import { PULT_HELP_CATALOG, type PultHelpKey } from '../../modules/admin/pultHelpCatalog.tsx';
import {
  createPultSnapshot,
  executeAiPultCommand,
  exportPultBundleJson,
  importPultBundleJson,
  loadPultSnapshots,
  restorePultSnapshot,
} from '../../modules/admin/pultSuperStore.ts';
import {
  getDefaultUniversalUiLayout,
  resolveStyleToCssProperties,
  setUniversalItemStyle,
} from '../../modules/admin/universalLayoutStore.ts';
import {
  loadArchiveRecords,
  loadStaffExchangeItems,
} from '../../services/worklifeStore.ts';

describe('Pult Super-Suite (10 New Features) & Full ? Help Badge Coverage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('1. Every Pult ? help key has rich Azerbaijani explanation (whatItDoes) and usageExample', () => {
    const keys = Object.keys(PULT_HELP_CATALOG) as PultHelpKey[];
    expect(keys.length).toBeGreaterThanOrEqual(45);
    for (const k of keys) {
      const entry = PULT_HELP_CATALOG[k];
      expect(entry.title.trim().length).toBeGreaterThan(3);
      expect(entry.whatItDoes.trim().length).toBeGreaterThan(15);
      expect(entry.usageExample.trim().length).toBeGreaterThan(15);
    }
    expect(BLUEPRINT_ICON_LIST.length).toBeGreaterThanOrEqual(38);
  });

  it('2. Supports 3D Titan depth, micro-animations, live badges, smart snap, align/distribute, role visibility & anchors', () => {
    const styled = setUniversalItemStyle(getDefaultUniversalUiLayout(), 'z1', 'b1', {
      depth3dPreset: 'titan_3d',
      hoverAnim: 'lift',
      glassBlurPx: 14,
      badgeText: 'CANLI',
      badgeTone: 'emerald',
      badgePulse: true,
    });
    const css = resolveStyleToCssProperties(styled.zones['z1']?.styles?.['b1']);
    expect(css.boxShadow).toContain('inset');
    expect(css.backdropFilter).toBe('blur(14px)');

    // Create 3 widgets & test smart snap + align + distribute
    const r1 = createBlueprintElement([], {
      kind: 'kpi_card',
      contextKey: 'admin:overview',
      contextLabel: 'İcmal',
      x: 40,
      y: 104,
      width: 200,
      height: 96,
      visibilityScope: 'draft_me',
      anchorMode: 'top_right',
      createdByUid: 'admin_1',
    });
    const r2 = createBlueprintElement(r1.nextItems, {
      kind: 'mini_gauge',
      contextKey: 'admin:overview',
      contextLabel: 'İcmal',
      x: 300,
      y: 144,
      width: 200,
      height: 96,
      visibilityScope: 'selected_roles',
      allowedRoles: ['security_cyber'],
      createdByUid: 'admin_1',
    });
    const r3 = createBlueprintElement(r2.nextItems, {
      kind: 'live_clock',
      contextKey: 'admin:overview',
      contextLabel: 'İcmal',
      x: 760,
      y: 180,
      width: 200,
      height: 96,
      createdByUid: 'admin_1',
    });

    expect(r1.created.code).toBe('WL-KPI-01');
    expect(r2.created.code).toBe('WL-GAU-01');
    expect(r3.created.code).toBe('WL-CLK-01');

    // Role visibility checks
    expect(
      isBlueprintVisibleToViewer(r1.created, {
        actorUid: 'other_user',
        canEdit: false,
        isDesignActive: false,
      })
    ).toBe(false);
    expect(
      isBlueprintVisibleToViewer(r2.created, {
        actorUid: 'soc_user',
        canEdit: false,
        isDesignActive: false,
        viewerRole: 'security_cyber',
      })
    ).toBe(true);
    expect(
      isBlueprintVisibleToViewer(r2.created, {
        actorUid: 'hr_user',
        canEdit: false,
        isDesignActive: false,
        viewerRole: 'hr_manager',
      })
    ).toBe(false);

    // Responsive anchor check
    const anchored = computeAnchoredBlueprintBounds(r1.created, 1280, 800);
    expect(anchored.x).toBe(1280 - 200 - 24);

    // Smart magnetic snap check
    const snap = computeSmartSnapResult(
      { id: 'moving', x: 43, y: 102, width: 160, height: 40 },
      r3.nextItems,
      1280,
      800,
      true
    );
    expect(snap.snappedX).toBe(40);
    expect(snap.snappedY).toBe(104);
    expect(snap.guides.length).toBeGreaterThan(0);

    // Align top & distribute horizontally
    const topAligned = alignBlueprintElements(r3.nextItems, 'admin:overview', 'top');
    expect(topAligned.every((i) => i.y === 104)).toBe(true);
    const distributed = distributeBlueprintElements(topAligned, 'admin:overview', 'horizontal');
    expect(distributed[1].x).toBeGreaterThan(distributed[0].x + distributed[0].width);
  });

  it('3. Time-Machine Snapshots sync with Official Archive, Export/Import JSON & AI Commander builds live-wired elements', () => {
    const aiRes = executeAiPultCommand({
      prompt: 'Sağ üstdə qızılı 3D Maliyyə Hesabatı düyməsi yarat və Maliyyə panelinə bağla',
      items: [],
      contextKey: 'admin:overview',
      contextLabel: 'Admin İcmal',
      actorUid: 'sa_1',
    });
    expect(aiRes.created.tone).toBe('gold');
    expect(aiRes.created.anchorMode).toBe('top_right');
    expect(aiRes.created.customStyle?.depth3dPreset).toBe('titan_3d');
    expect(aiRes.created.liveAction?.kind).toBe('open_admin_tab');
    expect(aiRes.created.liveAction?.target).toBe('finance');

    const snap = createPultSnapshot({
      name: 'Qızılı Test Versiyası',
      layoutMap: getDefaultUniversalUiLayout(),
      blueprints: aiRes.nextItems,
      actorUid: 'sa_1',
    });
    expect(snap.refCode).toBe('PULT-SNAP-001');
    expect(loadPultSnapshots()).toHaveLength(1);
    expect(loadArchiveRecords().some((a) => a.refCode === 'PULT-SNAP-001')).toBe(true);

    const json = exportPultBundleJson(getDefaultUniversalUiLayout(), aiRes.nextItems);
    window.localStorage.clear();
    const imp = importPultBundleJson(json, 'sa_1');
    expect(imp.ok).toBe(true);
    expect(loadCustomBlueprints()).toHaveLength(1);

    // Restore snapshot after re-creating
    const snap2 = createPultSnapshot({
      name: 'İkinci Versiya',
      layoutMap: getDefaultUniversalUiLayout(),
      blueprints: aiRes.nextItems,
      actorUid: 'sa_1',
    });
    expect(restorePultSnapshot(snap2.id, 'sa_1')?.name).toBe('İkinci Versiya');
  });

  it('4. Interactive Pult UI opens ? help modals, creates Live Widgets, broadcasts Templates, runs AI & executes Live Actions', () => {
    const toast = vi.fn();
    render(
      <div>
        <div data-wl-zone="test:pult_zone">
          <button type="button" data-testid="demo-target-btn">
            Nümunə Düymə
          </button>
        </div>
        <GlobalDesignStudioOverlay
          isManagementAccount
          accountUid="sa_uid"
          inAdminPanel
          activeContextLabel="Admin İcmal"
          activeContextKey="admin:overview"
          onShowToast={toast}
        />
      </div>
    );

    // Open Pult
    fireEvent.click(screen.getByTestId('global-floating-design-btn'));
    expect(screen.getByTestId('global-design-dpad-panel')).toBeInTheDocument();

    // Click a ? help badge on "Vidjet +" without triggering widget picker
    fireEvent.click(screen.getByTestId('pult-help-pult_create_widget'));
    expect(screen.getByTestId('pult-help-pult_create_widget-modal')).toBeInTheDocument();
    expect(screen.queryByTestId('pult-live-widget-picker')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('pult-help-pult_create_widget-close-btn'));

    // Toggle Grid & Viewport Simulator
    fireEvent.click(screen.getByTestId('pult-toggle-grid-btn'));
    expect(screen.getByTestId('pult-grid-ruler-overlay')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('pult-viewport-sim-btn'));
    expect(screen.getByTestId('pult-viewport-sim-frame')).toBeInTheDocument();

    // Create a Live KPI Widget
    fireEvent.click(screen.getByTestId('pult-create-widget-btn'));
    fireEvent.click(screen.getByTestId('pult-widget-kind-kpi_card'));
    expect(screen.getByTestId('blueprint-spec-editor-modal')).toBeInTheDocument();

    // Wire a Live EX- Staff Exchange action & test it right inside the modal!
    fireEvent.change(screen.getByTestId('blueprint-live-action-kind-select'), {
      target: { value: 'send_staff_exchange' },
    });
    fireEvent.click(screen.getByTestId('blueprint-test-live-action-btn'));
    expect(loadStaffExchangeItems().length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByTestId('blueprint-editor-save-btn'));

    // Open AI Commander Drawer & generate an element from prompt
    fireEvent.click(screen.getByTestId('pult-tool-ai-btn'));
    expect(screen.getByTestId('pult-super-drawer-ai')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('pult-ai-sample-2'));
    fireEvent.click(screen.getByTestId('pult-ai-execute-btn'));
    expect(getBlueprintsForContext(loadCustomBlueprints(), 'admin:overview').length).toBe(2);

    // Open Templates Drawer & broadcast a built-in template across all 9 role panels
    fireEvent.click(screen.getByTestId('pult-tool-templates-btn'));
    fireEvent.click(screen.getByTestId('pult-template-broadcast-tpl_builtin_soc_3d'));
    expect(getBlueprintsForContext(loadCustomBlueprints(), 'staff:security_cyber')).toHaveLength(1);
    expect(getBlueprintsForContext(loadCustomBlueprints(), 'staff:hr_manager')).toHaveLength(1);

    // Open Layers Drawer & raise Z-Index
    fireEvent.click(screen.getByTestId('pult-tool-layers-btn'));
    fireEvent.click(screen.getByTestId('pult-layer-zup-WL-KPI-01'));
    const kpiAfterZ = loadCustomBlueprints().find((b) => b.code === 'WL-KPI-01');
    expect(kpiAfterZ?.zIndexOffset).toBe(2);

    // Keyboard shortcut Ctrl+D duplicates selected blueprint
    fireEvent.keyDown(window, { key: 'd', ctrlKey: true });
    expect(getBlueprintsForContext(loadCustomBlueprints(), 'admin:overview').length).toBe(3);

    // Before/After Compare temporarily hides custom blueprints
    fireEvent.click(screen.getByTestId('pult-compare-original-btn'));
    expect(screen.queryByTestId('custom-blueprint-canvas')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('pult-compare-original-btn'));
    expect(screen.getByTestId('custom-blueprint-canvas')).toBeInTheDocument();
  });
});
