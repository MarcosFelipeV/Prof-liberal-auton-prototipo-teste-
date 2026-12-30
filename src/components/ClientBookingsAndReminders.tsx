import React, { useMemo, useState } from 'react';
import { Bell, BellRing, Calendar, CalendarPlus, Check, Clock, LogIn, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  downloadICSReminder,
  formatBRL,
  formatDateBR,
  formatDateLongBR,
  isUpcomingWithin,
} from '../lib/utils';

interface Props {
  onOpenAuth: () => void;
  onStartBooking: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  confirmado: 'Confirmado',
  pendente: 'Pendente',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

export const RemindersView: React.FC<Props> = ({ onStartBooking }) => {
  const { appointments, businessConfig, session, showToast } = useApp();
  const [notifStatus, setNotifStatus] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  );

  const upcoming = useMemo(() => {
    const base = appointments
      .filter((a) => isUpcomingWithin(a, Math.max(48, businessConfig.reminderHoursBefore * 3)))
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
    if (session && session.role === 'cliente') {
      return base.filter((a) => a.userKey === session.userKey);
    }
    return base;
  }, [appointments, businessConfig.reminderHoursBefore, session]);

  const enableBrowserNotifications = async () => {
    if (typeof Notification === 'undefined') {
      showToast('Este navegador não suporta alertas push. Use o botão Salvar no calendário.', 'info');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
    if (perm === 'granted') {
      showToast('Alertas ativados neste aparelho!');
      new Notification(`Lembretes ${businessConfig.name}`, {
        body: `Você será avisado ${businessConfig.reminderHoursBefore}h antes dos seus horários.`,
      });
    } else {
      showToast('Permissão de alerta não concedida.', 'info');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 pt-8 sm:pt-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-slate-900">
            Lembretes automáticos
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Alertas configurados para disparar{' '}
            <span className="font-mono font-semibold text-slate-900">
              {businessConfig.reminderHoursBefore}h
            </span>{' '}
            antes de cada compromisso.
          </p>
        </div>

        <button
          type="button"
          onClick={enableBrowserNotifications}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-lg bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-secondary)] active:bg-[var(--brand-secondary)] btn-tactile whitespace-nowrap shrink-0"
        >
          {notifStatus === 'granted' ? (
            <>
              <Check className="h-4 w-4" />
              Alertas ativos
            </>
          ) : (
            <>
              <Bell className="h-4 w-4" />
              Ativar alertas no aparelho
            </>
          )}
        </button>
      </div>

      {upcoming.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <BellRing className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm text-slate-600">
            Nenhum compromisso próximo com lembrete pendente no momento.
          </p>
          <button
            type="button"
            onClick={onStartBooking}
            className="mt-5 rounded-lg bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-secondary)] btn-tactile"
          >
            Agendar novo horário
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {upcoming.map((apt) => (
            <div
              key={apt.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 hover:border-[var(--brand-soft-border)] transition-colors"
            >
              <div className="space-y-1">
                <p className="text-xs text-slate-500">
                  {apt.reminderSent ? 'Lembrete enviado' : 'Lembrete programado'}
                  <span aria-hidden="true"> · </span>
                  <span className="capitalize">{formatDateLongBR(apt.date)}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono font-semibold text-slate-800 tabular-nums">{apt.time}</span>
                </p>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  {apt.serviceName}
                </h3>
                <p className="text-xs text-slate-600">
                  {apt.clientName}
                  <span aria-hidden="true"> · </span>
                  {STATUS_LABELS[apt.status] || apt.status}
                </p>
              </div>

              <button
                type="button"
                onClick={() => downloadICSReminder(apt, businessConfig)}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] rounded-lg border border-slate-200 bg-[#F8FAFB] px-4 py-2 text-xs font-semibold text-slate-800 hover:border-[var(--brand-primary)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-primary)] btn-tactile whitespace-nowrap shrink-0"
              >
                <CalendarPlus className="h-4 w-4" />
                Salvar no calendário
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const MyBookingsView: React.FC<Props> = ({ onOpenAuth, onStartBooking }) => {
  const { appointments, businessConfig, session, updateAppointmentStatus } = useApp();

  const myList = useMemo(() => {
    if (!session) return [];
    const list =
      session.role === 'admin'
        ? appointments
        : appointments.filter((a) => a.userKey === session.userKey);
    return [...list].sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  }, [appointments, session]);

  if (!session) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 pt-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 text-center">
          <Calendar className="mx-auto h-10 w-10 text-[var(--brand-primary)]" />
          <h1 className="mt-4 font-display text-2xl sm:text-3xl font-semibold text-slate-900">
            Consulte seus horários
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Entre rapidamente informando apenas seu primeiro nome, último nome e sua senha livre de 4 dígitos para acompanhar reservas, lembretes ou cancelar um horário.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 min-h-[48px] rounded-lg bg-[var(--brand-primary)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--brand-secondary)] active:bg-[var(--brand-secondary)] btn-tactile"
            >
              <LogIn className="h-4 w-4" />
              Entrar ou cadastrar
            </button>
            <button
              type="button"
              onClick={onStartBooking}
              className="inline-flex items-center gap-2 min-h-[48px] rounded-lg border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 btn-tactile"
            >
              Agendar sem login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 pt-8 sm:pt-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-slate-900">
            {session.role === 'admin' ? 'Agenda completa recente' : 'Meus agendamentos'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Conectado como <strong className="text-slate-900">{session.fullName}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={onStartBooking}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-lg bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-secondary)] active:bg-[var(--brand-secondary)] btn-tactile whitespace-nowrap"
        >
          Novo agendamento
        </button>
      </div>

      {myList.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Clock className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-3 text-sm text-slate-600">
            Você ainda não possui agendamentos registrados nesta conta.
          </p>
          <button
            type="button"
            onClick={onStartBooking}
            className="mt-5 rounded-lg bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-secondary)] btn-tactile"
          >
            Agendar meu primeiro horário
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {myList.map((apt) => (
            <div
              key={apt.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div>
                <p className="text-xs text-slate-500">
                  <span className="font-mono tabular-nums">{formatDateBR(apt.date)}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">{apt.time}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-medium text-slate-700">{STATUS_LABELS[apt.status]}</span>
                </p>
                <h3 className="mt-1 font-display text-lg font-semibold text-slate-900">
                  {apt.serviceName}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {apt.clientName}
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono font-semibold text-[var(--brand-primary)] tabular-nums">
                    {formatBRL(apt.price)}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{apt.paymentStatus === 'pago' ? 'Pago' : 'Pagamento no local'}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {apt.status !== 'cancelado' && apt.status !== 'concluido' && (
                  <>
                    <button
                      type="button"
                      onClick={() => downloadICSReminder(apt, businessConfig)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] btn-tactile"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Lembrete
                    </button>
                    <button
                      type="button"
                      onClick={() => updateAppointmentStatus(apt.id, 'cancelado')}
                      className="inline-flex items-center gap-1.5 min-h-[40px] rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 btn-tactile"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Cancelar
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
