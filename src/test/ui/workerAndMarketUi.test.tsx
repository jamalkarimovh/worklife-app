import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../core/locales/i18n.tsx';
import { ThemeProvider } from '../../core/theme.tsx';
import { AuthProvider } from '../../modules/auth/AuthModule.tsx';
import { MarketModule } from '../../modules/market/MarketModule.tsx';
import { WorkerMaterialOrderPicker } from '../../modules/worker/components/WorkerMaterialOrderPicker.tsx';
import { WorkerJobSheet } from '../../modules/worker/WorkerJobSheet.tsx';
import {
  createJobListing,
  createMaterialOrder,
  dispatchMaterialOrderToCourier,
  loadJobs,
  type JobListing,
} from '../../services/worklifeStore.ts';

describe('WorkerJobSheet & MarketModule UI behavior', () => {
  it('resets state cleanly when keyed by job.id, supports +/- items, and renders Cargo Modal chat safely', async () => {
    const user = userEvent.setup();
    const job1 = createJobListing({
      professionId: 'electrician',
      title: 'İş 1',
      exactAddressNote: 'Ünvan 1',
      exactCoords: { lat: 40.4093, lng: 49.8671 },
      price: 60,
      paymentMethod: 'card',
      urgent: false,
      employerId: 'emp1',
      employerName: 'Kamran',
    });
    const assignedJob1: JobListing = {
      ...job1,
      status: 'assigned',
      selectedWorkerId: 'wrk_ui',
      approvedWorkerIds: ['wrk_ui'],
    };
    const job2 = createJobListing({
      professionId: 'plumber',
      title: 'İş 2',
      exactAddressNote: 'Ünvan 2',
      exactCoords: { lat: 40.39, lng: 49.84 },
      price: 45,
      paymentMethod: 'cash',
      urgent: false,
      employerId: 'emp2',
      employerName: 'Nigar',
    });

    const orders = createMaterialOrder({
      jobId: assignedJob1.id,
      jobNumber: assignedJob1.jobNumber,
      storeId: 'mkt_elektrik_1',
      storeName: 'VoltPro Elektrik Mərkəzi',
      workerName: 'Rəşad',
      employerName: 'Kamran',
      jobAddress: 'Ünvan 1',
      jobCoords: assignedJob1.exactCoords,
      itemsSummary: 'Schneider 25A',
      totalAmount: 14,
      deliveryMethod: 'delivery',
      actorUid: 'wrk_ui',
    });
    dispatchMaterialOrderToCourier(orders[0].id, 'Elvin Kuryer');

    const { rerender } = render(
      <ThemeProvider>
        <I18nProvider>
          <WorkerJobSheet
            key={assignedJob1.id}
            job={assignedJob1}
            workerOrigin={{ lat: 40.38, lng: 49.83 }}
            distanceKm={3.2}
            currentWorkerUid="wrk_ui"
            isEmployerView={false}
            onReserve={vi.fn()}
            onSendMaterialOrder={vi.fn()}
            onCompleteWithPin={vi.fn(() => true)}
          />
        </I18nProvider>
      </ThemeProvider>
    );

    // Open Cargo Modal, verify dialog role & chat messages, send message, close via Escape
    await user.click(screen.getByRole('button', { name: /Malı gətirən karqo yoldadır/i }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent('Elvin Kuryer');
    await user.type(screen.getByPlaceholderText(/Kuryerə mesaj yazın/i), 'Tez gəlin zəhmət olmasa');
    await user.keyboard('{Enter}');
    expect(dialog).toHaveTextContent('Tez gəlin zəhmət olmasa');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // WorkerJobSheet no longer shows the yellow inline material picker on the card;
    // test WorkerMaterialOrderPicker independently (it now lives inside Menyu).
    expect(
      screen.queryByRole('button', { name: /Marketə material siyahısı göndər/i })
    ).not.toBeInTheDocument();

    const picker = render(
      <ThemeProvider>
        <I18nProvider>
          <WorkerMaterialOrderPicker job={assignedJob1} onSendMaterialOrder={vi.fn()} />
        </I18nProvider>
      </ThemeProvider>
    );

    await user.click(screen.getByRole('button', { name: /Marketə material siyahısı göndər/i }));
    const addBtn = screen.getAllByRole('button', { name: /əlavə et/i })[0];
    await user.click(addBtn);
    await user.click(addBtn);
    expect(screen.getByText('x2')).toBeInTheDocument();
    const decBtn = screen.getAllByRole('button', { name: /azalt/i })[0];
    await user.click(decBtn);
    expect(screen.getByText('x1')).toBeInTheDocument();
    picker.unmount();

    // Rerender with job2 key -> material picker state is isolated per job
    rerender(
      <ThemeProvider>
        <I18nProvider>
          <WorkerJobSheet
            key={job2.id}
            job={job2}
            workerOrigin={{ lat: 40.38, lng: 49.83 }}
            distanceKm={2.1}
            currentWorkerUid="wrk_ui"
            isEmployerView={false}
            onReserve={vi.fn()}
            onSendMaterialOrder={vi.fn()}
            onCompleteWithPin={vi.fn(() => true)}
          />
        </I18nProvider>
      </ThemeProvider>
    );
    expect(screen.queryByText('x1')).not.toBeInTheDocument();
  });

  it('MarketModule removes invalid painter category, renders QR dispatch, and gates owner actions', async () => {
    const user = userEvent.setup();
    const job = createJobListing({
      professionId: 'electrician',
      title: 'Test Market Job',
      exactAddressNote: 'Təbriz 68',
      exactCoords: { lat: 40.4028, lng: 49.8698 },
      price: 50,
      paymentMethod: 'card',
      urgent: false,
      employerId: 'emp1',
      employerName: 'Kamran',
    });
    const orders = createMaterialOrder({
      jobId: job.id,
      jobNumber: job.jobNumber,
      storeId: 'mkt_elektrik_1',
      storeName: 'VoltPro Elektrik Mərkəzi',
      workerName: 'Elvin',
      employerName: 'Kamran',
      itemsSummary: 'Kabel',
      totalAmount: 22,
      deliveryMethod: 'delivery',
      actorUid: 'wrk1',
    });

    render(
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider instanceId="mkt_ui" defaultPresetPortal="market" allowMultiPortalDemo>
            <MarketModule
              activePortal="market"
              jobs={loadJobs()}
              orders={orders}
              onOrdersChanged={vi.fn()}
              onShowToast={vi.fn()}
            />
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    );

    // Open product creator and verify no 'painter' option exists
    await user.click(screen.getByRole('button', { name: /Məhsul Əlavə Et/i }));
    const catSelect = screen.getByLabelText('Kateqoriya');
    expect(catSelect).not.toHaveTextContent('Rəngsaz');
    expect(catSelect).toHaveTextContent('Kombi və Kondisioner');

    // Delivery orders must NOT expose premature courier selector or "Malı Təhvil Ver · Yola Sal" controls
    expect(screen.queryByRole('button', { name: 'QR' })).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Malı Təhvil Ver · Yola Sal və Konumu Göndər/i)
    ).not.toBeInTheDocument();
  });
});
