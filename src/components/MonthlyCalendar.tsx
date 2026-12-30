import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Appointment, BlockedDay, BusinessConfig } from '../types';
import { formatMonthYearBR, toISODate } from '../lib/utils';

interface MonthlyCalendarProps {
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  config: BusinessConfig;
  blockedDays: BlockedDay[];
  appointments?: Appointment[];
  allowPastDates?: boolean;
  showCounts?: boolean;
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const MonthlyCalendar: React.FC<MonthlyCalendarProps> = ({
  selectedDate,
  onSelectDate,
  config,
  blockedDays,
  appointments = [],
  allowPastDates = false,
  showCounts = false,
}) => {
  const initialDate = useMemo(() => {
    const [y, m] = (selectedDate || toISODate(new Date())).split('-').map(Number);
    return { year: y, month: (m || 1) - 1 };
  }, []);

  const [year, setYear] = useState(initialDate.year);
  const [month, setMonth] = useState(initialDate.month);

  const todayISO = toISODate(new Date());
  const blockedSet = useMemo(() => new Set(blockedDays.map((b) => b.date)), [blockedDays]);

  const countByDate = useMemo(() => {
    const map = new Map<string, number>();
    appointments.forEach((a) => {
      if (a.status === 'cancelado') return;
      map.set(a.date, (map.get(a.date) || 0) + 1);
    });
    return map;
  }, [appointments]);

  const cells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const items: { dateISO: string | null; day: number | null; dayOfWeek: number }[] = [];

    for (let i = 0; i < firstDay; i++) {
      items.push({ dateISO: null, day: null, dayOfWeek: i });
    }
    for (let d = 1; d <= totalDays; d++) {
      const dt = new Date(year, month, d, 12, 0, 0);
      items.push({ dateISO: toISODate(dt), day: d, dayOfWeek: dt.getDay() });
    }
    return items;
  }, [year, month]);

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="font-display text-lg font-semibold text-slate-900">
          {formatMonthYearBR(year, month)}
        </h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Mês anterior"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 active:bg-slate-100 btn-tactile"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Próximo mês"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 active:bg-slate-100 btn-tactile"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-2">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-[11px] font-medium text-slate-500 py-1">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell, idx) => {
          if (!cell.dateISO || !cell.day) {
            return <div key={`empty-${idx}`} className="h-11 sm:h-12" />;
          }

          const isSelected = cell.dateISO === selectedDate;
          const isToday = cell.dateISO === todayISO;
          const isPast = cell.dateISO < todayISO;
          const isWorking = config.workingDays.includes(cell.dayOfWeek);
          const isBlocked = blockedSet.has(cell.dateISO);
          const disabled = (!allowPastDates && isPast) || (!showCounts && (!isWorking || isBlocked));
          const count = countByDate.get(cell.dateISO) || 0;

          return (
            <button
              key={cell.dateISO}
              type="button"
              disabled={disabled}
              onClick={() => onSelectDate(cell.dateISO!)}
              className={`relative flex flex-col items-center justify-center h-11 sm:h-12 rounded-xl text-sm font-mono tabular-nums btn-tactile ${
                isSelected
                  ? 'bg-[var(--brand-primary)] text-white font-semibold shadow-sm'
                  : disabled
                    ? 'bg-slate-50 text-slate-300 cursor-not-allowed line-through'
                    : isBlocked
                      ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                      : isToday
                        ? 'bg-[var(--brand-soft)] text-[var(--brand-primary)] font-semibold border border-[var(--brand-soft-border)] hover:bg-[var(--brand-soft)]'
                        : 'bg-white text-slate-800 border border-slate-100 hover:border-[var(--brand-primary)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand-primary)] active:bg-[var(--brand-soft)]'
              }`}
            >
              <span>{cell.day}</span>
              {showCounts && count > 0 && (
                <span
                  className={`text-[10px] leading-none font-sans font-semibold mt-0.5 ${
                    isSelected ? 'text-[#FDE68A]' : 'text-[var(--brand-primary)]'
                  }`}
                >
                  {count}
                </span>
              )}
              {!showCounts && !disabled && !isSelected && count > 0 && (
                <span className="mt-0.5 h-1 w-1 rounded-full bg-amber-600" />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
        <span>Data selecionada</span>
        <span aria-hidden="true">·</span>
        <span>Dias fechados aparecem riscados</span>
        {showCounts && (
          <>
            <span aria-hidden="true">·</span>
            <span>Números indicam atendimentos marcados</span>
          </>
        )}
      </div>
    </div>
  );
};
