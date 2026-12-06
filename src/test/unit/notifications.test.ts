import { describe, expect, it } from 'vitest';
import {
  buildWorkLifeNotifications,
  loadReadNotificationIds,
  markNotificationsRead,
} from '../../modules/notifications/NotificationsModule.tsx';
import type { CourierCallout, JobListing, MaterialOrder, WalletState } from '../../services/worklifeStore.ts';

describe('notifications builder & per-account read store', () => {
  it('accurately labels cancelled jobs, employer_approved orders, and accepted_viewing callouts', () => {
    const jobs: JobListing[] = [
      {
        id: 'j1',
        jobNumber: 101,
        professionId: 'electrician',
        title: 'Test job',
        exactAddressNote: 'Baku',
        exactCoords: { lat: 40.4, lng: 49.86 },
        approxCoords: { lat: 40.4, lng: 49.86 },
        price: 50,
        currencySymbol: '₼',
        paymentMethod: 'card',
        urgent: false,
        status: 'cancelled',
        employerId: 'e1',
        employerName: 'Ali',
        employerMaskedProxy: 'WL-CL-101',
        selectedWorkerId: null,
        handoverPin: '1234',
        reservations: [],
        createdAtIso: '2026-12-06T10:00:00.000Z',
        cancelledAtIso: '2026-12-06T10:05:00.000Z',
      },
    ];
    const marketOrders: MaterialOrder[] = [
      {
        id: 'o1',
        jobId: 'j1',
        jobNumber: 101,
        storeId: 's1',
        storeName: 'VoltPro',
        workerName: 'Rəşad',
        employerName: 'Ali',
        itemsSummary: 'Avtomat',
        totalAmount: 20,
        deliveryMethod: 'delivery',
        status: 'employer_approved',
        messages: [],
        createdAtIso: '2026-12-06T10:02:00.000Z',
      },
    ];
    const callouts: CourierCallout[] = [
      {
        id: 'c1',
        storeId: 's1',
        storeName: 'VoltPro',
        storeAddress: 'Təbriz 68',
        storeCoords: { lat: 40.4, lng: 49.86 },
        courierName: 'Kuryer',
        courierPlate: '99-WL-206',
        courierCoords: { lat: 40.39, lng: 49.85 },
        status: 'accepted_viewing',
        createdAtIso: '2026-12-06T10:03:00.000Z',
      },
    ];
    const wallet: WalletState = {
      escrowLocked: 0,
      workerNetBalance: 0,
      marketPayable: 0,
      transactions: [],
    };

    const notifs = buildWorkLifeNotifications({ jobs, marketOrders, callouts, wallet });
    expect(notifs.find((n) => n.id === 'notif-job-j1')?.details[0]).toContain('Ləğv edildi');
    expect(notifs.find((n) => n.id.startsWith('notif-ord-o1'))?.details.join(' ')).toContain(
      'Market təsdiqlədi'
    );
    expect(notifs.find((n) => n.id.startsWith('notif-call-c1'))?.summary).toContain(
      'çağırışı qəbul etdi'
    );
  });

  it('isolates read notification IDs per account UID', () => {
    markNotificationsRead(['n1', 'n2'], 'usr_1');
    markNotificationsRead(['n3'], 'usr_2');
    expect(loadReadNotificationIds('usr_1')).toEqual(['n1', 'n2']);
    expect(loadReadNotificationIds('usr_2')).toEqual(['n3']);
  });
});
