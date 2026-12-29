import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  addUserSuggestion,
  getBoardExecutiveLetters,
  getExecutiveLettersForUser,
  loadStaffAccounts,
  sendExecutiveLetter,
} from '../../services/worklifeStore.ts';
import {
  createBlueprintElement,
  duplicateBlueprintElement,
  formatBlueprintPlanMarkdown,
  getBlueprintsForContext,
  loadCustomBlueprints,
  normalizeBlueprintContextKey,
  updateBlueprintElement,
} from '../../modules/admin/customBlueprintStore.ts';
import { StaffRolePortalView } from '../../modules/admin/StaffRolePortalView.tsx';
import { OperatorDispatchPortalView } from '../../modules/admin/OperatorDispatchPortalView.tsx';
import { GlobalDesignStudioOverlay } from '../../modules/admin/GlobalDesignStudioOverlay.tsx';

describe('Director board-only letters, Operator customer query chat jump & Pult Blueprint Constructor', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('1. Director directive / board letters are strictly isolated to Management Board', () => {
    const staff = loadStaffAccounts().find((s) => s.roleId === 'director');
    expect(staff).toBeTruthy();

    render(
      <StaffRolePortalView
        staffAccount={staff!}
        onSignOut={vi.fn()}
        onClose={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    // Ensure director directive select only lists Management Board targets (never regular users)
    const badge = screen.getByTestId('director-directive-board-only-badge');
    expect(badge.textContent).toContain('Yalnız İdarə Heyəti');
    const select = screen.getByTestId('director-directive-target-select') as HTMLSelectElement;
    const optionValues = Array.from(select.options).map((o) => o.value);
    const optionLabels = Array.from(select.options).map((o) => o.textContent || '');
    expect(optionValues).toContain('all_board');
    expect(optionValues).toContain('super_admin');
    expect(optionValues).toContain('admin');
    expect(optionValues).toContain('operator_dispatch_tech');
    expect(optionValues).not.toContain('all');
    expect(optionValues).not.toContain('role');
    expect(optionLabels.join(' ')).not.toContain('Yalnız Ustalara');

    // Submit a board-only directive
    fireEvent.change(screen.getByTestId('director-directive-title-input'), {
      target: { value: 'Təcili İdarə Qərarı' },
    });
    fireEvent.change(select, { target: { value: 'operator_dispatch_tech' } });
    fireEvent.change(screen.getByTestId('director-directive-body-input'), {
      target: { value: 'Yalnız daxili heyət üçündür.' },
    });
    fireEvent.click(screen.getByTestId('director-directive-send-btn'));

    // Visible to Management Board and target role
    expect(getBoardExecutiveLetters('operator_dispatch_tech')).toHaveLength(1);
    expect(getBoardExecutiveLetters('director')).toHaveLength(1);
    expect(
      getExecutiveLettersForUser({
        isManagementBoard: true,
        boardRole: 'operator_dispatch_tech',
      })
    ).toHaveLength(1);
    // Strictly hidden from other non-targeted staff roles & ALL regular users
    expect(getBoardExecutiveLetters('hr_manager')).toHaveLength(0);
    expect(getExecutiveLettersForUser({ userUid: 'worker_1', portal: 'worker' })).toHaveLength(0);
    expect(getExecutiveLettersForUser({ userUid: 'emp_1', portal: 'employer' })).toHaveLength(0);
    expect(getExecutiveLettersForUser({ userUid: 'mkt_1', portal: 'market' })).toHaveLength(0);

    // Direct helper check for generic board-wide letter
    sendExecutiveLetter({
      title: 'Ümumi Heyət Bildirişi',
      body: 'Bütün heyət üçün.',
      kind: 'letter',
      targetScope: 'board',
      boardOnly: true,
      targetBoardRole: 'all_board',
      senderName: 'WorkLife Direktor',
      senderRole: 'admin',
      actorUid: 'director_uid',
    });
    expect(getBoardExecutiveLetters('hr_manager')).toHaveLength(1);
    expect(getExecutiveLettersForUser({ userUid: 'worker_1', portal: 'worker' })).toHaveLength(0);
  });

  it('2. Operator Müştəri Sorğuları card & suggestion click jumps to Baş Panel chat', () => {
    addUserSuggestion('operator', 'Təmir qiyməti haqqında sorğu vermək istəyirəm.');

    const staff = loadStaffAccounts().find((s) => s.roleId === 'operator_dispatch_tech');
    expect(staff).toBeTruthy();
    const toast = vi.fn();

    render(
      <OperatorDispatchPortalView
        staffAccount={staff!}
        onSignOut={vi.fn()}
        onClose={vi.fn()}
        onShowToast={toast}
      />
    );

    // Go to Müştəri Sorğuları tab
    fireEvent.click(screen.getByTestId('operator-nav-customer_queries'));
    const suggestionCard = screen
      .getByText('Təmir qiyməti haqqında sorğu vermək istəyirəm.')
      .closest('[role="button"]');
    expect(suggestionCard).toBeTruthy();

    // Clicking suggestion opens Baş Panel and creates/focuses chat thread
    fireEvent.click(suggestionCard!);
    expect(toast).toHaveBeenCalledWith('Baş Paneldə müştəri yazışması açıldı');
    expect(screen.getByTestId('staff-support-reply-input')).toBeInTheDocument();
  });

  it('3. Pult Blueprint Constructor creates screen-scoped buttons/sections, edits spec, duplicates, locks & undoes', () => {
    // Store-level normalization & screen isolation
    expect(normalizeBlueprintContextKey('admin:staff_director_management')).toBe(
      'staff:director_management'
    );
    const { nextItems: withBtn, created: btn1 } = createBlueprintElement([], {
      kind: 'button',
      buttonVariant: 'pill',
      contextKey: 'admin:overview',
      contextLabel: 'Admin İcmal',
      label: 'Təcili Filtr',
      functionalSpec: 'Ödənilməmiş qaimələri süz',
      createdByUid: 'super_admin',
    });
    const { nextItems: withBoth, created: sec1 } = createBlueprintElement(withBtn, {
      kind: 'section',
      contextKey: 'admin:finance',
      contextLabel: 'Maliyyə',
      label: 'Hesabat Bloku',
      bodyText: 'Aylıq xülasə',
      createdByUid: 'super_admin',
    });
    expect(btn1.code).toBe('WL-BTN-01');
    expect(sec1.code).toBe('WL-SEC-01');
    expect(btn1.status).toBe('spec_ready');
    expect(sec1.status).toBe('waiting_spec');
    expect(getBlueprintsForContext(withBoth, 'admin:overview')).toHaveLength(1);
    expect(getBlueprintsForContext(withBoth, 'admin:finance')).toHaveLength(1);
    expect(getBlueprintsForContext(withBoth, 'admin:users')).toHaveLength(0);

    const dup = duplicateBlueprintElement(withBoth, btn1.id, 'super_admin');
    expect(dup.created?.code).toBe('WL-BTN-02');
    const lockedList = updateBlueprintElement(dup.nextItems, btn1.id, { locked: true });
    expect(lockedList.find((x) => x.id === btn1.id)?.locked).toBe(true);
    const md = formatBlueprintPlanMarkdown(lockedList, 'admin:overview', 'Admin İcmal');
    expect(md).toContain('WL-BTN-01');
    expect(md).toContain('Ödənilməmiş qaimələri süz');

    // UI flow inside Pult (GlobalDesignStudioOverlay)
    const toast = vi.fn();
    render(
      <GlobalDesignStudioOverlay
        isManagementAccount
        accountUid="sa_uid"
        inAdminPanel
        activeContextLabel="Admin İcmal"
        activeContextKey="admin:overview"
        onShowToast={toast}
      />
    );

    fireEvent.click(screen.getByTestId('global-floating-design-btn'));
    fireEvent.click(screen.getByTestId('pult-create-button-btn'));
    expect(screen.getByTestId('pult-button-variant-picker')).toBeInTheDocument();

    // Pick "Əsas Düymə" variant -> creates WL-BTN-01 and opens spec editor modal
    fireEvent.click(screen.getByTestId('pult-variant-primary'));
    expect(screen.getByTestId('blueprint-spec-editor-modal')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('blueprint-editor-label-input'), {
      target: { value: 'Yeni Export' },
    });
    fireEvent.change(screen.getByTestId('blueprint-editor-spec-input'), {
      target: { value: 'CSV kimi yüklə' },
    });
    fireEvent.click(screen.getByTestId('blueprint-editor-save-btn'));

    const saved = loadCustomBlueprints();
    expect(saved).toHaveLength(1);
    expect(saved[0].label).toBe('Yeni Export');
    expect(saved[0].functionalSpec).toBe('CSV kimi yüklə');
    expect(saved[0].status).toBe('spec_ready');

    // Undo restores previous state cleanly
    fireEvent.click(screen.getByTestId('pult-blueprint-undo-btn'));
    expect(loadCustomBlueprints()[0].status).toBe('waiting_spec');

    // Create a section on this screen
    fireEvent.click(screen.getByTestId('pult-create-section-btn'));
    expect(screen.getByTestId('blueprint-spec-editor-modal')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('blueprint-editor-body-input'), {
      target: { value: 'Bu bölməyə KPI əlavə ediləcək.' },
    });
    fireEvent.click(screen.getByTestId('blueprint-editor-save-btn'));
    expect(loadCustomBlueprints()).toHaveLength(2);
    expect(loadCustomBlueprints()[1].kind).toBe('section');
    expect(loadCustomBlueprints()[1].bodyText).toBe('Bu bölməyə KPI əlavə ediləcək.');
  });
});
