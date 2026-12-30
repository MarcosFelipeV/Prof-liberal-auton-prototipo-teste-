import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Appointment,
  AppointmentStatus,
  AuthSession,
  BlockedDay,
  BusinessConfig,
  ServiceItem,
  UserAccount,
  UserRole,
} from '../types';
import {
  DEFAULT_BLOCKED_DAYS,
  DEFAULT_BUSINESS_CONFIG,
  DEFAULT_SERVICES,
  buildSeedAppointments,
} from '../data/seedData';
import {
  ADMIN_EMAIL,
  hashPin,
  normalizeUserKey,
  randomSalt,
  sanitizeId,
} from '../lib/utils';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';

const STORAGE_KEYS = {
  config: 'horanobre_config_v1',
  services: 'horanobre_services_v1',
  appointments: 'horanobre_appointments_v1',
  blockedDays: 'horanobre_blocked_days_v1',
  accounts: 'horanobre_accounts_v1',
  session: 'horanobre_session_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

interface AppContextValue {
  businessConfig: BusinessConfig;
  services: ServiceItem[];
  appointments: Appointment[];
  blockedDays: BlockedDay[];
  session: AuthSession | null;
  firebaseUser: User | null;
  authReady: boolean;
  cloudSynced: boolean;
  toast: { message: string; tone: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
  updateBusinessConfig: (next: BusinessConfig) => Promise<void>;
  upsertService: (item: Omit<ServiceItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteService: (id: string) => Promise<void>;
  toggleServiceActive: (id: string) => Promise<void>;
  addBlockedDay: (date: string, reason: string) => Promise<void>;
  removeBlockedDay: (id: string) => Promise<void>;
  createAppointment: (payload: {
    clientName: string;
    clientPhone: string;
    service: ServiceItem;
    date: string;
    time: string;
    notes: string;
  }) => Promise<Appointment>;
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => Promise<void>;
  toggleAppointmentPayment: (id: string) => Promise<void>;
  markReminderSent: (id: string) => Promise<void>;
  sendAllPendingReminders: () => Promise<number>;
  deleteAppointment: (id: string) => Promise<void>;
  registerWithPin: (params: {
    firstName: string;
    lastName: string;
    pin: string;
    phone: string;
    role: UserRole;
  }) => Promise<{ ok: boolean; error?: string; session?: AuthSession }>;
  loginWithPin: (params: {
    firstName: string;
    lastName: string;
    pin: string;
  }) => Promise<{ ok: boolean; error?: string; session?: AuthSession }>;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string; session?: AuthSession }>;
  logout: () => Promise<void>;
  syncDemoToCloud: () => Promise<void>;
  resetPrototypeData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [businessConfig, setBusinessConfig] = useState<BusinessConfig>(() => ({
    ...DEFAULT_BUSINESS_CONFIG,
    ...readStorage<Partial<BusinessConfig>>(STORAGE_KEYS.config, {}),
  }));
  const [services, setServices] = useState<ServiceItem[]>(() =>
    readStorage(STORAGE_KEYS.services, DEFAULT_SERVICES),
  );
  const [appointments, setAppointments] = useState<Appointment[]>(() =>
    readStorage(STORAGE_KEYS.appointments, buildSeedAppointments()),
  );
  const [blockedDays, setBlockedDays] = useState<BlockedDay[]>(() =>
    readStorage(STORAGE_KEYS.blockedDays, DEFAULT_BLOCKED_DAYS),
  );
  const [accounts, setAccounts] = useState<UserAccount[]>(() =>
    readStorage(STORAGE_KEYS.accounts, []),
  );
  const [session, setSession] = useState<AuthSession | null>(() =>
    readStorage(STORAGE_KEYS.session, null),
  );
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' | 'info' } | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Persist local state
  useEffect(() => {
    writeStorage(STORAGE_KEYS.config, businessConfig);
  }, [businessConfig]);

  // Apply dynamic white-label CSS variables, document title, and theme-color meta
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--brand-primary', businessConfig.primaryColor || '#0F766E');
    root.style.setProperty('--brand-secondary', businessConfig.secondaryColor || '#115E59');
    root.style.setProperty('--brand-accent', businessConfig.accentColor || '#D97706');
    root.style.setProperty('--brand-bg', businessConfig.backgroundColor || '#F8FAFB');
    root.style.setProperty('--brand-surface', businessConfig.surfaceColor || '#FFFFFF');

    const titleName = businessConfig.appName || businessConfig.name || 'HoraNobre';
    document.title = `${titleName} — ${businessConfig.name}`;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', businessConfig.primaryColor || '#0F766E');
  }, [
    businessConfig.accentColor,
    businessConfig.appName,
    businessConfig.backgroundColor,
    businessConfig.name,
    businessConfig.primaryColor,
    businessConfig.secondaryColor,
    businessConfig.surfaceColor,
  ]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.services, services);
  }, [services]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.appointments, appointments);
  }, [appointments]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.blockedDays, blockedDays);
  }, [blockedDays]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.accounts, accounts);
  }, [accounts]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.session, session);
  }, [session]);

  // Seed a default demo administrator account silently once so owner can test right away
  useEffect(() => {
    const ensureDemoAdmin = async () => {
      if (accounts.some((a) => a.id === 'admin_demo')) return;
      const salt = randomSalt();
      const pinHash = await hashPin('1234', salt);
      const nowIso = new Date().toISOString();
      const demo: UserAccount = {
        id: 'admin_demo',
        ownerUid: 'local_admin_demo',
        firstName: 'Admin',
        lastName: 'Demo',
        fullName: 'Admin Demo',
        phone: DEFAULT_BUSINESS_CONFIG.phone,
        role: 'admin',
        pinHash,
        pinSalt: salt,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setAccounts((prev) => (prev.some((a) => a.id === 'admin_demo') ? prev : [...prev, demo]));
    };
    ensureDemoAdmin();
  }, [accounts]);

  // Firebase bootstrap & public read sync
  useEffect(() => {
    testConnection();

    const loadPublicCloud = async () => {
      try {
        const cfgSnap = await getDoc(doc(db, 'businessConfig', 'main'));
        if (cfgSnap.exists()) {
          const d = cfgSnap.data();
          setBusinessConfig({
            ...DEFAULT_BUSINESS_CONFIG,
            ...(d as Partial<BusinessConfig>),
            updatedAt: d.updatedAt?.toDate ? d.updatedAt.toDate().toISOString() : new Date().toISOString(),
          });
          setCloudSynced(true);
        }

        const srvSnap = await getDocs(query(collection(db, 'services'), limit(100)));
        if (!srvSnap.empty) {
          const loaded: ServiceItem[] = srvSnap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              name: d.name,
              kind: d.kind,
              category: d.category,
              description: d.description || '',
              durationMinutes: Number(d.durationMinutes) || 0,
              price: Number(d.price) || 0,
              imageUrl: d.imageUrl || '',
              active: Boolean(d.active),
              order: Number(d.order) || 0,
              createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
              updatedAt: d.updatedAt?.toDate ? d.updatedAt.toDate().toISOString() : new Date().toISOString(),
            };
          });
          loaded.sort((a, b) => a.order - b.order);
          setServices(loaded);
          setCloudSynced(true);
        }

        const blkSnap = await getDocs(query(collection(db, 'blockedDays'), limit(100)));
        if (!blkSnap.empty) {
          setBlockedDays(
            blkSnap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                date: d.date,
                reason: d.reason,
                updatedAt: d.updatedAt?.toDate ? d.updatedAt.toDate().toISOString() : new Date().toISOString(),
              };
            }),
          );
        }
      } catch (err) {
        console.warn('Carregamento público inicial em modo local:', err);
      }
    };

    loadPublicCloud();

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (user && user.emailVerified) {
        const isOwnerAdmin = user.email === ADMIN_EMAIL;
        try {
          const q = isOwnerAdmin
            ? query(collection(db, 'appointments'), limit(200))
            : query(collection(db, 'appointments'), where('ownerUid', '==', user.uid), limit(100));
          const aptSnap = await getDocs(q);
          if (!aptSnap.empty) {
            const loaded: Appointment[] = aptSnap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                ownerUid: d.ownerUid,
                userKey: d.userKey || '',
                clientName: d.clientName,
                clientPhone: d.clientPhone || '',
                serviceId: d.serviceId,
                serviceName: d.serviceName,
                itemKind: d.itemKind,
                price: Number(d.price) || 0,
                durationMinutes: Number(d.durationMinutes) || 0,
                date: d.date,
                time: d.time,
                status: d.status,
                paymentStatus: d.paymentStatus,
                reminderSent: Boolean(d.reminderSent),
                notes: d.notes || '',
                createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
                updatedAt: d.updatedAt?.toDate ? d.updatedAt.toDate().toISOString() : new Date().toISOString(),
              };
            });
            setAppointments(loaded);
            setCloudSynced(true);
          }
        } catch (err) {
          console.warn('Leitura de agendamentos na nuvem ignorada:', err);
        }
      }
    });

    return unsub;
  }, []);

  const isCloudAdmin = Boolean(
    firebaseUser && firebaseUser.emailVerified && firebaseUser.email === ADMIN_EMAIL,
  );

  const buildFirestoreConfigPayload = (updated: BusinessConfig) => {
    const safeUrl = (u: string) => (u && !u.startsWith('data:') && u.length <= 500 ? u : '');
    return {
      appName: (updated.appName || updated.name).slice(0, 60),
      name: updated.name.slice(0, 100),
      tagline: updated.tagline.slice(0, 200),
      welcomeTitle: (updated.welcomeTitle || '').slice(0, 120),
      welcomeMessage: (updated.welcomeMessage || '').slice(0, 400),
      heroBadgeText: (updated.heroBadgeText || '').slice(0, 120),
      bookingCtaText: (updated.bookingCtaText || '').slice(0, 60),
      specialty: updated.specialty.slice(0, 100),
      professionalName: updated.professionalName.slice(0, 100),
      logoUrl: safeUrl(updated.logoUrl),
      logoDisplayMode: updated.logoDisplayMode || 'ambos',
      heroImageUrl: safeUrl(updated.heroImageUrl),
      promoBannerEnabled: Boolean(updated.promoBannerEnabled),
      promoBannerTitle: (updated.promoBannerTitle || '').slice(0, 120),
      promoBannerText: (updated.promoBannerText || '').slice(0, 240),
      promoBannerCta: (updated.promoBannerCta || '').slice(0, 60),
      promoBannerImageUrl: safeUrl(updated.promoBannerImageUrl),
      splashEnabled: Boolean(updated.splashEnabled),
      splashImageUrl: safeUrl(updated.splashImageUrl),
      splashSubtitle: (updated.splashSubtitle || '').slice(0, 120),
      splashDurationMs: Math.min(5000, Math.max(300, Number(updated.splashDurationMs) || 1200)),
      primaryColor: /^#[0-9a-fA-F]{6}$/.test(updated.primaryColor) ? updated.primaryColor : '#0F766E',
      secondaryColor: /^#[0-9a-fA-F]{6}$/.test(updated.secondaryColor) ? updated.secondaryColor : '#115E59',
      accentColor: /^#[0-9a-fA-F]{6}$/.test(updated.accentColor) ? updated.accentColor : '#D97706',
      backgroundColor: /^#[0-9a-fA-F]{6}$/.test(updated.backgroundColor) ? updated.backgroundColor : '#F8FAFB',
      surfaceColor: /^#[0-9a-fA-F]{6}$/.test(updated.surfaceColor) ? updated.surfaceColor : '#FFFFFF',
      address: updated.address.slice(0, 240),
      city: updated.city.slice(0, 100),
      phone: updated.phone.slice(0, 40),
      secondaryPhone: updated.secondaryPhone.slice(0, 40),
      email: updated.email.slice(0, 120),
      instagram: updated.instagram.slice(0, 80),
      openTime: updated.openTime,
      closeTime: updated.closeTime,
      lunchStart: updated.lunchStart || '',
      lunchEnd: updated.lunchEnd || '',
      businessHoursNote: (updated.businessHoursNote || '').slice(0, 160),
      slotIntervalMinutes: Math.min(180, Math.max(10, Number(updated.slotIntervalMinutes) || 30)),
      minAdvanceHours: Math.min(168, Math.max(0, Number(updated.minAdvanceHours) || 0)),
      maxAdvanceDays: Math.min(365, Math.max(1, Number(updated.maxAdvanceDays) || 90)),
      cancellationHours: Math.min(168, Math.max(0, Number(updated.cancellationHours) || 12)),
      reminderHoursBefore: Math.min(168, Math.max(1, Number(updated.reminderHoursBefore) || 24)),
      cancellationPolicy: updated.cancellationPolicy.slice(0, 500),
      workingDays: updated.workingDays.slice(0, 7),
      showProboHubBranding: Boolean(updated.showProboHubBranding),
      updatedAt: serverTimestamp(),
    };
  };

  const updateBusinessConfig = useCallback(
    async (next: BusinessConfig) => {
      const updated = { ...DEFAULT_BUSINESS_CONFIG, ...next, updatedAt: new Date().toISOString() };
      setBusinessConfig(updated);

      const hasLocalDataImg = [
        updated.logoUrl,
        updated.heroImageUrl,
        updated.promoBannerImageUrl,
        updated.splashImageUrl,
      ].some((u) => u && u.startsWith('data:'));

      if (isCloudAdmin) {
        try {
          await setDoc(doc(db, 'businessConfig', 'main'), buildFirestoreConfigPayload(updated));
          setCloudSynced(true);
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'businessConfig/main');
        }
      }
      showToast(
        isCloudAdmin && hasLocalDataImg
          ? 'Salvo! Para sincronizar imagens enviadas em outros celulares, use links HTTPS.'
          : 'Configurações e identidade visual salvas com sucesso.',
      );
    },
    [isCloudAdmin, showToast],
  );

  const upsertService = useCallback(
    async (item: Omit<ServiceItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      const nowIso = new Date().toISOString();
      const id = sanitizeId(item.id || `${item.kind === 'produto' ? 'prd' : 'srv'}_${Date.now()}`);
      const existing = services.find((s) => s.id === id);
      const record: ServiceItem = {
        id,
        name: item.name.trim().slice(0, 120),
        kind: item.kind,
        category: item.category.trim().slice(0, 60) || (item.kind === 'produto' ? 'Produtos' : 'Serviços'),
        description: item.description.trim().slice(0, 500),
        durationMinutes: item.kind === 'produto' ? 0 : Math.max(15, Number(item.durationMinutes) || 30),
        price: Math.max(0, Number(item.price) || 0),
        imageUrl: item.imageUrl.trim().slice(0, 500),
        active: item.active,
        order: item.order ?? services.length + 1,
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      };

      setServices((prev) => {
        const idx = prev.findIndex((s) => s.id === id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = record;
          return copy.sort((a, b) => a.order - b.order);
        }
        return [...prev, record].sort((a, b) => a.order - b.order);
      });

      if (isCloudAdmin) {
        try {
          if (existing) {
            await updateDoc(doc(db, 'services', id), {
              name: record.name,
              kind: record.kind,
              category: record.category,
              description: record.description,
              durationMinutes: record.durationMinutes,
              price: record.price,
              imageUrl: record.imageUrl,
              active: record.active,
              order: record.order,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'services', id), {
              name: record.name,
              kind: record.kind,
              category: record.category,
              description: record.description,
              durationMinutes: record.durationMinutes,
              price: record.price,
              imageUrl: record.imageUrl,
              active: record.active,
              order: record.order,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          setCloudSynced(true);
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `services/${id}`);
        }
      }
      showToast(existing ? 'Item atualizado no catálogo.' : 'Novo item adicionado ao catálogo.');
    },
    [isCloudAdmin, services, showToast],
  );

  const deleteService = useCallback(
    async (id: string) => {
      setServices((prev) => prev.filter((s) => s.id !== id));
      if (isCloudAdmin) {
        try {
          await deleteDoc(doc(db, 'services', id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `services/${id}`);
        }
      }
      showToast('Item removido do catálogo.');
    },
    [isCloudAdmin, showToast],
  );

  const toggleServiceActive = useCallback(
    async (id: string) => {
      const target = services.find((s) => s.id === id);
      if (!target) return;
      const nextActive = !target.active;
      setServices((prev) =>
        prev.map((s) => (s.id === id ? { ...s, active: nextActive, updatedAt: new Date().toISOString() } : s)),
      );
      if (isCloudAdmin) {
        try {
          await updateDoc(doc(db, 'services', id), {
            active: nextActive,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `services/${id}`);
        }
      }
      showToast(nextActive ? 'Item ativado na vitrine.' : 'Item ocultado da vitrine.');
    },
    [isCloudAdmin, services, showToast],
  );

  const addBlockedDay = useCallback(
    async (date: string, reason: string) => {
      const id = sanitizeId(`blk_${date}`);
      const record: BlockedDay = {
        id,
        date,
        reason: reason.trim().slice(0, 120) || 'Dia sem atendimento',
        updatedAt: new Date().toISOString(),
      };
      setBlockedDays((prev) => {
        const without = prev.filter((b) => b.date !== date);
        return [...without, record].sort((a, b) => a.date.localeCompare(b.date));
      });
      if (isCloudAdmin) {
        try {
          await setDoc(doc(db, 'blockedDays', id), {
            date: record.date,
            reason: record.reason,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `blockedDays/${id}`);
        }
      }
      showToast('Data bloqueada na agenda.');
    },
    [isCloudAdmin, showToast],
  );

  const removeBlockedDay = useCallback(
    async (id: string) => {
      setBlockedDays((prev) => prev.filter((b) => b.id !== id));
      if (isCloudAdmin) {
        try {
          await deleteDoc(doc(db, 'blockedDays', id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `blockedDays/${id}`);
        }
      }
      showToast('Data liberada novamente.');
    },
    [isCloudAdmin, showToast],
  );

  const createAppointment = useCallback(
    async (payload: {
      clientName: string;
      clientPhone: string;
      service: ServiceItem;
      date: string;
      time: string;
      notes: string;
    }): Promise<Appointment> => {
      const id = sanitizeId(`apt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const nowIso = new Date().toISOString();
      const parts = payload.clientName.trim().split(/\s+/);
      const userKey = session?.userKey || normalizeUserKey(parts[0] || 'cliente', parts.slice(1).join(' ') || 'web');
      const ownerUid = firebaseUser?.uid || `local_${userKey}`;

      const record: Appointment = {
        id,
        ownerUid,
        userKey,
        clientName: payload.clientName.trim().slice(0, 120),
        clientPhone: payload.clientPhone.trim().slice(0, 40),
        serviceId: payload.service.id,
        serviceName: payload.service.name.slice(0, 120),
        itemKind: payload.service.kind,
        price: Number(payload.service.price) || 0,
        durationMinutes: Number(payload.service.durationMinutes) || 0,
        date: payload.date,
        time: payload.time,
        status: 'confirmado',
        paymentStatus: 'pendente',
        reminderSent: false,
        notes: payload.notes.trim().slice(0, 500),
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setAppointments((prev) => [record, ...prev]);

      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          await setDoc(doc(db, 'appointments', id), {
            ownerUid: firebaseUser.uid,
            userKey: record.userKey,
            clientName: record.clientName,
            clientPhone: record.clientPhone,
            serviceId: record.serviceId,
            serviceName: record.serviceName,
            itemKind: record.itemKind,
            price: record.price,
            durationMinutes: record.durationMinutes,
            date: record.date,
            time: record.time,
            status: 'confirmado',
            paymentStatus: 'pendente',
            reminderSent: false,
            notes: record.notes,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'bookedSlots', sanitizeId(`slot_${record.date}_${record.time}_${id}`)), {
            date: record.date,
            time: record.time,
            durationMinutes: record.durationMinutes,
            serviceId: record.serviceId,
            status: 'confirmado',
            updatedAt: serverTimestamp(),
          });
          setCloudSynced(true);
        } catch (err) {
          console.warn('Agendamento salvo localmente (nuvem indisponível para este serviço ainda):', err);
        }
      }

      showToast(
        payload.service.kind === 'produto'
          ? 'Reserva do produto confirmada!'
          : 'Agendamento confirmado com lembrete programado!',
      );
      return record;
    },
    [firebaseUser, session, showToast],
  );

  const updateAppointmentStatus = useCallback(
    async (id: string, status: AppointmentStatus) => {
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status, updatedAt: new Date().toISOString() } : a)),
      );
      if (isCloudAdmin) {
        try {
          await updateDoc(doc(db, 'appointments', id), {
            status,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Atualização de status sincronizada localmente:', err);
        }
      }
      showToast('Status atualizado.');
    },
    [isCloudAdmin, showToast],
  );

  const toggleAppointmentPayment = useCallback(
    async (id: string) => {
      const target = appointments.find((a) => a.id === id);
      if (!target) return;
      const nextPay = target.paymentStatus === 'pago' ? 'pendente' : 'pago';
      setAppointments((prev) =>
        prev.map((a) =>
          a.id === id ? { ...a, paymentStatus: nextPay, updatedAt: new Date().toISOString() } : a,
        ),
      );
      if (isCloudAdmin) {
        try {
          await updateDoc(doc(db, 'appointments', id), {
            paymentStatus: nextPay,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Pagamento atualizado localmente:', err);
        }
      }
      showToast(nextPay === 'pago' ? 'Pagamento marcado como recebido.' : 'Pagamento marcado como pendente.');
    },
    [appointments, isCloudAdmin, showToast],
  );

  const markReminderSent = useCallback(
    async (id: string) => {
      setAppointments((prev) =>
        prev.map((a) =>
          a.id === id ? { ...a, reminderSent: true, updatedAt: new Date().toISOString() } : a,
        ),
      );
      if (isCloudAdmin) {
        try {
          await updateDoc(doc(db, 'appointments', id), {
            reminderSent: true,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Lembrete registrado localmente:', err);
        }
      }
      showToast('Lembrete automático enviado ao cliente.');
    },
    [isCloudAdmin, showToast],
  );

  const sendAllPendingReminders = useCallback(async () => {
    const pending = appointments.filter(
      (a) => !a.reminderSent && (a.status === 'confirmado' || a.status === 'pendente'),
    );
    if (pending.length === 0) return 0;
    const ids = new Set(pending.map((p) => p.id));
    setAppointments((prev) =>
      prev.map((a) =>
        ids.has(a.id) ? { ...a, reminderSent: true, updatedAt: new Date().toISOString() } : a,
      ),
    );
    if (isCloudAdmin) {
      try {
        const batch = writeBatch(db);
        pending.forEach((p) => {
          batch.update(doc(db, 'appointments', p.id), {
            reminderSent: true,
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      } catch (err) {
        console.warn('Lote de lembretes registrado localmente:', err);
      }
    }
    showToast(`${pending.length} lembretes disparados com sucesso.`);
    return pending.length;
  }, [appointments, isCloudAdmin, showToast]);

  const deleteAppointment = useCallback(
    async (id: string) => {
      setAppointments((prev) => prev.filter((a) => a.id !== id));
      if (isCloudAdmin) {
        try {
          await deleteDoc(doc(db, 'appointments', id));
        } catch (err) {
          console.warn('Remoção aplicada localmente:', err);
        }
      }
      showToast('Registro excluído.');
    },
    [isCloudAdmin, showToast],
  );

  const registerWithPin = useCallback(
    async (params: {
      firstName: string;
      lastName: string;
      pin: string;
      phone: string;
      role: UserRole;
    }) => {
      const firstName = params.firstName.trim();
      const lastName = params.lastName.trim();
      const pin = params.pin.trim();

      if (firstName.length < 2 || lastName.length < 2) {
        return { ok: false, error: 'Informe seu primeiro e último nome.' };
      }
      if (!/^\d{4}$/.test(pin)) {
        return { ok: false, error: 'A senha precisa ter exatamente 4 dígitos numéricos.' };
      }

      const key = normalizeUserKey(firstName, lastName);
      if (accounts.some((a) => a.id === key)) {
        return {
          ok: false,
          error: 'Já existe uma conta cadastrada com este nome. Use a aba Entrar.',
        };
      }

      const salt = randomSalt();
      const pinHash = await hashPin(pin, salt);
      const nowIso = new Date().toISOString();
      const fullName = `${firstName} ${lastName}`;

      const newAcc: UserAccount = {
        id: key,
        ownerUid: firebaseUser?.uid || `local_${key}`,
        firstName,
        lastName,
        fullName,
        phone: params.phone.trim().slice(0, 40),
        role: params.role,
        pinHash,
        pinSalt: salt,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setAccounts((prev) => [...prev, newAcc]);

      const nextSession: AuthSession = {
        userKey: key,
        firstName,
        lastName,
        fullName,
        phone: newAcc.phone,
        role: newAcc.role,
        firebaseVerified: Boolean(firebaseUser?.emailVerified),
        email: firebaseUser?.email || undefined,
      };
      setSession(nextSession);

      if (firebaseUser && firebaseUser.emailVerified && params.role === 'cliente') {
        try {
          await setDoc(doc(db, 'userAccounts', sanitizeId(key)), {
            ownerUid: firebaseUser.uid,
            firstName,
            lastName,
            fullName,
            phone: newAcc.phone,
            role: 'cliente',
            pinHash,
            pinSalt: salt,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Perfil salvo localmente:', err);
        }
      }

      showToast(
        params.role === 'admin'
          ? `Conta administrativa criada para ${firstName}!`
          : `Bem-vindo(a), ${firstName}!`,
      );
      return { ok: true, session: nextSession };
    },
    [accounts, firebaseUser, showToast],
  );

  const loginWithPin = useCallback(
    async (params: { firstName: string; lastName: string; pin: string }) => {
      const firstName = params.firstName.trim();
      const lastName = params.lastName.trim();
      const pin = params.pin.trim();

      if (!firstName || !lastName) {
        return { ok: false, error: 'Informe primeiro e último nome.' };
      }
      if (!/^\d{4}$/.test(pin)) {
        return { ok: false, error: 'Digite sua senha de 4 dígitos numéricos.' };
      }

      const key = normalizeUserKey(firstName, lastName);
      const found = accounts.find((a) => a.id === key);
      if (!found) {
        return {
          ok: false,
          error: 'Conta não encontrada. Cadastre-se rapidamente na aba Criar conta.',
        };
      }

      const hashed = await hashPin(pin, found.pinSalt);
      if (hashed !== found.pinHash) {
        return { ok: false, error: 'Senha de 4 dígitos incorreta.' };
      }

      const nextSession: AuthSession = {
        userKey: found.id,
        firstName: found.firstName,
        lastName: found.lastName,
        fullName: found.fullName,
        phone: found.phone,
        role: found.role,
        firebaseVerified: Boolean(firebaseUser?.emailVerified),
        email: firebaseUser?.email || undefined,
      };
      setSession(nextSession);
      showToast(`Olá, ${found.firstName}!`);
      return { ok: true, session: nextSession };
    },
    [accounts, firebaseUser, showToast],
  );

  const loginWithGoogle = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      const parts = (user.displayName || 'Administrador HoraNobre').trim().split(/\s+/);
      const firstName = parts[0] || 'Admin';
      const lastName = parts.slice(1).join(' ') || 'Principal';
      const isOwner = user.emailVerified && user.email === ADMIN_EMAIL;

      const nextSession: AuthSession = {
        userKey: normalizeUserKey(firstName, lastName),
        firstName,
        lastName,
        fullName: `${firstName} ${lastName}`,
        phone: session?.phone || '',
        role: isOwner ? 'admin' : 'cliente',
        firebaseVerified: user.emailVerified,
        email: user.email || undefined,
      };
      setSession(nextSession);
      showToast(
        isOwner
          ? 'Conectado como Administrador verificado na nuvem!'
          : `Conectado como ${firstName}.`,
      );
      return { ok: true, session: nextSession };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível conectar com Google.';
      return { ok: false, error: msg };
    }
  }, [session?.phone, showToast]);

  const logout = useCallback(async () => {
    setSession(null);
    if (firebaseUser) {
      await firebaseSignOut(auth);
    }
    showToast('Sessão encerrada.', 'info');
  }, [firebaseUser, showToast]);

  const syncDemoToCloud = useCallback(async () => {
    if (!isCloudAdmin) {
      showToast('Conecte sua conta Google de administrador para sincronizar na nuvem.', 'info');
      return;
    }
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'businessConfig', 'main'), buildFirestoreConfigPayload(businessConfig));
      services.slice(0, 10).forEach((s) => {
        batch.set(doc(db, 'services', sanitizeId(s.id)), {
          name: s.name,
          kind: s.kind,
          category: s.category,
          description: s.description,
          durationMinutes: s.durationMinutes,
          price: s.price,
          imageUrl: s.imageUrl,
          active: s.active,
          order: s.order,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      blockedDays.slice(0, 5).forEach((b) => {
        batch.set(doc(db, 'blockedDays', sanitizeId(b.id)), {
          date: b.date,
          reason: b.reason,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      setCloudSynced(true);
      showToast('Catálogo e configurações sincronizados com o Firestore!');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'businessConfig/main');
    }
  }, [blockedDays, businessConfig, isCloudAdmin, services, showToast]);

  const resetPrototypeData = useCallback(() => {
    setBusinessConfig(DEFAULT_BUSINESS_CONFIG);
    setServices(DEFAULT_SERVICES);
    setAppointments(buildSeedAppointments());
    setBlockedDays(DEFAULT_BLOCKED_DAYS);
    showToast('Dados de demonstração restaurados.', 'info');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        businessConfig,
        services,
        appointments,
        blockedDays,
        session,
        firebaseUser,
        authReady,
        cloudSynced,
        toast,
        showToast,
        updateBusinessConfig,
        upsertService,
        deleteService,
        toggleServiceActive,
        addBlockedDay,
        removeBlockedDay,
        createAppointment,
        updateAppointmentStatus,
        toggleAppointmentPayment,
        markReminderSent,
        sendAllPendingReminders,
        deleteAppointment,
        registerWithPin,
        loginWithPin,
        loginWithGoogle,
        logout,
        syncDemoToCloud,
        resetPrototypeData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp precisa estar dentro de AppProvider');
  return ctx;
}
