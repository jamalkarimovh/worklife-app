import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StaffRolePortalView } from '../../modules/admin/StaffRolePortalView.tsx';
import {
  addOperatorTicketAttachment,
  buildOperatorDailyReportCsv,
  createJobListing,
  createOperatorTicket,
  detectBusyMarkets,
  detectSlaDelays,
  detectSuspiciousActivity,
  detectVehicleMismatches,
  emergencySwapJobWorker,
  loadAllMarketStores,
  loadCourierCallouts,
  loadJobs,
  loadMarketOrders,
  loadOperatorCallbacks,
  loadOperatorCalls,
  loadOperatorDailyTasks,
  loadOperatorEscalations,
  loadOperatorSosAlerts,
  loadOperatorTeamChat,
  loadOperatorTickets,
  loadRegionalBroadcasts,
  loadShiftHandovers,
  loadStaffAccounts,
  loadSupportMessages,
  requestPinQrOperatorAssist,
  translateOperatorText,
  upgradeCourierCalloutVehicle,
  type CourierCallout,
  type MaterialOrder,
} from '../../services/worklifeStore.ts';
import { COURIER_CALLOUTS_KEY } from '../../services/store/eventBus.ts';
import { storageSet } from '../../core/storage.ts';

describe('Operator & Dispetçer Panel — ALL 9 Pro Operations Feature Groups', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('supports groups 1–9 end-to-end across map, chat, SIP, command hub, and locked future cards', () => {
    const onToast = vi.fn();
    const opAcct = loadStaffAccounts().find((s) => s.login === '*operator*')!;
    expect(opAcct).toBeTruthy();

    // Seed workers + users directory
    localStorage.setItem(
      'worklife_user_directory_v1',
      JSON.stringify([
        {
          uid: 'wrk_a',
          userIdCode: '11223344',
          displayName: 'Birinci Usta',
          activePortal: 'worker',
          ownedPortals: ['worker'],
          cityAddress: 'Bakı',
          phone: '+994 XX XXX XX XX',
          createdAtIso: '2026-12-01T00:00:00.000Z',
          updatedAtIso: '2026-12-01T00:00:00.000Z',
        },
        {
          uid: 'wrk_b',
          userIdCode: '55667788',
          displayName: 'Yedək Usta',
          activePortal: 'worker',
          ownedPortals: ['worker'],
          cityAddress: 'Bakı',
          phone: '+994 XX XXX XX XX',
          createdAtIso: '2026-12-01T00:00:00.000Z',
          updatedAtIso: '2026-12-01T00:00:00.000Z',
        },
      ])
    );

    // Seed urgent job (old timestamp so SLA radar flags it)
    createJobListing({
      professionId: 'plumber',
      title: 'Təcili boru təmiri',
      exactAddressNote: 'Yasamal r.',
      exactCoords: { lat: 40.391, lng: 49.811 },
      price: 60,
      paymentMethod: 'cash',
      urgent: true,
      employerId: 'emp_1',
      employerName: 'Sifarişçi Bir',
    });
    const job0 = loadJobs()[0];

    // Seed two tickets to test multi-chat tabs, tags, transfer, merge, internal notes, photo attachment
    const tkt1 = createOperatorTicket({
      requesterName: 'Sifarişçi Bir',
      requesterRole: 'employer',
      subject: 'Salam, usta gecikir',
      category: 'repair',
      channel: 'chat',
      linkedOrderLabel: `#${job0.jobNumber}`,
      urgent: true,
      actorUid: 'test',
    })!;
    const tkt2 = createOperatorTicket({
      requesterName: 'Sifarişçi Bir',
      requesterRole: 'employer',
      subject: 'Təkrar şikayət',
      category: 'repair',
      channel: 'chat',
      actorUid: 'test',
    })!;

    // Seed a heavy-material order + moto callout for vehicle mismatch analyzer
    const sampleStore = loadAllMarketStores()[0];
    const heavyOrder: MaterialOrder = {
      id: 'ord_heavy_1',
      jobId: job0.id,
      jobNumber: job0.jobNumber,
      storeId: sampleStore.id,
      storeName: sampleStore.name,
      workerName: 'Birinci Usta',
      employerName: 'Sifarişçi Bir',
      itemsSummary: 'Sement 50 kq kisə (8 ədəd)',
      itemsList: ['Sement 50 kq kisə × 8'],
      totalAmount: 80,
      deliveryMethod: 'delivery',
      status: 'requested',
      messages: [],
      createdAtIso: new Date().toISOString(),
    };
    const motoCallout: CourierCallout = {
      id: 'call_moto_1',
      storeId: sampleStore.id,
      storeName: sampleStore.name,
      storeAddress: sampleStore.address,
      linkedWorkerName: 'Birinci Usta',
      courierName: 'Moto Kuryer',
      courierPlate: '99-AA-001',
      vehicleType: 'moto',
      deliveryAddress: 'Yasamal',
      courierCoords: { lat: 40.402, lng: 49.87 },
      storeCoords: sampleStore.coords,
      status: 'en_route',
      createdAtIso: new Date(Date.now() - 20 * 60_000).toISOString(),
    };
    storageSet(COURIER_CALLOUTS_KEY, [motoCallout]);

    render(<StaffRolePortalView staffAccount={opAcct} onShowToast={onToast} />);

    // --- GROUP 2 & 9: Multi-Chat tabs, 360° Card, Tags, Translator, Transfer, Merge ---
    fireEvent.click(screen.getByTestId(`operator-ticket-card-${tkt1.id}`));
    expect(screen.getByTestId('operator-multichat-tabs')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('operator-chat-360-toggle'));
    expect(screen.getByTestId('operator-chat-360-card')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('operator-chat-tools-toggle'));
    expect(screen.getByTestId('operator-chat-tag-bar')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('operator-tag-btn-#gecikmə'));
    expect(loadOperatorTickets().find((t) => t.id === tkt1.id)?.tags).toContain('#gecikmə');

    // 4-Language translator
    fireEvent.click(screen.getByTestId('operator-chat-translate-btn'));
    expect(screen.getByTestId('operator-chat-translated-preview')).toHaveTextContent('[EN]');

    // Transfer ticket
    fireEvent.change(screen.getByTestId('operator-chat-transfer-select'), {
      target: { value: 'op_shift_lead' },
    });

    // Merge duplicate ticket (tkt2 into tkt1)
    fireEvent.click(screen.getByTestId('operator-chat-merge-btn'));
    expect(loadOperatorTickets().some((t) => t.id === tkt2.id)).toBe(false);

    // --- GROUP 7: Yellow Internal Whisper Note (never leaked to public supportStore!) ---
    fireEvent.click(screen.getByTestId('operator-internal-note-toggle'));
    fireEvent.change(screen.getByTestId('staff-support-reply-input'), {
      target: { value: 'Müştəri görməsin: yedək usta hazırdır' },
    });
    fireEvent.click(screen.getByTestId('staff-support-reply-btn'));
    expect(loadOperatorTickets().find((t) => t.id === tkt1.id)?.internalNotes).toHaveLength(1);
    expect(
      loadSupportMessages().some((m) => m.text.includes('Müştəri görməsin'))
    ).toBe(false);

    // Photo proof attachment store check
    addOperatorTicketAttachment({
      ticketId: tkt1.id,
      label: 'temir.png',
      dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
      actorUid: 'test',
    });
    expect(loadOperatorTickets().find((t) => t.id === tkt1.id)?.attachments).toHaveLength(1);

    // --- GROUP 3: SIP Call Disposition + Automatic Callback Reminder ---
    fireEvent.click(screen.getByTestId('operator-chat-sip-call-btn'));
    fireEvent.click(screen.getByTestId('operator-chat-sip-call-btn'));
    expect(screen.getByTestId('operator-sip-disposition-bar')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('operator-call-disposition-callback_scheduled'));
    expect(loadOperatorCalls()[0].disposition).toBe('callback_scheduled');
    expect(loadOperatorCallbacks()).toHaveLength(1);

    // --- GROUP 2: Keyboard shortcuts (Ctrl+K & Alt+5) ---
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(document.activeElement).toBe(screen.getByTestId('operator-global-search'));
    fireEvent.keyDown(window, { key: '5', altKey: true });
    expect(screen.getByTestId('operator-command-hub')).toBeInTheDocument();

    // --- GROUP 6: Command Hub Tab 1 (Crisis, Emergency Swap, Market Load, Vehicle Upgrade) ---
    expect(screen.getByTestId('operator-hub-tab-crisis')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('operator-swap-submit-btn'));
    expect(loadJobs()[0].id).toBe(job0.id);
    expect(loadJobs()[0].jobNumber).toBe(job0.jobNumber);
    expect(loadJobs()[0].status).toBe('assigned');

    // Pure analyzer assertions
    expect(
      detectSlaDelays({
        jobs: loadJobs(),
        callouts: loadCourierCallouts(),
        orders: [heavyOrder],
        tickets: loadOperatorTickets(),
      }).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      detectBusyMarkets({ stores: loadAllMarketStores(), orders: [heavyOrder] }).some(
        (m) => m.nearestAltStore
      )
    ).toBe(true);
    const mismatches = detectVehicleMismatches({
      orders: [heavyOrder],
      callouts: [motoCallout],
    });
    expect(mismatches).toHaveLength(1);
    const upgraded = upgradeCourierCalloutVehicle({
      calloutId: motoCallout.id,
      newVehicleType: 'pickup',
      reason: 'Ağır sement yükü',
      actorUid: 'test',
    });
    expect(upgraded.find((c) => c.id === motoCallout.id)?.vehicleType).toBe('pickup');

    // --- GROUP 3 & 4: Command Hub Tab 2 (Shift Handover, CSV, 40-Region Broadcast, QR/PIN) ---
    fireEvent.click(screen.getByTestId('operator-hub-tab-shift'));
    fireEvent.click(screen.getByTestId('operator-export-csv-btn'));
    const csv = buildOperatorDailyReportCsv({
      operatorName: opAcct.fullName,
      shiftLabel: '09:00 - 18:00',
      calls: loadOperatorCalls(),
      tickets: loadOperatorTickets(),
      escalations: loadOperatorEscalations(),
      tasks: loadOperatorDailyTasks(),
      handovers: loadShiftHandovers(),
    });
    expect(csv).toContain('Ümumi biletlər');

    fireEvent.change(screen.getByTestId('operator-handover-notes-input'), {
      target: { value: 'Təcili boru işi nəzarətdə saxlanılsın' },
    });
    fireEvent.click(screen.getByTestId('operator-handover-submit-btn'));
    expect(loadShiftHandovers()).toHaveLength(1);

    fireEvent.change(screen.getByTestId('operator-broadcast-region-select'), {
      target: { value: 'shusha' },
    });
    fireEvent.change(screen.getByTestId('operator-broadcast-message-input'), {
      target: { value: 'Şuşada hava xəbərdarlığı' },
    });
    fireEvent.click(screen.getByTestId('operator-broadcast-send-btn'));
    expect(loadRegionalBroadcasts()[0].regionNameAz).toBe('Şuşa');

    fireEvent.click(screen.getByTestId('operator-pin-assist-btn'));
    const pq = requestPinQrOperatorAssist({
      targetType: 'job_pin',
      targetId: job0.id,
      targetLabel: `#${job0.jobNumber}`,
      reason: 'PIN təsdiq dəstəyi',
      operatorName: opAcct.fullName,
      actorUid: 'test',
    });
    expect(pq.ok).toBe(true);

    // --- GROUP 7: Command Hub Tab 3 (Internal Team Chat & 6-Scenario SOP Playbook) ---
    fireEvent.click(screen.getByTestId('operator-hub-tab-team'));
    fireEvent.change(screen.getByTestId('operator-team-chat-input'), {
      target: { value: 'Salam komanda, Yasamal xətti yüklüdür' },
    });
    fireEvent.click(screen.getByTestId('operator-team-chat-send-btn'));
    expect(loadOperatorTeamChat()).toHaveLength(1);
    expect(screen.getByText('Usta gecikir')).toBeInTheDocument();

    // --- GROUP 5 & 8: Command Hub Tab 4 (SOS, Spam Radar, Review Disputes, Future Locked Cards) ---
    fireEvent.click(screen.getByTestId('operator-hub-tab-safety'));
    fireEvent.change(screen.getByTestId('operator-sos-name-input'), {
      target: { value: 'Sahə Ustası' },
    });
    fireEvent.change(screen.getByTestId('operator-sos-reason-input'), {
      target: { value: 'Təcili hadisə baş verdi' },
    });
    fireEvent.click(screen.getByTestId('operator-sos-trigger-btn'));
    const sosList = loadOperatorSosAlerts();
    expect(sosList).toHaveLength(1);
    expect(screen.getByTestId('operator-header-sos-pill')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId(`operator-sos-resolve-${sosList[0].id}`));
    expect(loadOperatorSosAlerts()[0].status).toBe('resolved');

    // Locked future cards visibly labeled "Gələcəkdə aktiv ediləcək"
    const lockedBox = screen.getByTestId('operator-future-locked-section');
    expect(lockedBox).toHaveTextContent('Real VoIP / SIP Telefoniya');
    expect(lockedBox).toHaveTextContent('Süni İntellekt (AI) Cavab Köməkçisi');
    expect(lockedBox).toHaveTextContent('Gələcəkdə aktiv ediləcək');

    // Suspicious activity pure analyzer check
    const flags = detectSuspiciousActivity({
      jobs: loadJobs(),
      users: [{ uid: 'emp_1', displayName: 'Sifarişçi Bir' }],
      tickets: [
        tkt1,
        { ...tkt1, id: 't_x1' },
        { ...tkt1, id: 't_x2' },
      ],
    });
    expect(flags.length).toBeGreaterThanOrEqual(1);

    // Translator helper pure check
    expect(translateOperatorText('Salam, usta gecikir', 'en')).toContain('Hello');
    expect(translateOperatorText('Salam, usta gecikir', 'ru')).toContain('Здравствуйте');
    expect(translateOperatorText('Salam, usta gecikir', 'tr')).toContain('Merhaba');

    // --- GROUP 1 & 9: Upgraded Live Map (40 regions, Chain Route, Heatmap, SOS filter) ---
    fireEvent.click(screen.getByTestId('operator-nav-live_map'));
    expect(screen.getByTestId('operator-leaflet-canvas')).toBeInTheDocument();
    expect(screen.getByTestId('operator-map-region-select')).toBeInTheDocument();
    expect(screen.getByTestId('operator-map-chain-route-toggle')).toBeInTheDocument();
    expect(screen.getByTestId('operator-map-heatmap-toggle')).toBeInTheDocument();
    expect(screen.getByTestId('operator-map-filter-sos')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('operator-map-chain-route-toggle'));
    fireEvent.click(screen.getByTestId('operator-map-heatmap-toggle'));
    fireEvent.change(screen.getByTestId('operator-map-region-select'), {
      target: { value: 'khankandi' },
    });

    // Ensure emergency swap helper preserves order id
    const swapped = emergencySwapJobWorker({
      jobId: job0.id,
      newWorkerId: 'wrk_b',
      newWorkerName: 'Yedək Usta',
      reason: 'Sürət test',
      actorUid: 'test',
    });
    expect(swapped).toBe(true);
    expect(loadJobs()[0].selectedWorkerId).toBe('wrk_b');
    expect(loadMarketOrders()).toBeDefined();
  });
});
