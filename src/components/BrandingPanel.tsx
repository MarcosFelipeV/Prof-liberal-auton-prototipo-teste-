import React, { useEffect, useState } from 'react';
import { Eye, Palette, RotateCcw, Save, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { COLOR_PRESETS, DEFAULT_BUSINESS_CONFIG, MEDIA_PRESETS } from '../data/seedData';
import { BusinessConfig, LogoDisplayMode } from '../types';
import { ImageField } from './ImageField';
import { SplashScreen } from './SplashScreen';

export const BrandingPanel: React.FC = () => {
  const { businessConfig, updateBusinessConfig } = useApp();
  const [draft, setDraft] = useState<BusinessConfig>(businessConfig);
  const [showSplashPreview, setShowSplashPreview] = useState(false);

  useEffect(() => {
    setDraft(businessConfig);
  }, [businessConfig]);

  const applyPreset = (presetId: string) => {
    const preset = COLOR_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setDraft((prev) => ({
      ...prev,
      primaryColor: preset.primaryColor,
      secondaryColor: preset.secondaryColor,
      accentColor: preset.accentColor,
      backgroundColor: preset.backgroundColor,
      surfaceColor: preset.surfaceColor,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateBusinessConfig(draft);
  };

  const handleResetVisual = () => {
    setDraft((prev) => ({
      ...prev,
      appName: DEFAULT_BUSINESS_CONFIG.appName,
      logoUrl: DEFAULT_BUSINESS_CONFIG.logoUrl,
      logoDisplayMode: DEFAULT_BUSINESS_CONFIG.logoDisplayMode,
      heroImageUrl: DEFAULT_BUSINESS_CONFIG.heroImageUrl,
      heroBadgeText: DEFAULT_BUSINESS_CONFIG.heroBadgeText,
      welcomeTitle: DEFAULT_BUSINESS_CONFIG.welcomeTitle,
      welcomeMessage: DEFAULT_BUSINESS_CONFIG.welcomeMessage,
      bookingCtaText: DEFAULT_BUSINESS_CONFIG.bookingCtaText,
      promoBannerEnabled: DEFAULT_BUSINESS_CONFIG.promoBannerEnabled,
      promoBannerTitle: DEFAULT_BUSINESS_CONFIG.promoBannerTitle,
      promoBannerText: DEFAULT_BUSINESS_CONFIG.promoBannerText,
      promoBannerCta: DEFAULT_BUSINESS_CONFIG.promoBannerCta,
      promoBannerImageUrl: DEFAULT_BUSINESS_CONFIG.promoBannerImageUrl,
      splashEnabled: DEFAULT_BUSINESS_CONFIG.splashEnabled,
      splashImageUrl: DEFAULT_BUSINESS_CONFIG.splashImageUrl,
      splashSubtitle: DEFAULT_BUSINESS_CONFIG.splashSubtitle,
      splashDurationMs: DEFAULT_BUSINESS_CONFIG.splashDurationMs,
      primaryColor: DEFAULT_BUSINESS_CONFIG.primaryColor,
      secondaryColor: DEFAULT_BUSINESS_CONFIG.secondaryColor,
      accentColor: DEFAULT_BUSINESS_CONFIG.accentColor,
      backgroundColor: DEFAULT_BUSINESS_CONFIG.backgroundColor,
      surfaceColor: DEFAULT_BUSINESS_CONFIG.surfaceColor,
    }));
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Identity & Header Logo */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Identidade visual e logotipo
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Defina o nome do aplicativo, nome da empresa/loja e logotipo exibido no cabeçalho.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nome do aplicativo (cabeçalho e aba)
            </label>
            <input
              type="text"
              required
              maxLength={60}
              value={draft.appName}
              onChange={(e) => setDraft({ ...draft, appName: e.target.value })}
              placeholder="Ex: Minha Agenda"
              className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm focus:border-brand focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nome da empresa / loja
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="Ex: Clínica Vida Nova"
              className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm focus:border-brand focus:outline-none"
            />
          </div>
        </div>

        <ImageField
          label="Logotipo no cabeçalho"
          helper="Envie uma imagem PNG/JPG (recomendado fundo transparente) ou cole uma URL HTTPS."
          value={draft.logoUrl}
          onChange={(url) => setDraft({ ...draft, logoUrl: url })}
          maxWidth={280}
          aspectClass="h-16 w-28"
          contain
        />

        <div>
          <span className="block text-xs font-medium text-slate-700 mb-2">
            Como exibir no cabeçalho
          </span>
          <div className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'ambos', label: 'Logotipo + Nome' },
                { id: 'logo', label: 'Somente logotipo' },
                { id: 'nome', label: 'Somente nome' },
              ] as { id: LogoDisplayMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDraft({ ...draft, logoDisplayMode: opt.id })}
                className={`min-h-[34px] rounded-md px-3 text-xs font-medium btn-tactile ${
                  draft.logoDisplayMode === opt.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Color Palette */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Palette className="h-5 w-5 text-brand" />
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Paleta de cores do aplicativo
            </h2>
            <p className="text-sm text-slate-600">
              Escolha um tema pronto para o seu nicho ou personalize cada cor manualmente.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {COLOR_PRESETS.map((preset) => {
            const active =
              draft.primaryColor.toLowerCase() === preset.primaryColor.toLowerCase() &&
              draft.accentColor.toLowerCase() === preset.accentColor.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`rounded-xl border p-3.5 text-left btn-tactile ${
                  active
                    ? 'border-brand bg-brand-soft shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-2">
                  <span
                    className="h-5 w-5 rounded-md border border-black/10"
                    style={{ backgroundColor: preset.primaryColor }}
                  />
                  <span
                    className="h-5 w-5 rounded-md border border-black/10"
                    style={{ backgroundColor: preset.secondaryColor }}
                  />
                  <span
                    className="h-5 w-5 rounded-md border border-black/10"
                    style={{ backgroundColor: preset.accentColor }}
                  />
                </div>
                <p className="text-sm font-semibold text-slate-900">{preset.label}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{preset.niche}</p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
          {(
            [
              { key: 'primaryColor', label: 'Principal' },
              { key: 'secondaryColor', label: 'Hover / Escura' },
              { key: 'accentColor', label: 'Destaque' },
              { key: 'backgroundColor', label: 'Fundo geral' },
              { key: 'surfaceColor', label: 'Cartões' },
            ] as const
          ).map((field) => (
            <label key={field.key} className="block space-y-1.5">
              <span className="text-[11px] font-medium text-slate-700">{field.label}</span>
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-1.5">
                <input
                  type="color"
                  value={draft[field.key]}
                  onChange={(e) => setDraft({ ...draft, [field.key]: e.target.value })}
                  className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[11px] text-slate-700 uppercase">
                  {draft[field.key]}
                </span>
              </div>
            </label>
          ))}
        </div>
      </section>

      {/* Cover Image & Welcome Messages */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Capa inicial e mensagens de boas-vindas
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Adapte a imagem de capa, título, texto principal e chamada do botão de agendamento.
          </p>
        </div>

        <ImageField
          label="Imagem de capa (Hero)"
          helper="Recomendado foto horizontal de boa iluminação (16:9)."
          value={draft.heroImageUrl}
          onChange={(url) => setDraft({ ...draft, heroImageUrl: url })}
          presets={MEDIA_PRESETS}
          maxWidth={1100}
          aspectClass="h-24 w-40"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Título de boas-vindas
            </label>
            <input
              type="text"
              maxLength={120}
              value={draft.welcomeTitle}
              onChange={(e) => setDraft({ ...draft, welcomeTitle: e.target.value })}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm focus:border-brand focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Texto do botão principal
            </label>
            <input
              type="text"
              maxLength={60}
              value={draft.bookingCtaText}
              onChange={(e) => setDraft({ ...draft, bookingCtaText: e.target.value })}
              placeholder="Agendar online agora"
              className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm focus:border-brand focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Texto sobre a imagem de capa
            </label>
            <input
              type="text"
              maxLength={120}
              value={draft.heroBadgeText}
              onChange={(e) => setDraft({ ...draft, heroBadgeText: e.target.value })}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm focus:border-brand focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Mensagem de boas-vindas
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={draft.welcomeMessage}
              onChange={(e) => setDraft({ ...draft, welcomeMessage: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Promotional Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Banner promocional na página inicial
            </h2>
            <p className="text-sm text-slate-600">
              Destaque campanhas, pacotes, novidades ou promoções sazonais.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.promoBannerEnabled}
              onChange={(e) => setDraft({ ...draft, promoBannerEnabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 accent-[var(--brand-primary)]"
            />
            Exibir banner
          </label>
        </div>

        <ImageField
          label="Imagem do banner"
          value={draft.promoBannerImageUrl}
          onChange={(url) => setDraft({ ...draft, promoBannerImageUrl: url })}
          presets={MEDIA_PRESETS}
          maxWidth={900}
          aspectClass="h-20 w-36"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Título do banner</label>
            <input
              type="text"
              maxLength={120}
              value={draft.promoBannerTitle}
              onChange={(e) => setDraft({ ...draft, promoBannerTitle: e.target.value })}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Texto do botão</label>
            <input
              type="text"
              maxLength={60}
              value={draft.promoBannerCta}
              onChange={(e) => setDraft({ ...draft, promoBannerCta: e.target.value })}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Descrição do banner</label>
            <textarea
              rows={2}
              maxLength={240}
              value={draft.promoBannerText}
              onChange={(e) => setDraft({ ...draft, promoBannerText: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Splash / Loading Screen */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand" />
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Tela de carregamento (Splash)
              </h2>
              <p className="text-sm text-slate-600">
                Personalize a tela de abertura exibida quando o cliente entra no aplicativo.
              </p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.splashEnabled}
              onChange={(e) => setDraft({ ...draft, splashEnabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 accent-[var(--brand-primary)]"
            />
            Ativar na abertura
          </label>
        </div>

        <ImageField
          label="Imagem ou ícone da tela de carregamento"
          helper="Se ficar vazio, usa automaticamente o logotipo do cabeçalho."
          value={draft.splashImageUrl}
          onChange={(url) => setDraft({ ...draft, splashImageUrl: url })}
          maxWidth={400}
          aspectClass="h-20 w-20"
          contain
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Mensagem de carregamento
            </label>
            <input
              type="text"
              maxLength={120}
              value={draft.splashSubtitle}
              onChange={(e) => setDraft({ ...draft, splashSubtitle: e.target.value })}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Duração ({(draft.splashDurationMs / 1000).toFixed(1)}s)
            </label>
            <input
              type="range"
              min={600}
              max={3000}
              step={200}
              value={draft.splashDurationMs}
              onChange={(e) => setDraft({ ...draft, splashDurationMs: Number(e.target.value) })}
              className="w-full mt-2 accent-[var(--brand-primary)]"
            />
          </div>
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowSplashPreview((v) => !v)}
            className="inline-flex items-center gap-1.5 min-h-[38px] rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 btn-tactile"
          >
            <Eye className="h-4 w-4 text-brand" />
            {showSplashPreview ? 'Ocultar prévia' : 'Pré-visualizar tela de carregamento'}
          </button>

          {showSplashPreview && (
            <div className="mt-4">
              <SplashScreen config={draft} preview />
            </div>
          )}
        </div>
      </section>

      {/* Prototype Attribution Toggle (for buyers after purchase) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">
            Exibir selos de demonstração ProboHub
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Após adquirir ou entregar a versão exclusiva ao cliente, desative para deixar 100% com a marca própria.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={draft.showProboHubBranding}
            onChange={(e) => setDraft({ ...draft, showProboHubBranding: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 accent-[var(--brand-primary)]"
          />
          Mostrar banners
        </label>
      </section>

      {/* Save Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={handleResetVisual}
          className="inline-flex items-center gap-1.5 min-h-[44px] rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 btn-tactile"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restaurar visual padrão
        </button>

        <button
          type="submit"
          className="inline-flex items-center gap-2 min-h-[46px] rounded-lg bg-brand px-6 text-sm font-semibold text-white shadow-sm btn-tactile"
        >
          <Save className="h-4 w-4" />
          Salvar personalização
        </button>
      </div>
    </form>
  );
};
