import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { SafeImage } from './SafeImage';

interface ImageFieldProps {
  label: string;
  helper?: string;
  value: string;
  onChange: (next: string) => void;
  presets?: { label: string; url: string }[];
  maxWidth?: number;
  aspectClass?: string;
  contain?: boolean;
}

function compressImageToDataUrl(file: File, maxWidth: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler arquivo de imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(1, img.width));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Não foi possível processar a imagem.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const isPng = file.type === 'image/png';
        const out = isPng
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', 0.78);
        resolve(out);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const ImageField: React.FC<ImageFieldProps> = ({
  label,
  helper,
  value,
  onChange,
  presets = [],
  maxWidth = 900,
  aspectClass = 'h-24 w-36',
  contain = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    if (!file.type.startsWith('image/')) {
      setErr('Selecione um arquivo de imagem (PNG, JPG ou WebP).');
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, maxWidth);
      onChange(dataUrl);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Erro ao carregar imagem.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-slate-800">{label}</p>
          {helper && <p className="text-[11px] text-slate-500">{helper}</p>}
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 min-h-[34px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 btn-tactile"
          >
            <ImagePlus className="h-3.5 w-3.5 text-brand" />
            {busy ? 'Otimizando...' : 'Enviar arquivo'}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label={`Remover ${label}`}
              className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 btn-tactile"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        {value ? (
          <div
            className={`${aspectClass} shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-1`}
          >
            <SafeImage
              src={value}
              alt={label}
              className={`h-full w-full rounded-lg ${contain ? 'object-contain' : 'object-cover'}`}
            />
          </div>
        ) : (
          <div
            className={`${aspectClass} shrink-0 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-[11px] text-slate-400 text-center px-2`}
          >
            Sem imagem
          </div>
        )}

        <div className="flex-1 w-full space-y-2">
          <input
            type="text"
            value={value.startsWith('data:') ? '' : value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={
              value.startsWith('data:')
                ? 'Imagem enviada do aparelho (cole uma URL para substituir)'
                : 'Ou cole aqui o link HTTPS da imagem...'
            }
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-brand focus:outline-none"
          />

          {presets.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => onChange(p.url)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium btn-tactile ${
                    value === p.url
                      ? 'border-brand bg-brand-soft text-brand'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {err && <p className="text-[11px] font-medium text-red-700">{err}</p>}
        </div>
      </div>
    </div>
  );
};
