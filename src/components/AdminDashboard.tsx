import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  BellRing,
  Calendar,
  Check,
  CloudUpload,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  LayoutDashboard,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Send,
  Settings,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  exportRevenueCSV,
  formatBRL,
  formatDateBR,
  formatDateLongBR,
  formatShortMonthBR,
  getDayNameShort,
  toISODate,
} from '../lib/utils';
import { generateAdminManualPDF } from '../lib/manualPdf';
import { AdminTab, AppointmentStatus, BusinessConfig, ItemKind, ServiceItem } from '../types';
import { MonthlyCalendar } from './MonthlyCalendar';
import { SafeImage } from './SafeImage';
import { BrandingPanel } from './BrandingPanel';

const IMAGE_PRESETS = [
  { label: 'Consultoria', url: '/src/assets/images/service_consultoria_1798592114724.jpg' },
  { label: 'Bem-Estar', url: '/src/assets/images/service_bem_estar_1798592115579.jpg' },
  { label: 'Avaliação', url: '/src/assets/images/service_avaliacao_1798592114188.jpg' },
  { label: 'Produtos', url: '/src/assets/images/product_kit_cuidado_1798592115548.jpg' },
  { label: 'Recepção', url: '/src/assets/images/hero_studio_reception_1798592113992.jpg' },
];

const CHART_COLORS = ['var(--brand-primary)', '#0D9488', '#D97706', '#2563EB', '#475569', '#059669'];

const STATUS_TEXT: Record<AppointmentStatus, string> = {
  confirmado: 'Confirmado',
  pendente: 'Pendente',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

interface AdminDashboardProps {
  onRequestAdminAuth: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onRequestAdminAuth }) => {
  const {
    businessConfig,
    services,
    appointments,
    blockedDays,
    session,
    firebaseUser,
    updateBusinessConfig,
    upsertService,
    deleteService,
    toggleServiceActive,
    addBlockedDay,
    removeBlockedDay,
    updateAppointmentStatus,
    toggleAppointmentPayment,
    markReminderSent,
    sendAllPendingReminders,
    deleteAppointment,
    loginWithGoogle,
    syncDemoToCloud,
    resetPrototypeData,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('visao');
  const [selectedDate, setSelectedDate] = useState<string>(() => toISODate(new Date()));
  const [blockReason, setBlockReason] = useState('');
  const [blockDate, setBlockDate] = useState(() => toISODate(new Date()));

  // Revenue filters
  const [monthFilter, setMonthFilter] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<string>('ativos');

  // Service form state
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [srvName, setSrvName] = useState('');
  const [srvKind, setSrvKind] = useState<ItemKind>('servico');
  const [srvCategory, setSrvCategory] = useState('Consultoria');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvDuration, setSrvDuration] = useState(60);
  const [srvPrice, setSrvPrice] = useState(200);
  const [srvImage, setSrvImage] = useState(IMAGE_PRESETS[0].url);
  const [srvActive, setSrvActive] = useState(true);

  // Business config draft
  const [cfgDraft, setCfgDraft] = useState<BusinessConfig>(businessConfig);

  React.useEffect(() => {
    setCfgDraft(businessConfig);
  }, [businessConfig]);

  // Derived metrics (Hooks declared before any early return)
  const monthlySeries = useMemo(() => {
    const map = new Map<string, { monthKey: string; label: string; recebido: number; previsto: number }>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      map.set(key, {
        monthKey: key,
        label: formatShortMonthBR(key),
        recebido: 0,
        previsto: 0,
      });
    }
    appointments.forEach((a) => {
      if (a.status === 'cancelado') return;
      const key = a.date.slice(0, 7);
      const bucket = map.get(key);
      if (!bucket) return;
      if (a.paymentStatus === 'pago') bucket.recebido += a.price;
      else bucket.previsto += a.price;
    });
    return Array.from(map.values());
  }, [appointments]);

  const byServiceSeries = useMemo(() => {
    const map = new Map<string, number>();
    appointments.forEach((a) => {
      if (a.status === 'cancelado') return;
      map.set(a.serviceName, (map.get(a.serviceName) || 0) + a.price);
    });
    return Array.from(map.entries())
      .map(([name, value]) => ({
        name: name.length > 22 ? `${name.slice(0, 22)}…` : name,
        fullName: name,
        value,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [appointments]);

  const filteredLedger = useMemo(() => {
    return appointments
      .filter((a) => {
        if (monthFilter !== 'todos' && !a.date.startsWith(monthFilter)) return false;
        if (statusFilter === 'ativos' && a.status === 'cancelado') return false;
        if (statusFilter === 'pago' && a.paymentStatus !== 'pago') return false;
        if (statusFilter === 'pendente' && (a.paymentStatus !== 'pendente' || a.status === 'cancelado')) return false;
        return true;
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  }, [appointments, monthFilter, statusFilter]);

  const ledgerSummary = useMemo(() => {
    let recebido = 0;
    let pendente = 0;
    let servicos = 0;
    let produtos = 0;
    let countValid = 0;

    filteredLedger.forEach((a) => {
      if (a.status === 'cancelado') return;
      countValid++;
      if (a.paymentStatus === 'pago') recebido += a.price;
      else pendente += a.price;
      if (a.itemKind === 'servico') servicos += a.price;
      else produtos += a.price;
    });

    const total = recebido + pendente;
    return {
      recebido,
      pendente,
      total,
      servicos,
      produtos,
      countValid,
      ticketMedio: countValid > 0 ? total / countValid : 0,
    };
  }, [filteredLedger]);

  const dayAppointments = useMemo(
    () =>
      appointments
        .filter((a) => a.date === selectedDate)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [appointments, selectedDate],
  );

  const pendingReminders = useMemo(
    () =>
      appointments
        .filter((a) => !a.reminderSent && (a.status === 'confirmado' || a.status === 'pendente'))
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    [appointments],
  );

  const currentMonthKey = toISODate(new Date()).slice(0, 7);
  const currentMonthStats = useMemo(() => {
    let recebido = 0;
    let previsto = 0;
    let confirmados = 0;
    appointments.forEach((a) => {
      if (!a.date.startsWith(currentMonthKey) || a.status === 'cancelado') return;
      if (a.paymentStatus === 'pago') recebido += a.price;
      else previsto += a.price;
      if (a.status === 'confirmado' || a.status === 'pendente') confirmados++;
    });
    return { recebido, previsto, total: recebido + previsto, confirmados };
  }, [appointments, currentMonthKey]);

  const monthOptions = useMemo(() => {
    const keys = new Set<string>();
    appointments.forEach((a) => keys.add(a.date.slice(0, 7)));
    return Array.from(keys).sort((a, b) => b.localeCompare(a));
  }, [appointments]);

  // Require Admin access
  if (!session || session.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 sm:px-6 pt-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-primary)]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl sm:text-3xl font-semibold text-slate-900">
            Área do Administrador
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Faça login ou cadastre-se como <strong>Administrador</strong> usando primeiro nome, último nome e senha de 4 dígitos para gerenciar faturamento, catálogo, horários e lembretes.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Acesso de teste: <strong className="text-slate-800">Admin Demo</strong> · senha{' '}
            <span className="font-mono font-semibold text-slate-900">1234</span>
          </p>
          <button
            type="button"
            onClick={onRequestAdminAuth}
            className="mt-6 min-h-[48px] rounded-lg bg-[var(--brand-primary)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--brand-secondary)] active:bg-[var(--brand-secondary)] btn-tactile"
          >
            Acessar painel administrativo
          </button>
        </div>
      </div>
    );
  }

  const openNewService = () => {
    setEditingServiceId(null);
    setSrvName('');
    setSrvKind('servico');
    setSrvCategory('Consultoria');
    setSrvDesc('');
    setSrvDuration(60);
    setSrvPrice(220);
    setSrvImage(IMAGE_PRESETS[0].url);
    setSrvActive(true);
    setShowServiceForm(true);
  };

  const openEditService = (item: ServiceItem) => {
    setEditingServiceId(item.id);
    setSrvName(item.name);
    setSrvKind(item.kind);
    setSrvCategory(item.category);
    setSrvDesc(item.description);
    setSrvDuration(item.durationMinutes);
    setSrvPrice(item.price);
    setSrvImage(item.imageUrl || IMAGE_PRESETS[0].url);
    setSrvActive(item.active);
    setShowServiceForm(true);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    await upsertService({
      id: editingServiceId || undefined,
      name: srvName,
      kind: srvKind,
      category: srvCategory,
      description: srvDesc,
      durationMinutes: srvKind === 'produto' ? 0 : srvDuration,
      price: srvPrice,
      imageUrl: srvImage,
      active: srvActive,
      order: editingServiceId
        ? services.find((s) => s.id === editingServiceId)?.order ?? services.length + 1
        : services.length + 1,
    });
    setShowServiceForm(false);
    setEditingServiceId(null);
  };

  const toggleWorkingDay = (day: number) => {
    setCfgDraft((prev) => {
      const exists = prev.workingDays.includes(day);
      const next = exists
        ? prev.workingDays.filter((d) => d !== day)
        : [...prev.workingDays, day].sort((a, b) => a - b);
      return { ...prev, workingDays: next };
    });
  };

  const handleDownloadManual = () => {
    try {
      generateAdminManualPDF(businessConfig, services.length);
      showToast('Manual PDF personalizado gerado com sucesso!');
    } catch (err) {
      console.error('Erro ao gerar PDF:', err);
      showToast('Não foi possível gerar o PDF neste navegador.', 'error');
    }
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'visao', label: 'Visão geral', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'agenda', label: 'Agenda', icon: <Calendar className="h-4 w-4" /> },
    { id: 'faturamento', label: 'Faturamento', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'catalogo', label: 'Catálogo', icon: <ShoppingBag className="h-4 w-4" /> },
    { id: 'lembretes', label: 'Lembretes', icon: <BellRing className="h-4 w-4" /> },
    { id: 'personalizar', label: 'Personalizar', icon: <Palette className="h-4 w-4" /> },
    { id: 'configuracoes', label: 'Configurações', icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-6 sm:pt-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-brand">
            Painel de gerenciamento · {session.fullName}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-slate-900">
            {businessConfig.name}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadManual}
            className="inline-flex items-center gap-1.5 min-h-[42px] rounded-lg border border-brand-soft bg-brand-soft px-4 py-2 text-xs font-semibold text-brand hover:opacity-90 btn-tactile whitespace-nowrap"
          >
            <FileText className="h-4 w-4" />
            Manual PDF
          </button>
          <button
            type="button"
            onClick={openNewService}
            className="inline-flex items-center gap-1.5 min-h-[42px] rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white btn-tactile whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Novo item
          </button>
          <button
            type="button"
            onClick={() => exportRevenueCSV(filteredLedger)}
            className="inline-flex items-center gap-1.5 min-h-[42px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 btn-tactile whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Exportar CSV
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 space-y-2">
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 min-h-[44px] rounded-lg px-3.5 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 btn-tactile ${
                  tab === item.id
                    ? 'bg-brand text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="pt-2 lg:pt-3 lg:border-t border-slate-200">
            <button
              type="button"
              onClick={handleDownloadManual}
              className="w-full inline-flex items-center justify-center lg:justify-start gap-2.5 min-h-[44px] rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-brand hover:bg-brand-soft btn-tactile whitespace-nowrap"
            >
              <FileText className="h-4 w-4 shrink-0" />
              <span>Baixar Manual PDF</span>
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-6 min-w-0">
          {/* OVERVIEW TAB */}
          {tab === 'visao' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Recebido no mês</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[var(--brand-primary)] tabular-nums">
                    {formatBRL(currentMonthStats.recebido)}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">A receber no mês</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
                    {formatBRL(currentMonthStats.previsto)}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Próximos marcados</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {currentMonthStats.confirmados}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Lembretes pendentes</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {pendingReminders.length}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="font-display text-lg font-semibold text-slate-900">
                    Evolução do faturamento (6 meses)
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('faturamento')}
                    className="text-xs font-semibold text-[var(--brand-primary)] hover:underline"
                  >
                    Ver relatório completo
                  </button>
                </div>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
                      <YAxis
                        tickFormatter={(v) => `R$${v}`}
                        tick={{ fontSize: 11, fill: '#475569' }}
                        width={64}
                      />
                      <Tooltip
                        formatter={(val) => formatBRL(Number(val) || 0)}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #E2E8F0',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="recebido" name="Recebido" fill={businessConfig.primaryColor} radius={[6, 6, 0, 0]} />
                      <Bar dataKey="previsto" name="Previsto" fill={businessConfig.accentColor} radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}

          {/* AGENDA TAB */}
          {tab === 'agenda' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-6">
                  <MonthlyCalendar
                    selectedDate={selectedDate}
                    onSelectDate={setSelectedDate}
                    config={businessConfig}
                    blockedDays={blockedDays}
                    appointments={appointments}
                    allowPastDates
                    showCounts
                  />
                </div>
                <div className="xl:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                  <h2 className="font-display text-lg font-semibold text-slate-900 capitalize">
                    {formatDateLongBR(selectedDate)}
                  </h2>

                  {dayAppointments.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6">
                      Nenhum atendimento registrado para este dia.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {dayAppointments.map((apt) => (
                        <div
                          key={apt.id}
                          className="rounded-xl border border-slate-200 bg-[#F8FAFB] p-4 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-mono text-sm font-semibold text-[var(--brand-primary)] tabular-nums">
                                {apt.time} · {formatBRL(apt.price)}
                              </p>
                              <p className="text-sm font-semibold text-slate-900">{apt.clientName}</p>
                              <p className="text-xs text-slate-600">{apt.serviceName}</p>
                              {apt.clientPhone && (
                                <p className="text-xs font-mono text-slate-500 tabular-nums">
                                  {apt.clientPhone}
                                </p>
                              )}
                            </div>
                            <span className="text-xs font-medium text-slate-700">
                              {STATUS_TEXT[apt.status]} · {apt.paymentStatus === 'pago' ? 'Pago' : 'A receber'}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/80">
                            {apt.status !== 'concluido' && (
                              <button
                                type="button"
                                onClick={() => updateAppointmentStatus(apt.id, 'concluido')}
                                className="rounded-md bg-[var(--brand-primary)] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--brand-secondary)] btn-tactile"
                              >
                                Concluir
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleAppointmentPayment(apt.id)}
                              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 btn-tactile"
                            >
                              {apt.paymentStatus === 'pago' ? 'Marcar pendente' : 'Marcar pago'}
                            </button>
                            {apt.status !== 'cancelado' && (
                              <button
                                type="button"
                                onClick={() => updateAppointmentStatus(apt.id, 'cancelado')}
                                className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 btn-tactile"
                              >
                                Cancelar
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => deleteAppointment(apt.id)}
                              className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 btn-tactile"
                            >
                              Excluir
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Holidays / Blocked dates */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Bloquear feriados ou folgas
                </h2>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="date"
                    value={blockDate}
                    onChange={(e) => setBlockDate(e.target.value)}
                    className="min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm text-slate-900"
                  />
                  <input
                    type="text"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder="Motivo (ex: Feriado, viagem, congresso)"
                    className="flex-1 min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!blockDate) return;
                      await addBlockedDay(blockDate, blockReason || 'Sem atendimento');
                      setBlockReason('');
                    }}
                    className="min-h-[42px] rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 btn-tactile whitespace-nowrap"
                  >
                    Bloquear data
                  </button>
                </div>

                {blockedDays.length > 0 && (
                  <div className="divide-y divide-slate-100">
                    {blockedDays.map((b) => (
                      <div key={b.id} className="flex items-center justify-between py-2.5 text-sm">
                        <span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {formatDateBR(b.date)}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span className="text-slate-600">{b.reason}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => removeBlockedDay(b.id)}
                          className="text-xs font-medium text-red-700 hover:underline"
                        >
                          Liberar
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* REVENUE TAB (Written + Graphical!) */}
          {tab === 'faturamento' && (
            <div className="space-y-6">
              {/* Written Executive Summary */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-semibold text-slate-900">
                    Resumo financeiro escrito
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={monthFilter}
                      onChange={(e) => setMonthFilter(e.target.value)}
                      className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
                    >
                      <option value="todos">Todos os meses</option>
                      {monthOptions.map((m) => (
                        <option key={m} value={m}>
                          {formatShortMonthBR(m)} / {m.slice(0, 4)}
                        </option>
                      ))}
                    </select>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
                    >
                      <option value="ativos">Sem cancelados</option>
                      <option value="pago">Somente pagos</option>
                      <option value="pendente">A receber</option>
                      <option value="todos">Todos</option>
                    </select>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  No recorte selecionado foram contabilizados{' '}
                  <strong className="font-mono tabular-nums">{ledgerSummary.countValid}</strong> atendimentos e vendas, somando faturamento bruto de{' '}
                  <strong className="font-mono text-slate-900 tabular-nums">{formatBRL(ledgerSummary.total)}</strong>. Desse total,{' '}
                  <strong className="font-mono text-[var(--brand-primary)] tabular-nums">{formatBRL(ledgerSummary.recebido)}</strong> já foram recebidos e{' '}
                  <strong className="font-mono text-amber-700 tabular-nums">{formatBRL(ledgerSummary.pendente)}</strong> seguem a receber. Ticket médio atual:{' '}
                  <strong className="font-mono text-slate-900 tabular-nums">{formatBRL(ledgerSummary.ticketMedio)}</strong> (Serviços:{' '}
                  <span className="font-mono tabular-nums">{formatBRL(ledgerSummary.servicos)}</span> · Produtos:{' '}
                  <span className="font-mono tabular-nums">{formatBRL(ledgerSummary.produtos)}</span>).
                </p>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500">Faturamento total</p>
                    <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                      {formatBRL(ledgerSummary.total)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Recebido em caixa</p>
                    <p className="mt-1 font-mono text-xl font-semibold text-[var(--brand-primary)] tabular-nums">
                      {formatBRL(ledgerSummary.recebido)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">A receber</p>
                    <p className="mt-1 font-mono text-xl font-semibold text-amber-700 tabular-nums">
                      {formatBRL(ledgerSummary.pendente)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Ticket médio</p>
                    <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                      {formatBRL(ledgerSummary.ticketMedio)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Graphical Revenue Charts */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="font-display text-base font-semibold text-slate-900 mb-3">
                    Recebido vs previsto por mês
                  </h3>
                  <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlySeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
                        <YAxis tickFormatter={(v) => `R$${v}`} tick={{ fontSize: 11, fill: '#475569' }} width={64} />
                        <Tooltip formatter={(v) => formatBRL(Number(v) || 0)} />
                        <Bar dataKey="recebido" name="Recebido" fill={businessConfig.primaryColor} radius={[6, 6, 0, 0]} />
                        <Bar dataKey="previsto" name="Previsto" fill={businessConfig.accentColor} radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="font-display text-base font-semibold text-slate-900 mb-3">
                    Receita por serviço e produto
                  </h3>
                  <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={byServiceSeries}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={82}
                          innerRadius={44}
                          paddingAngle={2}
                        >
                          {byServiceSeries.map((entry, index) => (
                            <Cell key={entry.fullName} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => formatBRL(Number(v) || 0)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600">
                    {byServiceSeries.map((entry, index) => (
                      <div key={entry.fullName} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 truncate">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-sm"
                            style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                          />
                          <span className="truncate">{entry.fullName}</span>
                        </span>
                        <span className="font-mono tabular-nums text-slate-900 shrink-0">
                          {formatBRL(entry.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Detailed Ledger Table */}
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F8FAFB] border-b border-slate-200 text-xs font-medium text-slate-600">
                      <tr>
                        <th className="px-4 py-3">Data</th>
                        <th className="px-4 py-3">Cliente</th>
                        <th className="px-4 py-3">Serviço / Produto</th>
                        <th className="px-4 py-3">Pagamento</th>
                        <th className="px-4 py-3 text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredLedger.map((a) => (
                        <tr key={a.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                            {formatDateBR(a.date)} · {a.time}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900">{a.clientName}</td>
                          <td className="px-4 py-3 text-slate-600">{a.serviceName}</td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => toggleAppointmentPayment(a.id)}
                              className={`text-xs font-semibold hover:underline ${
                                a.paymentStatus === 'pago' ? 'text-[var(--brand-primary)]' : 'text-amber-700'
                              }`}
                            >
                              {a.paymentStatus === 'pago' ? 'Pago' : 'Pendente'}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                            {formatBRL(a.price)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* CATALOG CRUD TAB */}
          {tab === 'catalogo' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-xl font-semibold text-slate-900">
                  Serviços e produtos ({services.length})
                </h2>
                <button
                  type="button"
                  onClick={openNewService}
                  className="inline-flex items-center gap-1.5 min-h-[42px] rounded-lg bg-[var(--brand-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-secondary)] btn-tactile"
                >
                  <Plus className="h-4 w-4" />
                  Adicionar item
                </button>
              </div>

              {showServiceForm && (
                <form
                  onSubmit={handleSaveService}
                  className="rounded-2xl border border-[var(--brand-soft-border)] bg-white p-5 sm:p-6 space-y-4"
                >
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    {editingServiceId ? 'Editar item do catálogo' : 'Cadastrar serviço ou produto'}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Nome</label>
                      <input
                        type="text"
                        required
                        value={srvName}
                        onChange={(e) => setSrvName(e.target.value)}
                        className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Tipo</label>
                      <select
                        value={srvKind}
                        onChange={(e) => setSrvKind(e.target.value as ItemKind)}
                        className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 text-sm"
                      >
                        <option value="servico">Serviço (com hora marcada)</option>
                        <option value="produto">Produto (retirada / venda)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Categoria</label>
                      <input
                        type="text"
                        required
                        value={srvCategory}
                        onChange={(e) => setSrvCategory(e.target.value)}
                        className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Preço (R$)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          value={srvPrice}
                          onChange={(e) => setSrvPrice(Number(e.target.value))}
                          className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 font-mono text-sm tabular-nums"
                        />
                      </div>
                      {srvKind === 'servico' && (
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Duração (min)
                          </label>
                          <input
                            type="number"
                            min="15"
                            step="15"
                            required
                            value={srvDuration}
                            onChange={(e) => setSrvDuration(Number(e.target.value))}
                            className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 font-mono text-sm tabular-nums"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Descrição</label>
                    <textarea
                      rows={2}
                      value={srvDesc}
                      onChange={(e) => setSrvDesc(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Imagem do card
                    </label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {IMAGE_PRESETS.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => setSrvImage(p.url)}
                          className={`rounded-md border px-3 py-1.5 text-xs font-medium btn-tactile ${
                            srvImage === p.url
                              ? 'border-[var(--brand-primary)] bg-[var(--brand-soft)] text-[var(--brand-primary)]'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={srvImage}
                      onChange={(e) => setSrvImage(e.target.value)}
                      placeholder="URL da imagem ou selecione acima"
                      className="w-full min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs text-slate-700"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowServiceForm(false)}
                      className="min-h-[42px] rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 min-h-[42px] rounded-lg bg-[var(--brand-primary)] px-5 text-xs font-semibold text-white hover:bg-[var(--brand-secondary)] btn-tactile"
                    >
                      <Save className="h-4 w-4" />
                      Salvar item
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {services.map((item) => (
                  <div
                    key={item.id}
                    className={`flex gap-4 rounded-2xl border p-4 bg-white ${
                      item.active ? 'border-slate-200' : 'border-slate-200 opacity-65'
                    }`}
                  >
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                      <SafeImage src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-xs text-slate-500">
                          {item.kind === 'produto' ? 'Produto' : `${item.durationMinutes} min`} ·{' '}
                          {item.category} · {item.active ? 'Visível' : 'Oculto'}
                        </p>
                        <h3 className="font-semibold text-slate-900 truncate">{item.name}</h3>
                        <p className="font-mono text-sm font-semibold text-[var(--brand-primary)] tabular-nums">
                          {formatBRL(item.price)}
                        </p>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openEditService(item)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-[var(--brand-primary)]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleServiceActive(item.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-amber-700"
                        >
                          {item.active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          {item.active ? 'Ocultar' : 'Ativar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteService(item.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-800"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remover
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REMINDERS DISPATCH TAB */}
          {tab === 'lembretes' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-slate-900">
                    Central de lembretes automáticos
                  </h2>
                  <p className="text-sm text-slate-600">
                    Regra atual: {businessConfig.reminderHoursBefore} horas antes do atendimento.
                  </p>
                </div>
                {pendingReminders.length > 0 && (
                  <button
                    type="button"
                    onClick={() => sendAllPendingReminders()}
                    className="inline-flex items-center justify-center gap-2 min-h-[42px] rounded-lg bg-[var(--brand-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-secondary)] btn-tactile whitespace-nowrap"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Disparar pendentes ({pendingReminders.length})
                  </button>
                )}
              </div>

              {pendingReminders.length === 0 ? (
                <div className="rounded-xl bg-[var(--brand-soft)] border border-[var(--brand-soft-border)] p-6 text-sm text-[var(--brand-primary)] flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0" />
                  Todos os clientes com horários futuros já receberam lembrete.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pendingReminders.map((apt) => (
                    <div
                      key={apt.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4"
                    >
                      <div>
                        <p className="font-medium text-slate-900">{apt.clientName}</p>
                        <p className="text-xs text-slate-600">
                          {apt.serviceName} · <span className="font-mono tabular-nums">{formatDateBR(apt.date)} {apt.time}</span> ·{' '}
                          <span className="font-mono tabular-nums">{apt.clientPhone}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => markReminderSent(apt.id)}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[38px] rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] btn-tactile whitespace-nowrap"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Enviar agora
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PERSONALIZAR (WHITE-LABEL BRANDING) TAB */}
          {tab === 'personalizar' && <BrandingPanel />}

          {/* BUSINESS SETTINGS TAB */}
          {tab === 'configuracoes' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await updateBusinessConfig(cfgDraft);
              }}
              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6"
            >
              <div>
                <h2 className="font-display text-xl font-semibold text-slate-900">
                  Configurações do estabelecimento
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Personalize todos os dados públicos, horários, intervalo de agenda e lembretes.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Nome da marca / estúdio</label>
                  <input
                    type="text"
                    required
                    value={cfgDraft.name}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, name: e.target.value })}
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Profissional responsável</label>
                  <input
                    type="text"
                    value={cfgDraft.professionalName}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, professionalName: e.target.value })}
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Frase de apresentação</label>
                  <input
                    type="text"
                    value={cfgDraft.tagline}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, tagline: e.target.value })}
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Especialidade / Ramo</label>
                  <input
                    type="text"
                    value={cfgDraft.specialty}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, specialty: e.target.value })}
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Instagram</label>
                  <input
                    type="text"
                    value={cfgDraft.instagram}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, instagram: e.target.value })}
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Endereço completo</label>
                  <input
                    type="text"
                    value={cfgDraft.address}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, address: e.target.value })}
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Cidade / Estado</label>
                  <input
                    type="text"
                    value={cfgDraft.city}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, city: e.target.value })}
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Telefone principal</label>
                  <input
                    type="text"
                    value={cfgDraft.phone}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, phone: e.target.value })}
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Telefone secundário</label>
                  <input
                    type="text"
                    value={cfgDraft.secondaryPhone}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, secondaryPhone: e.target.value })}
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">E-mail de contato</label>
                  <input
                    type="email"
                    value={cfgDraft.email}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, email: e.target.value })}
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-4">
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  Horários e regras de agendamento
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Abertura</label>
                    <input
                      type="time"
                      value={cfgDraft.openTime}
                      onChange={(e) => setCfgDraft({ ...cfgDraft, openTime: e.target.value })}
                      className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Fechamento</label>
                    <input
                      type="time"
                      value={cfgDraft.closeTime}
                      onChange={(e) => setCfgDraft({ ...cfgDraft, closeTime: e.target.value })}
                      className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Início pausa</label>
                    <input
                      type="time"
                      value={cfgDraft.lunchStart}
                      onChange={(e) => setCfgDraft({ ...cfgDraft, lunchStart: e.target.value })}
                      className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Fim pausa</label>
                    <input
                      type="time"
                      value={cfgDraft.lunchEnd}
                      onChange={(e) => setCfgDraft({ ...cfgDraft, lunchEnd: e.target.value })}
                      className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 font-mono text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Intervalo entre horários (minutos)
                    </label>
                    <select
                      value={cfgDraft.slotIntervalMinutes}
                      onChange={(e) =>
                        setCfgDraft({ ...cfgDraft, slotIntervalMinutes: Number(e.target.value) })
                      }
                      className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value={15}>A cada 15 min</option>
                      <option value={30}>A cada 30 min</option>
                      <option value={45}>A cada 45 min</option>
                      <option value={60}>A cada 60 min</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Lembrete automático (horas antes)
                    </label>
                    <select
                      value={cfgDraft.reminderHoursBefore}
                      onChange={(e) =>
                        setCfgDraft({ ...cfgDraft, reminderHoursBefore: Number(e.target.value) })
                      }
                      className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value={2}>2 horas antes</option>
                      <option value={6}>6 horas antes</option>
                      <option value={12}>12 horas antes</option>
                      <option value={24}>24 horas antes</option>
                      <option value={48}>48 horas antes</option>
                    </select>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-2">
                    Dias de atendimento
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {[0, 1, 2, 3, 4, 5, 6].map((d) => {
                      const active = cfgDraft.workingDays.includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => toggleWorkingDay(d)}
                          className={`min-h-[40px] min-w-[56px] rounded-lg border px-3 text-xs font-semibold btn-tactile ${
                            active
                              ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {getDayNameShort(d)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Antecedência mínima (horas)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={168}
                      value={cfgDraft.minAdvanceHours}
                      onChange={(e) =>
                        setCfgDraft({ ...cfgDraft, minAdvanceHours: Number(e.target.value) })
                      }
                      className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 font-mono text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Agenda aberta até (dias)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={cfgDraft.maxAdvanceDays}
                      onChange={(e) =>
                        setCfgDraft({ ...cfgDraft, maxAdvanceDays: Number(e.target.value) })
                      }
                      className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 font-mono text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Prazo cancelamento (horas)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={168}
                      value={cfgDraft.cancellationHours}
                      onChange={(e) =>
                        setCfgDraft({ ...cfgDraft, cancellationHours: Number(e.target.value) })
                      }
                      className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 font-mono text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Observação de horários (exibida na capa)
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={cfgDraft.businessHoursNote}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, businessHoursNote: e.target.value })}
                    className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Política de cancelamento
                  </label>
                  <textarea
                    rows={3}
                    value={cfgDraft.cancellationPolicy}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, cancellationPolicy: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <div className="flex flex-wrap gap-2">
                  {firebaseUser ? (
                    <button
                      type="button"
                      onClick={() => syncDemoToCloud()}
                      className="inline-flex items-center gap-1.5 min-h-[42px] rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 btn-tactile"
                    >
                      <CloudUpload className="h-4 w-4 text-[var(--brand-primary)]" />
                      Sincronizar com Firestore
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => loginWithGoogle()}
                      className="inline-flex items-center gap-1.5 min-h-[42px] rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 btn-tactile"
                    >
                      <CloudUpload className="h-4 w-4 text-[var(--brand-primary)]" />
                      Conectar Google p/ nuvem
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => resetPrototypeData()}
                    className="inline-flex items-center gap-1.5 min-h-[42px] rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 btn-tactile"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restaurar exemplos
                  </button>
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 min-h-[44px] rounded-lg bg-[var(--brand-primary)] px-6 text-sm font-semibold text-white hover:bg-[var(--brand-secondary)] active:bg-[var(--brand-secondary)] btn-tactile"
                >
                  <Save className="h-4 w-4" />
                  Salvar configurações
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
