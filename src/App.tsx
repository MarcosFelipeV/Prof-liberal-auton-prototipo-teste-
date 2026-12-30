import React, { useState } from 'react';
import { BellRing, Calendar, CalendarCheck, Home, LogOut, ShieldCheck } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProboHubFooterSpotlight, ProboHubTopNotice } from './components/ProboHubBanner';
import { HomeView } from './components/HomeAndCatalog';
import { BookingView } from './components/BookingView';
import { MyBookingsView, RemindersView } from './components/ClientBookingsAndReminders';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { OfflineBanner } from './components/PWAInstallButton';
import { SplashScreen } from './components/SplashScreen';
import { SafeImage } from './components/SafeImage';
import { AppView, ServiceItem, UserRole } from './types';

const AppShell: React.FC = () => {
  const { session, logout, toast, businessConfig } = useApp();
  const [view, setView] = useState<AppView>('inicio');
  const [preselectedServiceId, setPreselectedServiceId] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authDefaultRole, setAuthDefaultRole] = useState<UserRole>('cliente');
  const [authDefaultTab, setAuthDefaultTab] = useState<'entrar' | 'cadastrar'>('entrar');
  const [splashDone, setSplashDone] = useState(false);

  const navigate = (next: AppView) => {
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookService = (service: ServiceItem) => {
    setPreselectedServiceId(service.id);
    navigate('agendar');
  };

  const openAuth = (role: UserRole = 'cliente', tab: 'entrar' | 'cadastrar' = 'entrar') => {
    setAuthDefaultRole(role);
    setAuthDefaultTab(tab);
    setAuthOpen(true);
  };

  const desktopNav: { id: AppView; label: string }[] = [
    { id: 'inicio', label: 'Início' },
    { id: 'agendar', label: 'Agendar' },
    { id: 'lembretes', label: 'Lembretes' },
    { id: 'meus', label: 'Horários' },
    { id: 'admin', label: 'Painel' },
  ];

  const mobileTabs: { id: AppView; label: string; icon: React.ReactNode }[] = [
    { id: 'inicio', label: 'Início', icon: <Home className="h-5 w-5" /> },
    { id: 'agendar', label: 'Agendar', icon: <Calendar className="h-5 w-5" /> },
    { id: 'lembretes', label: 'Lembretes', icon: <BellRing className="h-5 w-5" /> },
    { id: 'meus', label: 'Horários', icon: <CalendarCheck className="h-5 w-5" /> },
    { id: 'admin', label: 'Painel', icon: <ShieldCheck className="h-5 w-5" /> },
  ];

  const showLogo =
    Boolean(businessConfig.logoUrl) &&
    (businessConfig.logoDisplayMode === 'logo' || businessConfig.logoDisplayMode === 'ambos');
  const showName =
    !businessConfig.logoUrl ||
    businessConfig.logoDisplayMode === 'nome' ||
    businessConfig.logoDisplayMode === 'ambos';

  return (
    <div
      className="min-h-screen flex flex-col text-[#0F172A] pb-16 md:pb-0"
      style={{ backgroundColor: 'var(--brand-bg)' }}
    >
      {/* Customizable loading / splash screen */}
      {businessConfig.splashEnabled && !splashDone && (
        <SplashScreen config={businessConfig} onFinish={() => setSplashDone(true)} />
      )}

      {/* ProboHub top prototype notice (toggleable by buyer after purchase) */}
      {businessConfig.showProboHubBranding && <ProboHubTopNotice />}

      {/* Clean 3-Zone Top Navigation Header */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Customizable Brand logo / wordmark */}
          <button
            type="button"
            onClick={() => navigate('inicio')}
            className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-slate-900 hover:text-brand transition-colors whitespace-nowrap shrink-0"
          >
            {showLogo && (
              <span className="h-8 w-8 overflow-hidden rounded-md shrink-0 flex items-center justify-center">
                <SafeImage
                  src={businessConfig.logoUrl}
                  alt={businessConfig.appName || businessConfig.name}
                  className="h-full w-full object-contain"
                />
              </span>
            )}
            {showName && (
              <span className="whitespace-nowrap truncate max-w-[180px] sm:max-w-[240px]">
                {businessConfig.appName || businessConfig.name}
              </span>
            )}
          </button>

          {/* Zone 2: Clean single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {desktopNav.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                  view === item.id
                    ? 'text-brand font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {view === item.id && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-brand" />
                )}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-2 shrink-0">
            {session ? (
              <button
                type="button"
                onClick={() => logout()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50 active:bg-slate-100 btn-tactile whitespace-nowrap shrink-0"
              >
                <span className="hidden sm:inline">{session.firstName}</span>
                <LogOut className="h-3.5 w-3.5" />
                <span className="sm:hidden">Sair</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuth('cliente', 'entrar')}
                className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white btn-tactile whitespace-nowrap shrink-0"
              >
                Entrar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {(view === 'inicio' || view === 'servicos') && (
          <HomeView onNavigate={navigate} onBookService={handleBookService} />
        )}
        {view === 'agendar' && (
          <BookingView
            preselectedServiceId={preselectedServiceId}
            onGoToMyBookings={() => navigate('meus')}
          />
        )}
        {view === 'lembretes' && (
          <RemindersView
            onOpenAuth={() => openAuth('cliente', 'entrar')}
            onStartBooking={() => navigate('agendar')}
          />
        )}
        {view === 'meus' && (
          <MyBookingsView
            onOpenAuth={() => openAuth('cliente', 'entrar')}
            onStartBooking={() => navigate('agendar')}
          />
        )}
        {view === 'admin' && (
          <AdminDashboard onRequestAdminAuth={() => openAuth('admin', 'entrar')} />
        )}
      </main>

      {/* Final ProboHub multi-colored spotlight block (toggleable by buyer after purchase) */}
      {businessConfig.showProboHubBranding && <ProboHubFooterSpotlight />}

      {/* Quiet Footer */}
      <footer className="mt-auto bg-[#08121E] text-slate-400 border-t border-slate-800/80 px-4 py-6 text-center text-xs">
        <p>
          © {new Date().getFullYear()} {businessConfig.name} · Todos os direitos reservados
        </p>
      </footer>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Navegação principal móvel"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center"
      >
        {mobileTabs.map((item) => {
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`flex flex-col items-center justify-center h-full gap-0.5 btn-tactile ${
                active ? 'text-brand' : 'text-slate-500 active:text-slate-900'
              }`}
            >
              {item.icon}
              <span className="text-[10px] font-medium tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Auth Modal */}
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        defaultRole={authDefaultRole}
        defaultTab={authDefaultTab}
        onSuccess={(next) => {
          if (next.role === 'admin' && authDefaultRole === 'admin') {
            navigate('admin');
          }
        }}
      />

      {/* Offline Banner */}
      <OfflineBanner />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-sm rounded-xl px-4 py-3 text-sm font-medium shadow-lg text-white ${
            toast.tone === 'error'
              ? 'bg-red-700'
              : toast.tone === 'info'
                ? 'bg-slate-800'
                : 'bg-brand'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
