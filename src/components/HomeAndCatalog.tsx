import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  Calendar,
  Clock,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Search,
  ShoppingBag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HERO_IMAGE } from '../data/seedData';
import { formatBRL, getDayNameShort } from '../lib/utils';
import { AppView, ServiceItem } from '../types';
import { SafeImage } from './SafeImage';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeViewProps {
  onNavigate: (view: AppView) => void;
  onBookService: (service: ServiceItem) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate, onBookService }) => {
  const { businessConfig, services } = useApp();
  const [filterKind, setFilterKind] = useState<'todos' | 'servico' | 'produto'>('todos');
  const [search, setSearch] = useState('');

  const activeServices = useMemo(
    () =>
      services.filter((s) => {
        if (!s.active) return false;
        if (filterKind !== 'todos' && s.kind !== filterKind) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            s.name.toLowerCase().includes(q) ||
            s.category.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [services, filterKind, search],
  );

  const openDaysLabel = useMemo(() => {
    const sorted = [...businessConfig.workingDays].sort((a, b) => a - b);
    if (sorted.length === 0) return 'Sob consulta';
    return sorted.map(getDayNameShort).join(', ');
  }, [businessConfig.workingDays]);

  const coverImg = businessConfig.heroImageUrl || HERO_IMAGE;

  return (
    <div className="space-y-14 sm:space-y-20">
      {/* Hero Split — dynamic white-label */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs sm:text-sm font-medium text-brand">
              {businessConfig.specialty} · {businessConfig.professionalName}
            </p>
            <h1 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.5rem)] leading-[1.08] font-semibold tracking-tight text-slate-900 text-balance">
              {businessConfig.welcomeTitle || businessConfig.name}
            </h1>
            <p className="mt-4 max-w-xl text-base sm:text-lg text-slate-600 leading-relaxed">
              {businessConfig.welcomeMessage || businessConfig.tagline}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('agendar')}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] rounded-lg bg-brand px-6 py-3 text-sm font-semibold text-white shadow-sm btn-tactile whitespace-nowrap"
              >
                <Calendar className="h-4 w-4" />
                {businessConfig.bookingCtaText || 'Agendar online agora'}
              </button>
              <PWAInstallButton variant="banner" />
            </div>

            <div className="mt-7 pt-5 border-t border-slate-200/80 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-600">
              <span>{businessConfig.city}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{businessConfig.phone}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {businessConfig.openTime} às {businessConfig.closeTime}
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="group relative h-[280px] sm:h-[360px] lg:h-full lg:min-h-[400px] w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100">
              <SafeImage
                src={coverImg}
                alt={`Capa de ${businessConfig.name}`}
                className="h-full w-full object-cover img-zoom"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/15 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <p
                  className="text-xs font-semibold"
                  style={{ color: '#FDE68A' }}
                >
                  {businessConfig.heroBadgeText || 'Agendamento disponível 24 horas'}
                </p>
                <p className="mt-1 font-display text-lg sm:text-xl font-semibold">
                  {businessConfig.name}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column studio info strip */}
        <div
          className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 rounded-2xl border border-slate-200 p-6"
          style={{ backgroundColor: 'var(--brand-surface)' }}
        >
          <div>
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-brand" />
              Funcionamento
            </p>
            <p className="mt-1.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {businessConfig.openTime} – {businessConfig.closeTime}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {openDaysLabel}
              {businessConfig.businessHoursNote ? ` · ${businessConfig.businessHoursNote}` : ''}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <BellRing className="h-3.5 w-3.5 text-brand" />
              Lembrete automático
            </p>
            <p className="mt-1.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {businessConfig.reminderHoursBefore}h antes
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Alerta + arquivo de agenda</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-brand" />
              Endereço
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-900 line-clamp-1">
              {businessConfig.address}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">{businessConfig.city}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-brand" />
              Contato direto
            </p>
            <p className="mt-1.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {businessConfig.phone}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
              {businessConfig.secondaryPhone || businessConfig.email}
            </p>
          </div>
        </div>
      </section>

      {/* Customizable Promotional Banner */}
      {businessConfig.promoBannerEnabled && businessConfig.promoBannerTitle && (
        <section className="mx-auto max-w-6xl px-4 sm:px-6">
          <div
            className="group overflow-hidden rounded-2xl border border-slate-200 grid grid-cols-1 md:grid-cols-12 items-stretch"
            style={{ backgroundColor: 'var(--brand-surface)' }}
          >
            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
              <p className="text-xs font-semibold text-brand-accent">Destaque</p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-slate-900 text-balance">
                {businessConfig.promoBannerTitle}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                {businessConfig.promoBannerText}
              </p>
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => onNavigate('agendar')}
                  className="inline-flex items-center gap-2 min-h-[44px] rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white btn-tactile"
                >
                  {businessConfig.promoBannerCta || 'Agendar agora'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
            {businessConfig.promoBannerImageUrl && (
              <div className="md:col-span-5 relative min-h-[200px] overflow-hidden bg-slate-100">
                <SafeImage
                  src={businessConfig.promoBannerImageUrl}
                  alt={businessConfig.promoBannerTitle}
                  className="h-full w-full object-cover img-zoom"
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Catalog Section */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
              Serviços e produtos disponíveis
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Toque em qualquer item para ver horários livres ou reservar retirada no local.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar serviço ou produto..."
                className="w-full sm:w-56 min-h-[40px] rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'servico', label: 'Serviços' },
                  { id: 'produto', label: 'Produtos' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterKind(tab.id)}
                  className={`min-h-[34px] rounded-md px-3 text-xs font-medium btn-tactile whitespace-nowrap ${
                    filterKind === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {activeServices.length === 0 ? (
          <div
            className="mt-8 rounded-2xl border border-slate-200 p-10 text-center"
            style={{ backgroundColor: 'var(--brand-surface)' }}
          >
            <p className="text-sm text-slate-600">
              Nenhum serviço ou produto encontrado para a busca atual.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterKind('todos');
                setSearch('');
              }}
              className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 btn-tactile"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeServices.map((item) => (
              <article
                key={item.id}
                onClick={() => onBookService(item)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 cursor-pointer hover-lift hover:shadow-lg"
                style={{ backgroundColor: 'var(--brand-surface)' }}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-full w-full object-cover img-zoom"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs text-slate-500">
                    {item.category}
                    <span aria-hidden="true"> · </span>
                    {item.kind === 'produto' ? 'Produto para retirada' : `${item.durationMinutes} min`}
                  </p>
                  <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-900 group-hover:text-brand transition-colors">
                    {item.name}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2 flex-1">
                    {item.description}
                  </p>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                      {formatBRL(item.price)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onBookService(item);
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[40px] rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white btn-tactile whitespace-nowrap"
                    >
                      {item.kind === 'produto' ? (
                        <>
                          <ShoppingBag className="h-3.5 w-3.5" />
                          Reservar
                        </>
                      ) : (
                        <>
                          Agendar
                          <ArrowRight className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Studio Policy & Quick Links */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div
          className="grid grid-cols-1 lg:grid-cols-3 gap-6 rounded-2xl border border-slate-200 p-6 sm:p-8"
          style={{ backgroundColor: 'var(--brand-surface)' }}
        >
          <div className="lg:col-span-2">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900">
              Política de atendimento e lembretes
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              {businessConfig.cancellationPolicy}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('lembretes')}
                className="inline-flex items-center gap-2 min-h-[44px] rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-brand-soft hover:text-brand btn-tactile"
              >
                <BellRing className="h-4 w-4" />
                Ver meus lembretes
              </button>
              <button
                type="button"
                onClick={() => onNavigate('meus')}
                className="inline-flex items-center gap-2 min-h-[44px] rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-brand-soft hover:text-brand btn-tactile"
              >
                <Calendar className="h-4 w-4" />
                Consultar meus horários
              </button>
            </div>
          </div>

          <div className="space-y-3 border-t lg:border-t-0 lg:border-l border-slate-200 pt-5 lg:pt-0 lg:pl-6 text-sm text-slate-700">
            <p className="font-semibold text-slate-900">Canais do estabelecimento</p>
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-brand shrink-0" />
              <span className="font-mono tabular-nums">{businessConfig.phone}</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-brand shrink-0" />
              <span className="truncate">{businessConfig.email}</span>
            </p>
            {businessConfig.instagram && (
              <p className="flex items-center gap-2">
                <Instagram className="h-4 w-4 text-brand shrink-0" />
                <span>{businessConfig.instagram}</span>
              </p>
            )}
            <p className="flex items-start gap-2 text-xs text-slate-500 pt-1">
              <MapPin className="h-4 w-4 text-brand shrink-0 mt-0.5" />
              <span>
                {businessConfig.address}, {businessConfig.city}
              </span>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
