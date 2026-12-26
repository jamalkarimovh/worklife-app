import type { ProfessionId } from '../../core/azMarketCatalog.ts';
import type { Coordinates, PaymentMethodId } from '../../core/countryConfig.ts';

export type { ProfessionId };

export interface WorkerReservation {
  workerId: string;
  workerName: string;
  avatarUrl?: string;
  professionId: ProfessionId;
  experienceYears?: number;
  rating: number;
  completedJobs: number;
  verified: boolean;
  etaMinutes: number;
  contactPhone?: string;
  whatsappPhone?: string;
  email?: string;
  bio?: string;
  portfolioTitles?: string[];
  maskedProxy: string;
  workerIdCode?: string;
  workerCoords?: Coordinates;
  status: 'pending' | 'approved' | 'rejected';
  reservedAtIso: string;
}

export interface WorkerRatingEntry {
  stars: number;
  comment?: string;
  ratedAtIso: string;
}

export interface JobListing {
  id: string;
  jobNumber: number;
  tenantId?: string;
  professionId: ProfessionId;
  title: string;
  exactAddressNote: string;
  exactCoords: Coordinates;
  approxCoords: Coordinates;
  price: number;
  priceNegotiable?: boolean;
  currencySymbol: string;
  paymentMethod: PaymentMethodId;
  paymentMethods?: PaymentMethodId[];
  urgent: boolean;
  status: 'open' | 'assigned' | 'cancelled' | 'completed';
  cancelledAtIso?: string;
  workerArrivedAtIso?: string;
  employerAckArrivalAtIso?: string;
  removedFromPublicMap?: boolean;
  employerId: string;
  employerName: string;
  employerMaskedProxy: string;
  selectedWorkerId: string | null;
  isCrewJob?: boolean;
  requiredWorkers?: number;
  approvedWorkerIds?: string[];
  showMarketsToWorker?: boolean;
  handoverPin: string;
  workerRatingGiven?: number;
  workerReviewComment?: string;
  ratedAtIso?: string;
  workerRatings?: Record<string, WorkerRatingEntry>;
  employerRatingGiven?: number;
  employerReviewComment?: string;
  employerRatedAtIso?: string;
  photoDataUrl?: string;
  photoDataUrls?: string[];
  reservations: WorkerReservation[];
  createdAtIso: string;
  completedAtIso?: string;
  lastWithdrawnWorkerName?: string;
  withdrawnAtIso?: string;
}

export interface MarketProduct {
  id: string;
  nameAz: string;
  nameRu: string;
  nameEn: string;
  price: number;
  category: ProfessionId;
}

export interface MarketStoreItem {
  id: string;
  name: string;
  specialtyAz: string;
  specialtyRu: string;
  specialtyEn: string;
  coords: Coordinates;
  address: string;
  rating: number;
  deliveryMinutes: number;
  maskedProxy: string;
  phone?: string;
  whatsapp?: string;
  workHours?: string;
  ownerUid?: string;
  isCustom?: boolean;
  categories?: string[];
  updatedAtIso?: string;
  products: MarketProduct[];
}

export type MaterialDeliveryMethod = 'pickup' | 'delivery';

export interface MaterialOrderMessage {
  sender: 'worker' | 'employer' | 'market' | 'delivery';
  text: string;
  time: string;
}

export interface MaterialOrder {
  id: string;
  jobId: string;
  jobNumber: number;
  tenantId?: string;
  storeId: string;
  storeName: string;
  workerId?: string;
  workerName: string;
  workerPhone?: string;
  workerAvatarUrl?: string;
  workerRating?: number;
  workerProfession?: ProfessionId;
  employerName: string;
  jobAddress?: string;
  jobCoords?: Coordinates;
  itemsSummary: string;
  itemsList?: string[];
  vehicleType?: CourierVehicleType;
  totalAmount: number;
  deliveryMethod: MaterialDeliveryMethod;
  deliveryMethodSelectedByWorker?: boolean;
  deliveryMethodUpdatedAtIso?: string;
  workerOrderConfirmed?: boolean;
  workerOrderConfirmedAtIso?: string;
  paymentMethod?: 'wallet' | 'm10' | 'gpay' | 'card' | 'cash';
  workerConfirmed?: boolean;
  courierQrCode?: string;
  courierId?: string;
  courierName?: string;
  courierAvatarUrl?: string;
  courierPhone?: string;
  courierVehicle?: string;
  courierVehicleBrand?: string;
  courierVehicleColor?: string;
  courierVehiclePlate?: string;
  courierVehiclePhotoUrl?: string;
  courierRating?: number;
  courierCoords?: Coordinates;
  qrScannedAtIso?: string;
  approvedAtIso?: string;
  courierPickedUpAtIso?: string;
  courierDeliveredAtIso?: string;
  workerReceivedAtIso?: string;
  status:
    | 'requested'
    | 'employer_approved'
    | 'dispatched'
    | 'courier_delivered'
    | 'delivered'
    | 'rejected';
  rejectionReason?: string;
  messages: MaterialOrderMessage[];
  createdAtIso: string;
  updatedAtIso?: string;
}

export type CourierAccountMode = 'individual' | 'company';

export interface CargoCompanyFleetConfig {
  companyId: string;
  companyName: string;
  expandedRadiusKm: number;
  fleetCourierIds: string[];
  dispatchPolicy: 'nearest_first' | 'company_priority';
  enabled: boolean;
}

export interface CourierQrSession {
  qrCode: string;
  immutableQrRegistryId?: string;
  courierAccountMode?: CourierAccountMode;
  courierName: string;
  courierAvatarUrl: string;
  courierPhone: string;
  courierVehicle: string;
  courierVehicleBrand: string;
  courierVehicleColor: string;
  courierVehiclePlate: string;
  courierVehiclePhotoUrl: string;
  courierRating: number;
  courierCoords: Coordinates;
  updatedAtIso: string;
}

export interface ShareReceiptPayload {
  id: string;
  kind: 'job' | 'order' | 'worker' | 'courier' | 'archive';
  title: string;
  subtitle: string;
  lines: Array<{ label: string; value: string }>;
  timestampIso: string;
  footerNote?: string;
}

export type CourierVehicleType = 'moto' | 'sedan' | 'minivan' | 'pickup' | 'truck';

export interface CourierCallout {
  id: string;
  callNumber?: number;
  storeId: string;
  storeName: string;
  storeAddress: string;
  storeCoords: Coordinates;
  storePhone?: string;
  vehicleType?: CourierVehicleType;
  courierName: string;
  courierPhone?: string;
  courierPlate: string;
  courierVehicleBrand?: string;
  courierAvatarUrl?: string;
  courierRating?: number;
  courierCoords: Coordinates;
  status: 'calling' | 'accepted_viewing' | 'en_route' | 'arrived';
  createdAtIso: string;
  acceptedAtIso?: string;
  departedAtIso?: string;
  arrivedAtIso?: string;
  courierQrCode?: string;
  handoverStage?: 'none' | 'ready_for_qr' | 'handed_over';
  handedOverAtIso?: string;
  linkedOrderId?: string;
  linkedJobNumber?: number;
  linkedWorkerName?: string;
  deliveryAddress?: string;
  deliveryCoords?: Coordinates;
  isPersonalCourier?: boolean;
}

export interface PersonalCourierItem {
  id: string;
  ownerUid: string;
  courierName: string;
  courierPhone?: string;
  courierPlate: string;
  courierVehicleBrand?: string;
  courierVehicleColor?: string;
  courierAvatarUrl?: string;
  courierRating: number;
  courierQrCode: string;
  addedAtIso: string;
}

export interface WalletTransaction {
  id: string;
  title: string;
  amount: number;
  method: PaymentMethodId;
  type: 'escrow_lock' | 'payout_release' | 'cash_commission' | 'market_split';
  actorUid?: string;
  actorIdCode?: string;
  actorName?: string;
  bankName?: string;
  cardLast4?: string;
  receiptDocNumber?: string;
  receiptStatus?: 'issued' | 'pending' | 'failed';
  createdAtIso: string;
}

export interface WalletState {
  escrowLocked: number;
  workerNetBalance: number;
  marketPayable: number;
  transactions: WalletTransaction[];
}

export interface MarketPromotion {
  id: string;
  storeId: string;
  storeName: string;
  title: string;
  badgeText: string;
  description: string;
  photoDataUrl?: string;
  coords: Coordinates;
  address: string;
  active: boolean;
  createdAtIso: string;
}

export interface CustomMarketProduct {
  id: string;
  storeId: string;
  nameAz: string;
  price: number;
  category: ProfessionId;
  photoDataUrl?: string;
  inStock?: boolean;
  stockQty?: number;
}

export interface SupportChatMessage {
  id: string;
  from: 'user' | 'agent';
  text: string;
  time: string;
  kind?: 'text' | 'image' | 'audio';
  imageDataUrl?: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
  ticketId?: string;
}

export interface PersonalDirectMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAtIso: string;
  time?: string;
  imageDataUrl?: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
  editedAtIso?: string;
  deleted?: boolean;
  readBy?: string[];
}

export interface PersonalDirectThread {
  id: string;
  ownerUid?: string;
  ownerName?: string;
  participantUids?: [string, string];
  peerId: string;
  peerName: string;
  peerRoleLabel?: string;
  messages: PersonalDirectMessage[];
  updatedAtIso: string;
  lastTime?: string;
}

export interface UserSuggestion {
  id: string;
  target: 'system' | 'board' | 'operator';
  text: string;
  time: string;
}
