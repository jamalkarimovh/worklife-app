import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import {
  getDefaultModuleOrderForRole,
  getDefaultPermissionsForRole,
  loadDisputeResolutions,
  loadKycRecords,
  loadMarketingCampaigns,
  loadStaffAccounts,
  saveJobs,
  STAFF_ACCOUNTS_KEY,
  STAFF_ROLE_TEMPLATES,
  type JobListing,
  type StaffMemberAccount,
  type StaffRoleId,
  type WorkerReviewItem,
} from '../../services/worklifeStore.ts';
import { AdminInspectorModal } from '../../modules/admin/AdminInspectorModal.tsx';
import { AdminRoleAuthorizationPanel } from '../../modules/admin/AdminRoleAuthorizationPanel.tsx';
import { StaffRolePortalView } from '../../modules/admin/StaffRolePortalView.tsx';
import {
  SuperAdminCreateAdminView,
  SuperAdminOperatorsView,
} from '../../modules/admin/SuperAdminSuiteViews.tsx';
import { loadAdminConfig } from '../../services/store/adminStore.ts';
import { WorkerReviewsSection } from '../../modules/menu/WorkerReviewsSection.tsx';

const LEGACY_DEMO_NAMES = [
  'Rəşad Əməliyyat (Operator)',
  'Aygün Tərəfdaşlıq (KYC)',
  'Nərmin Marketinq',
  'Günel HR Menecer',
  'Kamran Direktor',
  'Elçin Maliyyə',
  'Tural Moderator',
  'Fəridə Hüquq',
];

const ALL_EIGHT_ROLES: StaffRoleId[] = [
  'operator_dispatch_tech',
  'partner_kyc',
  'marketing_analytics',
  'hr_manager',
  'director',
  'finance_accounting',
  'moderation_safety',
  'dispute_legal',
  'security_cyber',
];

describe('Admin RBAC, 9 Role Panels, Reviews Split & Universal Close X Buttons', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('removes legacy demo human names from default staff templates and migrates stored entries', () => {
    const defaults = loadStaffAccounts();
    expect(defaults).toHaveLength(9);
    for (const acct of defaults) {
      expect(LEGACY_DEMO_NAMES).not.toContain(acct.fullName);
    }

    // Simulate legacy localStorage payload containing old demo human names
    localStorage.setItem(
      STAFF_ACCOUNTS_KEY,
      JSON.stringify([
        {
          id: 'stf_default_operator_dispatch_tech',
          fullName: 'Rəşad Əməliyyat (Operator)',
          roleId: 'operator_dispatch_tech',
          login: '*operator1*',
          password: STAFF_ROLE_TEMPLATES.operator_dispatch_tech.defaultPasswordHash,
          status: 'active',
        },
        {
          id: 'stf_custom_real_1',
          fullName: 'Orxan Vəliyev',
          roleId: 'operator_dispatch_tech',
          login: '*operator2*',
          password: STAFF_ROLE_TEMPLATES.operator_dispatch_tech.defaultPasswordHash,
          status: 'active',
        },
      ])
    );

    const migrated = loadStaffAccounts();
    expect(migrated[0].fullName).toBe('Operator & Dispetçer');
    expect(migrated[0].login).toBe('*operator*');
    // Custom real staff name is preserved
    expect(migrated[1].fullName).toBe('Orxan Vəliyev');
  });

  it('renders vertical left 8-role sidebar, circular ? help modal with X button, and close X button', () => {
    const onClose = vi.fn();
    const onToast = vi.fn();
    render(
      <AdminRoleAuthorizationPanel
        actorUid="super_admin_1"
        onClose={onClose}
        onShowToast={onToast}
      />
    );

    const sidebar = screen.getByTestId('authz-role-sidebar');
    expect(sidebar).toBeInTheDocument();
    for (const rid of ALL_EIGHT_ROLES) {
      expect(screen.getByTestId(`authz-role-btn-${rid}`)).toBeInTheDocument();
      expect(screen.getByTestId(`authz-role-help-${rid}`)).toBeInTheDocument();
    }

    // No demo human names shown anywhere inside the RBAC panel
    for (const legacyName of LEGACY_DEMO_NAMES) {
      expect(screen.getByTestId('admin-role-authz-panel')).not.toHaveTextContent(legacyName);
    }

    // Clicking circular ? help button opens detailed Azerbaijani modal with X close button
    fireEvent.click(screen.getByTestId('authz-perm-help-verifyKycDocuments'));
    const helpModal = screen.getByTestId('authz-perm-help-verifyKycDocuments-modal');
    expect(helpModal).toHaveTextContent(/Nə iş görür/i);
    expect(helpModal).toHaveTextContent(/İstifadə nümunəsi/i);
    expect(helpModal).toHaveTextContent(/Aktiv edildikdə/i);
    expect(helpModal).toHaveTextContent(/Bağlandıqda/i);

    fireEvent.click(screen.getByTestId('authz-perm-help-verifyKycDocuments-close-btn'));
    expect(screen.queryByTestId('authz-perm-help-verifyKycDocuments-modal')).not.toBeInTheDocument();

    // Selecting a role from vertical sidebar switches right panel context
    fireEvent.click(screen.getByTestId('authz-role-btn-director'));
    expect(screen.getByTestId('authz-role-select')).toHaveValue('director');

    // Panel top-right X button invokes onClose
    fireEvent.click(screen.getByTestId('authz-panel-close-btn'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders tailored portals with top-right X close button for all 8 staff roles and executes real actions', () => {
    const onToast = vi.fn();
    for (const roleId of ALL_EIGHT_ROLES) {
      const onClose = vi.fn();
      const acct: StaffMemberAccount = {
        id: `stf_test_${roleId}`,
        fullName: STAFF_ROLE_TEMPLATES[roleId].defaultFullName,
        roleId,
        login: STAFF_ROLE_TEMPLATES[roleId].defaultLogin,
        password: STAFF_ROLE_TEMPLATES[roleId].defaultPasswordHash,
        status: 'active',
        permissions: getDefaultPermissionsForRole(roleId),
        moduleOrder: getDefaultModuleOrderForRole(roleId),
        hiddenModules: [],
        shiftLabel: STAFF_ROLE_TEMPLATES[roleId].defaultShift,
        handledCount: 0,
        createdAtIso: new Date().toISOString(),
      };

      const { unmount } = render(
        <StaffRolePortalView
          staffAccount={acct}
          onClose={onClose}
          onShowToast={onToast}
        />
      );

      if (roleId === 'security_cyber') {
        expect(screen.getByTestId('security-defense-portal')).toHaveAttribute(
          'data-staff-role',
          roleId
        );
        expect(screen.getByTestId('security-tab-overview')).toBeInTheDocument();
        fireEvent.click(screen.getByTestId('security-portal-close-btn'));
        expect(onClose).toHaveBeenCalledTimes(1);
      } else {
        expect(screen.getByTestId('staff-role-portal')).toHaveAttribute('data-staff-role', roleId);
        const firstMod = STAFF_ROLE_TEMPLATES[roleId].defaultModules[0];
        expect(screen.getByTestId(`staff-module-${firstMod}`)).toBeInTheDocument();

        // Close X button works on every role portal
        fireEvent.click(screen.getByTestId('staff-portal-close-x-btn'));
        expect(onClose).toHaveBeenCalledTimes(1);
      }
      unmount();
    }

    // Verify interactive actions persist (marketing campaign & arbitration ruling & KYC)
    const mktAcct: StaffMemberAccount = {
      id: 'stf_mkt_test',
      fullName: 'Marketinq & Analitika Meneceri',
      roleId: 'marketing_analytics',
      login: '*mkt_test*',
      password: STAFF_ROLE_TEMPLATES.marketing_analytics.defaultPasswordHash,
      status: 'active',
      permissions: getDefaultPermissionsForRole('marketing_analytics'),
      moduleOrder: getDefaultModuleOrderForRole('marketing_analytics'),
      hiddenModules: [],
      handledCount: 0,
      createdAtIso: new Date().toISOString(),
    };
    const { unmount: unmountMkt } = render(
      <StaffRolePortalView staffAccount={mktAcct} onShowToast={onToast} />
    );
    fireEvent.click(screen.getByTestId('staff-tab-campaigns'));
    fireEvent.change(screen.getByTestId('staff-campaign-title-input'), {
      target: { value: 'Yaz Kampaniyası' },
    });
    fireEvent.change(screen.getByPlaceholderText('Bildiriş mətni...'), {
      target: { value: 'Yeni sifariş imkanları aktivdir.' },
    });
    fireEvent.click(screen.getByTestId('staff-campaign-send-btn'));
    expect(loadMarketingCampaigns().some((c) => c.title === 'Yaz Kampaniyası')).toBe(true);
    unmountMkt();

    const legalAcct: StaffMemberAccount = {
      id: 'stf_legal_test',
      fullName: 'Mübahisə & Hüquq (Arbitraj)',
      roleId: 'dispute_legal',
      login: '*legal_test*',
      password: STAFF_ROLE_TEMPLATES.dispute_legal.defaultPasswordHash,
      status: 'active',
      permissions: getDefaultPermissionsForRole('dispute_legal'),
      moduleOrder: getDefaultModuleOrderForRole('dispute_legal'),
      hiddenModules: [],
      handledCount: 0,
      createdAtIso: new Date().toISOString(),
    };
    const { unmount: unmountLegal } = render(
      <StaffRolePortalView staffAccount={legalAcct} onShowToast={onToast} />
    );
    fireEvent.change(
      screen.getByPlaceholderText('Arbitraj qərarının rəsmi əsaslandırmasını yazın...'),
      { target: { value: 'Tərəflər razılığa gəldi.' } }
    );
    fireEvent.click(screen.getByTestId('staff-dispute-submit-btn'));
    expect(loadDisputeResolutions().some((d) => d.summary === 'Tərəflər razılığa gəldi.')).toBe(true);
    expect(Object.keys(loadKycRecords())).toHaveLength(0);
    unmountLegal();
  });

  it('splits Aldığı rəylər and Verdiyi rəylər inside AdminInspectorModal', () => {
    const sampleReviews: WorkerReviewItem[] = [
      {
        id: 'rev_received_1',
        jobId: 'job_1',
        jobNumber: 101,
        jobTitle: 'Kran təmiri',
        professionId: 'plumber',
        workerId: 'uid_target',
        workerName: 'Test İstifadəçi',
        employerId: 'uid_other_1',
        employerName: 'Rəşad İşsahibi',
        stars: 5,
        comment: 'Çox keyfiyyətli iş gördü.',
        ratedAtIso: '2026-12-20T10:00:00.000Z',
      },
      {
        id: 'rev_given_1',
        jobId: 'job_2',
        jobNumber: 102,
        jobTitle: 'Elektrik montajı',
        professionId: 'electrician',
        workerId: 'uid_other_2',
        workerName: 'Sənan Elektrik',
        employerId: 'uid_target',
        employerName: 'Test İstifadəçi',
        stars: 4,
        comment: 'Vaxtında gəldi, təşəkkür edirəm.',
        ratedAtIso: '2026-12-21T10:00:00.000Z',
      },
    ];

    render(
      <AdminInspectorModal
        target={{
          kind: 'user',
          user: {
            uid: 'uid_target',
            userIdCode: '12345678',
            displayName: 'Test İstifadəçi',
            activePortal: 'worker',
            ownedPortals: ['worker', 'employer'],
            phone: '+994 50 000 00 00',
            email: 'test@example.com',
            createdAtIso: '2026-12-01T00:00:00.000Z',
            updatedAtIso: '2026-12-01T00:00:00.000Z',
          },
        }}
        actorUid="super_admin_1"
        actorAccountType="super_admin"
        canManageUsers
        canSendLetters
        jobs={[]}
        orders={[]}
        receipts={[]}
        transactions={[]}
        reviews={sampleReviews}
        missingReceipts={[]}
        onComposeLetterToUser={vi.fn()}
        onRefresh={vi.fn()}
        onClose={vi.fn()}
        onShowToast={vi.fn()}
      />
    );

    const receivedBox = screen.getByTestId('inspector-reviews-received');
    const givenBox = screen.getByTestId('inspector-reviews-given');
    expect(receivedBox).toHaveTextContent('Aldığı rəylər (1)');
    expect(receivedBox).toHaveTextContent('Çox keyfiyyətli iş gördü.');
    expect(receivedBox).not.toHaveTextContent('Vaxtında gəldi, təşəkkür edirəm.');

    expect(givenBox).toHaveTextContent('Verdiyi rəylər (1)');
    expect(givenBox).toHaveTextContent('Vaxtında gəldi, təşəkkür edirəm.');
    expect(givenBox).not.toHaveTextContent('Çox keyfiyyətli iş gördü.');

    fireEvent.click(screen.getByTestId('inspector-reviews-tab-given'));
    expect(screen.queryByTestId('inspector-reviews-received')).not.toBeInTheDocument();
    expect(screen.getByTestId('inspector-reviews-given')).toBeInTheDocument();
  });

  it('filters Aldığım rəylər and Verdiyim rəylər in WorkerReviewsSection', () => {
    const completedJobs: JobListing[] = [
      {
        id: 'j1',
        jobNumber: 1,
        title: 'Santexnika işi',
        professionId: 'plumber',
        price: 100,
        currencySymbol: '₼',
        paymentMethod: 'cash',
        urgent: false,
        status: 'completed',
        employerId: 'uid_emp',
        employerName: 'İşsahibi A',
        employerMaskedProxy: '+994 XX XXX XX XX',
        selectedWorkerId: 'uid_me',
        handoverPin: '1234',
        exactCoords: { lat: 40.4093, lng: 49.8671 },
        approxCoords: { lat: 40.4093, lng: 49.8671 },
        exactAddressNote: 'Bakı',
        reservations: [],
        createdAtIso: '2026-12-20T09:00:00.000Z',
        completedAtIso: '2026-12-20T10:00:00.000Z',
        workerRatingGiven: 5,
        workerRatings: {
          uid_me: {
            stars: 5,
            comment: 'Əla santexnika işi.',
            ratedAtIso: '2026-12-20T10:00:00.000Z',
          },
        },
      },
      {
        id: 'j2',
        jobNumber: 2,
        title: 'Elektrik işi',
        professionId: 'electrician',
        price: 180,
        currencySymbol: '₼',
        paymentMethod: 'cash',
        urgent: false,
        status: 'completed',
        employerId: 'uid_me',
        employerName: 'Mən İşsahibi',
        employerMaskedProxy: '+994 XX XXX XX XX',
        selectedWorkerId: 'uid_wrk',
        handoverPin: '5678',
        exactCoords: { lat: 40.4093, lng: 49.8671 },
        approxCoords: { lat: 40.4093, lng: 49.8671 },
        exactAddressNote: 'Bakı',
        reservations: [],
        createdAtIso: '2026-12-21T09:00:00.000Z',
        completedAtIso: '2026-12-21T10:00:00.000Z',
        workerRatingGiven: 4,
        workerRatings: {
          uid_wrk: {
            stars: 4,
            comment: 'Yaxşı elektrik işi.',
            ratedAtIso: '2026-12-21T10:00:00.000Z',
          },
        },
      },
    ];
    saveJobs(completedJobs);

    render(
      <I18nProvider>
        <WorkerReviewsSection activePortal="worker" currentUid="uid_me" />
      </I18nProvider>
    );

    fireEvent.click(screen.getByTestId('reviews-filter-received'));
    expect(screen.getByTestId('worker-reviews-list')).toHaveTextContent('Əla santexnika işi.');
    expect(screen.getByTestId('worker-reviews-list')).not.toHaveTextContent('Yaxşı elektrik işi.');

    fireEvent.click(screen.getByTestId('reviews-filter-given'));
    expect(screen.getByTestId('worker-reviews-list')).toHaveTextContent('Yaxşı elektrik işi.');
    expect(screen.getByTestId('worker-reviews-list')).not.toHaveTextContent('Əla santexnika işi.');
  });

  it('wires top-right X close buttons in SuperAdminSuiteViews', () => {
    const closeCreate = vi.fn();
    const { unmount } = render(
      <SuperAdminCreateAdminView
        accountUid="super_admin_1"
        config={loadAdminConfig()}
        onConfigUpdated={vi.fn()}
        onCreatedGoManage={vi.fn()}
        onClose={closeCreate}
        onShowToast={vi.fn()}
      />
    );
    fireEvent.click(screen.getByTestId('superadmin-create-admin-close-btn'));
    expect(closeCreate).toHaveBeenCalledTimes(1);
    unmount();

    const closeOps = vi.fn();
    render(
      <SuperAdminOperatorsView
        accountUid="super_admin_1"
        onRefresh={vi.fn()}
        onClose={closeOps}
        onShowToast={vi.fn()}
      />
    );
    fireEvent.click(screen.getByTestId('superadmin-operators-close-btn'));
    expect(closeOps).toHaveBeenCalledTimes(1);
  });
});
