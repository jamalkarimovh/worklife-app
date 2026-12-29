import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GlobalDesignStudioOverlay } from '../../modules/admin/GlobalDesignStudioOverlay.tsx';
import {
  captureComputedStyleFromElement,
  getDefaultUniversalUiLayout,
  normalizeUniversalUiLayout,
  resetUniversalItemStyle,
  resolveStyleToCssProperties,
  rgbToHex,
  setUniversalItemStyle,
} from '../../modules/admin/universalLayoutStore.ts';
import { loadCustomBlueprints } from '../../modules/admin/customBlueprintStore.ts';

describe('Pult Redaktə Et Visual Style Inspector & Birebir Düzəlt Exact Cloner', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('1. Normalizes, resolves, copies & resets UniversalItemStyle cleanly', () => {
    expect(rgbToHex('rgb(11, 79, 63)')).toBe('#0B4F3F');
    expect(rgbToHex('rgba(0, 0, 0, 0)')).toBeUndefined();

    const base = getDefaultUniversalUiLayout();
    const updated = setUniversalItemStyle(base, 'zone:demo', 'btn-1', {
      bgColor: '#0B4F3F',
      gradientEnabled: true,
      bgColor2: '#D4A017',
      gradientAngleDeg: 135,
      textColor: '#FFFFFF',
      borderWidthPx: 2,
      borderColor: '#D4AF37',
      borderStyle: 'dashed',
      shapePreset: 'pill',
      borderRadiusPx: 999,
      fontSizePx: 14,
      fontWeight: 800,
      opacityPct: 85,
      paddingPx: 12,
      shadowPreset: 'gold_glow',
    });

    const normalized = normalizeUniversalUiLayout(updated);
    const savedStyle = normalized.zones['zone:demo']?.styles?.['btn-1'];
    expect(savedStyle?.bgColor).toBe('#0B4F3F');
    expect(savedStyle?.borderStyle).toBe('dashed');
    expect(savedStyle?.shapePreset).toBe('pill');
    expect(savedStyle?.shadowPreset).toBe('gold_glow');

    const css = resolveStyleToCssProperties(savedStyle);
    expect(css.background).toContain('linear-gradient(135deg, #0B4F3F, #D4A017)');
    expect(css.borderWidth).toBe('2px');
    expect(css.borderStyle).toBe('dashed');
    expect(css.borderRadius).toBe('999px');
    expect(css.opacity).toBe('0.85');
    expect(css.boxShadow).toContain('212, 175, 55');

    const cleared = resetUniversalItemStyle(normalized, 'zone:demo', 'btn-1');
    expect(cleared.zones['zone:demo']?.styles?.['btn-1']).toBeUndefined();
  });

  it('2. Shows Redaktə Et & Birebir Düzəlt in Pult, live-styles button, copies style & creates exact clone', () => {
    const toast = vi.fn();
    render(
      <div>
        <div data-wl-zone="test:toolbar">
          <button
            type="button"
            data-testid="sample-btn-a"
            style={{
              backgroundColor: 'rgb(11, 79, 63)',
              color: 'rgb(255, 255, 255)',
              borderWidth: '2px',
              borderStyle: 'solid',
              borderColor: 'rgb(212, 175, 55)',
              borderRadius: '18px',
            }}
          >
            Göndər
          </button>
          <button type="button" data-testid="sample-btn-b">
            İkinci Düymə
          </button>
        </div>
        <GlobalDesignStudioOverlay
          isManagementAccount
          accountUid="sa_uid"
          inAdminPanel
          activeContextLabel="Test Ekran"
          activeContextKey="admin:overview"
          onShowToast={toast}
        />
      </div>
    );

    // Capture helper sanity check
    const btnA = screen.getByTestId('sample-btn-a');
    const captured = captureComputedStyleFromElement(btnA);
    expect(captured.style.bgColor).toBe('#0B4F3F');
    expect(captured.style.borderColor).toBe('#D4AF37');
    expect(captured.label).toBe('Göndər');

    // Open Pult & select first button
    fireEvent.click(screen.getByTestId('global-floating-design-btn'));
    fireEvent.click(btnA);

    expect(screen.getByTestId('pult-edit-selected-btn')).toBeInTheDocument();
    expect(screen.getByTestId('pult-clone-exact-btn')).toBeInTheDocument();

    // Open Redaktə Et panel & apply styles
    fireEvent.click(screen.getByTestId('pult-edit-selected-btn'));
    expect(screen.getByTestId('pult-style-editor-panel')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('style-shape-pill'));
    fireEvent.change(screen.getByTestId('style-bg-color-input'), { target: { value: '#dc2626' } });
    fireEvent.change(screen.getByTestId('style-border-width-input'), { target: { value: '3' } });
    fireEvent.click(screen.getByTestId('style-shadow-gold_glow'));

    expect(btnA.style.backgroundColor).toBe('rgb(220, 38, 38)');
    expect(btnA.style.borderWidth).toBe('3px');
    expect(btnA.style.borderRadius).toBe('999px');

    // Copy style -> select second button -> paste style
    fireEvent.click(screen.getByTestId('style-editor-copy-btn'));
    const btnB = screen.getByTestId('sample-btn-b');
    fireEvent.click(btnB);
    fireEvent.click(screen.getByTestId('style-editor-paste-btn'));
    expect(btnB.style.backgroundColor).toBe('rgb(220, 38, 38)');
    expect(btnB.style.borderRadius).toBe('999px');

    // Reset second button back to default
    fireEvent.click(screen.getByTestId('style-editor-reset-btn'));
    expect(btnB.style.backgroundColor).toBe('');

    // Exact clone creates ready-made blueprint button with identical captured style
    fireEvent.click(btnA);
    fireEvent.click(screen.getByTestId('pult-clone-exact-btn'));
    const clones = loadCustomBlueprints();
    expect(clones).toHaveLength(1);
    expect(clones[0].code).toBe('WL-BTN-01');
    expect(clones[0].label).toBe('Göndər');
    expect(clones[0].customStyle?.bgColor).toBe('#DC2626');
    expect(clones[0].customStyle?.borderWidthPx).toBe(3);
  });
});
