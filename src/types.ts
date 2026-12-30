export type ItemKind = 'servico' | 'produto';

export type AppointmentStatus = 'confirmado' | 'pendente' | 'concluido' | 'cancelado';

export type PaymentStatus = 'pago' | 'pendente';

export type UserRole = 'cliente' | 'admin';

export interface BusinessConfig {
  name: string;
  tagline: string;
  specialty: string;
  professionalName: string;
  address: string;
  city: string;
  phone: string;
  secondaryPhone: string;
  email: string;
  instagram: string;
  openTime: string; // HH:MM
  closeTime: string; // HH:MM
  lunchStart: string; // HH:MM or ''
  lunchEnd: string; // HH:MM or ''
  slotIntervalMinutes: number;
  reminderHoursBefore: number;
  cancellationPolicy: string;
  workingDays: number[]; // 0 = dom ... 6 = sab
  updatedAt: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  kind: ItemKind;
  category: string;
  description: string;
  durationMinutes: number;
  price: number;
  imageUrl: string;
  active: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface BlockedDay {
  id: string;
  date: string; // YYYY-MM-DD
  reason: string;
  updatedAt: string;
}

export interface Appointment {
  id: string;
  ownerUid: string;
  userKey: string;
  clientName: string;
  clientPhone: string;
  serviceId: string;
  serviceName: string;
  itemKind: ItemKind;
  price: number;
  durationMinutes: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  reminderSent: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserAccount {
  id: string; // normalized primeiro_ultimo
  ownerUid: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  role: UserRole;
  pinHash: string;
  pinSalt: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  userKey: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  role: UserRole;
  firebaseVerified: boolean;
  email?: string;
}

export type AppView = 'inicio' | 'servicos' | 'agendar' | 'lembretes' | 'meus' | 'admin';

export type AdminTab = 'visao' | 'agenda' | 'faturamento' | 'catalogo' | 'lembretes' | 'configuracoes';
