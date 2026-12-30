import { Appointment, BlockedDay, BusinessConfig } from '../types';

export const ADMIN_EMAIL = '1mfvbf@gmail.com';

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function formatDateBR(iso: string): string {
  const dt = parseISODate(iso);
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(dt);
}

export function formatDateLongBR(iso: string): string {
  const dt = parseISODate(iso);
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(dt);
}

export function formatMonthYearBR(year: number, monthIndex: number): string {
  const dt = new Date(year, monthIndex, 1);
  const text = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(dt);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatShortMonthBR(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, 1);
  const label = new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(dt);
  return label.replace('.', '').toUpperCase();
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function generateAvailableSlots(
  dateISO: string,
  serviceDuration: number,
  config: BusinessConfig,
  appointments: Appointment[],
  blockedDays: BlockedDay[],
): { time: string; available: boolean; reason?: string }[] {
  const dt = parseISODate(dateISO);
  const dayOfWeek = dt.getDay();

  if (!config.workingDays.includes(dayOfWeek)) {
    return [];
  }
  if (blockedDays.some((b) => b.date === dateISO)) {
    return [];
  }

  const openMin = timeToMinutes(config.openTime);
  const closeMin = timeToMinutes(config.closeTime);
  const interval = Math.max(15, config.slotIntervalMinutes || 30);
  const lunchStart = config.lunchStart ? timeToMinutes(config.lunchStart) : -1;
  const lunchEnd = config.lunchEnd ? timeToMinutes(config.lunchEnd) : -1;
  const dur = Math.max(interval, serviceDuration || interval);

  const now = new Date();
  const todayISO = toISODate(now);
  const currentMin = now.getHours() * 60 + now.getMinutes();
  const minAdvMin = Math.max(0, Number(config.minAdvanceHours) || 0) * 60;
  const maxAdvDays = Math.max(1, Number(config.maxAdvanceDays) || 90);
  const diffDays = Math.round((dt.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0).getTime()) / (1000 * 60 * 60 * 24));

  const busyIntervals = appointments
    .filter((a) => a.date === dateISO && a.status !== 'cancelado' && a.itemKind === 'servico')
    .map((a) => {
      const start = timeToMinutes(a.time);
      return { start, end: start + Math.max(15, a.durationMinutes || interval) };
    });

  const slots: { time: string; available: boolean; reason?: string }[] = [];

  if (diffDays > maxAdvDays) {
    return [];
  }

  for (let start = openMin; start + dur <= closeMin; start += interval) {
    const end = start + dur;
    const time = minutesToTime(start);

    if (lunchStart >= 0 && lunchEnd > lunchStart && start < lunchEnd && end > lunchStart) {
      continue;
    }

    if (dateISO < todayISO) {
      slots.push({ time, available: false, reason: 'passado' });
      continue;
    }

    if (dateISO === todayISO && start <= currentMin + Math.max(15, minAdvMin)) {
      slots.push({ time, available: false, reason: 'passado' });
      continue;
    }

    const slotDateTime = new Date(
      dt.getFullYear(),
      dt.getMonth(),
      dt.getDate(),
      Math.floor(start / 60),
      start % 60,
      0,
    ).getTime();
    if (minAdvMin > 0 && slotDateTime < now.getTime() + minAdvMin * 60000) {
      slots.push({ time, available: false, reason: 'antecedencia' });
      continue;
    }

    const conflict = busyIntervals.some((b) => start < b.end && end > b.start);
    slots.push({
      time,
      available: !conflict,
      reason: conflict ? 'ocupado' : undefined,
    });
  }

  return slots;
}

export function normalizeUserKey(firstName: string, lastName: string): string {
  const clean = `${firstName.trim()} ${lastName.trim()}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return clean.slice(0, 80);
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

export function randomSalt(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${pin}:horanobre-v1`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function getDayNameShort(dayIndex: number): string {
  return ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][dayIndex] || '';
}

export function getDayNameFull(dayIndex: number): string {
  return ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][dayIndex] || '';
}

export function downloadICSReminder(appointment: Appointment, business: BusinessConfig): void {
  const [y, m, d] = appointment.date.split('-').map(Number);
  const [hh, mm] = appointment.time.split(':').map(Number);
  const start = new Date(y, m - 1, d, hh, mm, 0);
  const end = new Date(start.getTime() + Math.max(30, appointment.durationMinutes) * 60000);

  const fmt = (dt: Date) =>
    `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}T${String(dt.getHours()).padStart(2, '0')}${String(dt.getMinutes()).padStart(2, '0')}00`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HoraNobre//Agenda//PT-BR',
    'BEGIN:VEVENT',
    `UID:${appointment.id}@horanobre`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${appointment.serviceName} — ${business.name}`,
    `LOCATION:${business.address}, ${business.city}`,
    `DESCRIPTION:Atendimento agendado via ${business.name}. Valor: ${formatBRL(appointment.price)}. Tel: ${business.phone}`,
    'BEGIN:VALARM',
    `TRIGGER:-PT${Math.max(1, business.reminderHoursBefore)}H`,
    'ACTION:DISPLAY',
    `DESCRIPTION:Lembrete: ${appointment.serviceName} em ${business.name}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `agendamento-${appointment.date}-${appointment.time.replace(':', '')}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportRevenueCSV(appointments: Appointment[]): void {
  const header = ['Data', 'Horário', 'Cliente', 'Telefone', 'Item', 'Tipo', 'Status', 'Pagamento', 'Valor (BRL)'];
  const rows = appointments.map((a) => [
    formatDateBR(a.date),
    a.time,
    `"${a.clientName.replace(/"/g, '""')}"`,
    `"${a.clientPhone.replace(/"/g, '""')}"`,
    `"${a.serviceName.replace(/"/g, '""')}"`,
    a.itemKind === 'servico' ? 'Serviço' : 'Produto',
    a.status,
    a.paymentStatus,
    a.price.toFixed(2).replace('.', ','),
  ]);
  const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `faturamento-horanobre-${toISODate(new Date())}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function isUpcomingWithin(appointment: Appointment, hoursWindow: number): boolean {
  if (appointment.status === 'cancelado' || appointment.status === 'concluido') return false;
  const [y, m, d] = appointment.date.split('-').map(Number);
  const [hh, mm] = appointment.time.split(':').map(Number);
  const target = new Date(y, m - 1, d, hh, mm, 0).getTime();
  const now = Date.now();
  const diffHours = (target - now) / (1000 * 60 * 60);
  return diffHours >= -1 && diffHours <= hoursWindow;
}
