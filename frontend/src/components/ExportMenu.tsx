import { AlertCircle, Download, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { exportUrl } from '../api';
import { useLang } from '../i18n';

/** Local YYYY-MM-DD for `d` (default today), the format <input type="date"> uses. */
export function localDay(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const input =
  'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base outline-none sm:text-sm transition focus:border-teal focus:ring-4 focus:ring-teal/15';

/** "Export sheet" button that opens a From/To date picker and downloads the matching entries. */
export default function ExportMenu() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const today = localDay();
  const badRange = Boolean(from && to && from > to);

  // Close on a click outside the panel or on Escape.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const presets = [
    { label: t.today, from: today, to: today },
    { label: t.thisMonth, from: localDay(new Date(new Date().getFullYear(), new Date().getMonth(), 1)), to: today },
  ];

  return (
    <div ref={ref} className="relative ml-auto">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
          open ? 'border-teal text-teal' : 'border-slate-300 text-slate-700 hover:border-teal hover:text-teal'
        }`}
      >
        <Download className="h-4 w-4" /> {t.exportSheet}
      </button>

      {open && (
        <div className="absolute top-full right-0 z-20 mt-2 w-[min(20rem,calc(100vw-2rem))] space-y-4 rounded-2xl bg-white p-4 shadow-2xl shadow-navy/20 ring-1 ring-slate-200">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-800">{t.exportTitle}</h3>
              <p className="mt-0.5 text-xs text-slate-500">{t.exportHint}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label={t.cancel} className="text-slate-400 hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {presets.map((p) => {
              const active = from === p.from && to === p.to;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => (setFrom(p.from), setTo(p.to))}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    active ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
            {(from || to) && (
              <button
                type="button"
                onClick={() => (setFrom(''), setTo(''))}
                className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-slate-500 hover:text-red-600"
              >
                <X className="h-3 w-3" /> {t.clear}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label>
              <span className="mb-1 block text-xs font-semibold tracking-wide text-slate-500 uppercase">{t.fromDate}</span>
              <input type="date" value={from} max={to || today} onChange={(e) => setFrom(e.target.value)} className={input} />
            </label>
            <label>
              <span className="mb-1 block text-xs font-semibold tracking-wide text-slate-500 uppercase">{t.toDate}</span>
              <input type="date" value={to} min={from || undefined} max={today} onChange={(e) => setTo(e.target.value)} className={input} />
            </label>
          </div>

          {badRange && (
            <p className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" /> {t.errRange}
            </p>
          )}

          <a
            href={badRange ? undefined : exportUrl(from, to)}
            download
            aria-disabled={badRange}
            onClick={(e) => (badRange ? e.preventDefault() : setOpen(false))}
            className={`bg-brand flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white shadow-md shadow-teal/25 transition ${
              badRange ? 'pointer-events-none opacity-50' : 'hover:brightness-110'
            }`}
          >
            <Download className="h-4 w-4" /> {t.download}
          </a>
        </div>
      )}
    </div>
  );
}
