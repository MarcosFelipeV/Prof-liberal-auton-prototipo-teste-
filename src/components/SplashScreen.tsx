import React, { useEffect } from 'react';
import { Calendar } from 'lucide-react';
import { BusinessConfig } from '../types';
import { SafeImage } from './SafeImage';

interface SplashScreenProps {
  config: BusinessConfig;
  preview?: boolean;
  onFinish?: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  config,
  preview = false,
  onFinish,
}) => {
  const duration = Math.min(4000, Math.max(500, config.splashDurationMs || 1200));

  useEffect(() => {
    if (preview || !onFinish) return;
    const t = window.setTimeout(onFinish, duration);
    return () => window.clearTimeout(t);
  }, [duration, onFinish, preview]);

  const visualSrc = config.splashImageUrl || config.logoUrl;

  return (
    <div
      className={`${
        preview ? 'relative rounded-2xl min-h-[260px]' : 'fixed inset-0 z-[100]'
      } flex flex-col items-center justify-center p-8 text-white text-center overflow-hidden`}
      style={{
        background: `linear-gradient(145deg, ${config.primaryColor} 0%, ${config.secondaryColor} 100%)`,
        ['--splash-ms' as string]: `${duration}ms`,
      }}
      role="status"
      aria-label={`Carregando ${config.appName}`}
    >
      <div className="relative z-10 flex flex-col items-center max-w-sm w-full">
        {visualSrc ? (
          <div className="h-24 w-24 rounded-2xl bg-white/95 p-2 shadow-xl overflow-hidden flex items-center justify-center">
            <SafeImage
              src={visualSrc}
              alt={config.appName}
              className="h-full w-full object-contain rounded-xl"
            />
          </div>
        ) : (
          <div className="h-20 w-20 rounded-2xl bg-white/15 border border-white/25 backdrop-blur-sm flex items-center justify-center shadow-lg">
            <Calendar className="h-10 w-10 text-white" />
          </div>
        )}

        <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight text-white">
          {config.appName || config.name}
        </h1>
        <p className="mt-2 text-sm text-white/85">
          {config.splashSubtitle || 'Preparando sua agenda...'}
        </p>

        <div className="mt-7 h-1.5 w-48 overflow-hidden rounded-full bg-white/25">
          <div
            className="h-full w-full rounded-full splash-bar"
            style={{ backgroundColor: config.accentColor || '#FBBF24' }}
          />
        </div>
      </div>
    </div>
  );
};
