import React, { useEffect, useMemo, useState } from 'react';
import { BellRing, CalendarPlus, CheckCircle2, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  downloadICSReminder,
  formatBRL,
  formatDateLongBR,
  generateAvailableSlots,
  toISODate,
} from '../lib/utils';
import { Appointment, ServiceItem } from '../types';
import { MonthlyCalendar } from './MonthlyCalendar';
import { SafeImage } from './SafeImage';

interface BookingViewProps {
  preselectedServiceId?: string | null;
  onGoToMyBookings: () => void;
}

export const BookingView: React.FC<BookingViewProps> = ({
  preselectedServiceId,
  onGoToMyBookings,
}) => {
  const { businessConfig, services, appointments, blockedDays, session, createAppointment } = useApp();

  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);
  const initialService =
    activeServices.find((s) => s.id === preselectedServiceId) || activeServices[0] || null;

  const [selectedServiceId, setSelectedServiceId] = useState<string>(initialService?.id || '');
  const [selectedDate, setSelectedDate] = useState<string>(() => toISODate(new Date()));
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [clientName, setClientName] = useState<string>(session?.fullName || '');
  const [clientPhone, setClientPhone] = useState<string>(session?.phone || '');
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<Appointment | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (preselectedServiceId && activeServices.some((s) => s.id === preselectedServiceId)) {
      setSelectedServiceId(preselectedServiceId);
      setSelectedTime('');
    }
  }, [preselectedServiceId, activeServices]);

  useEffect(() => {
    if (session) {
      setClientName((prev) => prev || session.fullName);
      setClientPhone((prev) => prev || session.phone || '');
    }
  }, [session]);

  const selectedService: ServiceItem | null = useMemo(
    () => activeServices.find((s) => s.id === selectedServiceId) || activeServices[0] || null,
    [activeServices, selectedServiceId],
  );

  const slots = useMemo(() => {
    if (!selectedService) return [];
    return generateAvailableSlots(
      selectedDate,
      selectedService.kind === 'produto' ? 30 : selectedService.durationMinutes,
      businessConfig,
      appointments,
      blockedDays,
    );
  }, [appointments, blockedDays, businessConfig, selectedDate, selectedService]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedService) {
      setError('Selecione um serviço ou produto.');
      return;
    }
    if (!selectedTime) {
      setError('Escolha um horário disponível no calendário.');
      return;
    }
    if (clientName.trim().length < 3) {
      setError('Informe seu nome completo.');
      return;
    }

    setSubmitting(true);
    try {
      const apt = await createAppointment({
        clientName,
        clientPhone,
        service: selectedService,
        date: selectedDate,
        time: selectedTime,
        notes,
      });
      setConfirmed(apt);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 pt-10">
        <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand-primary)]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-4 font-display text-2xl sm:text-3xl font-semibold text-slate-900">
            {confirmed.itemKind === 'produto' ? 'Reserva confirmada' : 'Horário confirmado'}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Seu atendimento foi registrado na agenda de {businessConfig.name}. Um lembrete automático será enviado {businessConfig.reminderHoursBefore}h antes.
          </p>

          <div className="mt-6 rounded-xl bg-[#F8FAFB] border border-slate-200 p-5 text-left space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Item</span>
              <span className="font-semibold text-slate-900 text-right">{confirmed.serviceName}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Data</span>
              <span className="font-medium text-slate-900 capitalize">{formatDateLongBR(confirmed.date)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Horário</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">{confirmed.time}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Cliente</span>
              <span className="font-medium text-slate-900">{confirmed.clientName}</span>
            </div>
            <div className="flex justify-between gap-4 pt-2 border-t border-slate-200">
              <span className="text-slate-500">Valor</span>
              <span className="font-mono font-semibold text-[var(--brand-primary)] tabular-nums">
                {formatBRL(confirmed.price)}
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => downloadICSReminder(confirmed, businessConfig)}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] rounded-lg bg-[var(--brand-primary)] px-5 py-3 text-sm font-semibold text-white hover:bg-[var(--brand-secondary)] active:bg-[var(--brand-secondary)] btn-tactile"
            >
              <CalendarPlus className="h-4 w-4" />
              Salvar no meu calendário
            </button>
            <button
              type="button"
              onClick={onGoToMyBookings}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:bg-slate-100 btn-tactile"
            >
              Ver meus agendamentos
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmed(null);
              setSelectedTime('');
              setNotes('');
            }}
            className="mt-4 text-xs font-medium text-[var(--brand-primary)] hover:underline"
          >
            Fazer outro agendamento
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 sm:pt-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900">
          Agendar online
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600">
          Escolha o serviço ou produto, selecione a melhor data no calendário mensal e confirme seu horário em segundos.
        </p>
      </div>

      <form onSubmit={handleConfirm} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-8">
          {/* Step 1: Select Service / Product */}
          <section>
            <h2 className="font-display text-xl font-semibold text-slate-900 mb-3">
              01. Escolha o serviço ou produto
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeServices.map((item) => {
                const isSelected = selectedService?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedServiceId(item.id);
                      setSelectedTime('');
                    }}
                    className={`group flex items-center gap-3 rounded-xl border p-3 text-left btn-tactile ${
                      isSelected
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-soft)] shadow-sm'
                        : 'border-slate-200 bg-white hover:border-[var(--brand-soft-border)] hover:bg-slate-50'
                    }`}
                  >
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover img-zoom"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 line-clamp-1">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.kind === 'produto' ? 'Retirada' : `${item.durationMinutes} min`}
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono font-semibold text-[var(--brand-primary)] tabular-nums">
                          {formatBRL(item.price)}
                        </span>
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Monthly Calendar */}
          <section>
            <h2 className="font-display text-xl font-semibold text-slate-900 mb-3">
              02. Selecione a data
            </h2>
            <MonthlyCalendar
              selectedDate={selectedDate}
              onSelectDate={(iso) => {
                setSelectedDate(iso);
                setSelectedTime('');
              }}
              config={businessConfig}
              blockedDays={blockedDays}
              appointments={appointments}
            />
          </section>

          {/* Step 3: Available Time Slots */}
          <section>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                03. Horários disponíveis
              </h2>
              <span className="text-xs text-slate-500 capitalize">
                {formatDateLongBR(selectedDate)}
              </span>
            </div>

            {slots.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                Não há atendimento nesta data. Selecione outro dia útil no calendário acima.
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                {slots.map((slot) => {
                  const isPicked = selectedTime === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setSelectedTime(slot.time)}
                      className={`min-h-[46px] rounded-lg border font-mono text-sm tabular-nums btn-tactile ${
                        isPicked
                          ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white font-semibold shadow-sm'
                          : slot.available
                            ? 'border-slate-200 bg-white text-slate-800 hover:border-[var(--brand-primary)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-primary)] active:bg-[var(--brand-soft)]'
                            : 'border-slate-100 bg-slate-50 text-slate-300 line-through cursor-not-allowed'
                      }`}
                    >
                      {slot.time}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Summary & Client Info */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              04. Seus dados e confirmação
            </h2>
            <p className="mt-1 text-xs text-slate-500 flex items-center gap-1.5">
              <BellRing className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
              Lembrete automático programado para {businessConfig.reminderHoursBefore}h antes.
            </p>
          </div>

          <div className="rounded-xl bg-[#F8FAFB] p-4 border border-slate-200/80 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Serviço / Produto</span>
              <span className="font-semibold text-slate-900 text-right line-clamp-1">
                {selectedService?.name || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Data</span>
              <span className="font-medium text-slate-900 capitalize">
                {formatDateLongBR(selectedDate)}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Horário</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                {selectedTime || 'Selecione um horário'}
              </span>
            </div>
            <div className="flex justify-between gap-3 pt-2 border-t border-slate-200">
              <span className="text-slate-600 font-medium">Total estimado</span>
              <span className="font-mono text-lg font-semibold text-[var(--brand-primary)] tabular-nums">
                {formatBRL(selectedService?.price || 0)}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="bk-name" className="block text-xs font-medium text-slate-700 mb-1">
                Seu nome completo
              </label>
              <input
                id="bk-name"
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Nome e sobrenome"
                className="w-full min-h-[44px] rounded-lg border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="bk-phone" className="block text-xs font-medium text-slate-700 mb-1">
                Telefone para lembrete
              </label>
              <input
                id="bk-phone"
                type="tel"
                required
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="(11) 99999-0000"
                className="w-full min-h-[44px] rounded-lg border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="bk-notes" className="block text-xs font-medium text-slate-700 mb-1">
                Observações (opcional)
              </label>
              <textarea
                id="bk-notes"
                rows={2}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Alguma preferência ou dúvida antes do atendimento?"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[50px] rounded-lg bg-[var(--brand-primary)] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[var(--brand-secondary)] active:bg-[var(--brand-secondary)] disabled:opacity-60 shadow-sm btn-tactile"
          >
            {submitting ? 'Confirmando...' : 'Confirmar agendamento'}
          </button>
        </aside>
      </form>
    </div>
  );
};
