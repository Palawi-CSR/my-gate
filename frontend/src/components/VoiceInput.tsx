import { Loader2, Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n';

/** Language the browser's speech recogniser listens for. */
export type VoiceLang = 'en-IN' | 'mr-IN';

// Minimal typings for the Web Speech API (not in TypeScript's DOM lib).
interface RecognitionAlternative {
  transcript: string;
}
interface RecognitionResult {
  isFinal: boolean;
  0: RecognitionAlternative;
}
interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}
type RecognitionCtor = new () => Recognition;

const Ctor: RecognitionCtor | undefined =
  typeof window === 'undefined'
    ? undefined
    : ((window as unknown as Record<string, RecognitionCtor | undefined>).SpeechRecognition ??
      (window as unknown as Record<string, RecognitionCtor | undefined>).webkitSpeechRecognition);

export const voiceSupported = Boolean(Ctor);

/** Only one microphone session at a time across the whole page. */
let active: Recognition | null = null;

interface Props {
  value: string;
  onChange: (text: string) => void;
  voiceLang: VoiceLang;
  /** Add spoken words after existing text (description) instead of replacing it (name). */
  append?: boolean;
  /** Keep listening across pauses until the user taps stop. */
  continuous?: boolean;
  maxLength: number;
  onError: (message: string) => void;
}

export default function VoiceButton({ value, onChange, voiceLang, append = false, continuous = false, maxLength, onError }: Props) {
  const { t } = useLang();
  const [state, setState] = useState<'idle' | 'starting' | 'listening'>('idle');
  const rec = useRef<Recognition | null>(null);
  const latest = useRef({ value, onChange, onError });
  latest.current = { value, onChange, onError };

  // Stop listening if the field goes away.
  useEffect(() => () => rec.current?.abort(), []);

  if (!Ctor) return null;

  function start() {
    active?.abort();
    const r = new Ctor!();
    r.lang = voiceLang;
    r.continuous = continuous;
    r.interimResults = true;

    const current = latest.current.value.trim();
    const base = append && current ? `${current} ` : '';
    let finals = '';
    let lastText: string | null = null;

    r.onstart = () => setState('listening');
    r.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finals += res[0].transcript.trim() + ' ';
        else interim += res[0].transcript;
      }
      const text = (base + finals + interim).replace(/\s+/g, ' ').trimStart();
      lastText = text.slice(0, maxLength);
      latest.current.onChange(lastText);
    };
    r.onerror = (e) => {
      if (e.error === 'aborted' || e.error === 'no-speech') return;
      latest.current.onError(
        e.error === 'not-allowed' || e.error === 'service-not-allowed'
          ? t.voiceDenied
          : e.error === 'language-not-supported'
            ? t.voiceLangUnsupported
            : e.error === 'network'
              ? t.voiceNetwork
              : t.voiceFailed,
      );
    };
    r.onend = () => {
      if (lastText !== null) latest.current.onChange(lastText.trim());
      setState('idle');
      if (active === r) active = null;
      rec.current = null;
    };

    rec.current = r;
    active = r;
    setState('starting');
    try {
      r.start();
    } catch {
      setState('idle');
      latest.current.onError(t.voiceFailed);
    }
  }

  const listening = state !== 'idle';
  return (
    <button
      type="button"
      onClick={() => (listening ? rec.current?.stop() : start())}
      title={listening ? t.voiceStop : t.voiceStart}
      aria-label={listening ? t.voiceStop : t.voiceStart}
      aria-pressed={listening}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
        listening ? 'animate-pulse bg-red-500 text-white shadow-md shadow-red-500/30' : 'text-slate-500 hover:bg-teal/10 hover:text-teal'
      }`}
    >
      {state === 'starting' ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : listening ? (
        <Square className="h-3.5 w-3.5 fill-current" />
      ) : (
        <Mic className="h-4 w-4" />
      )}
    </button>
  );
}

/** EN / मराठी switch for which language the microphone listens in. */
export function VoiceLangToggle({ value, onChange }: { value: VoiceLang; onChange: (v: VoiceLang) => void }) {
  const { t } = useLang();
  if (!Ctor) return null;
  const opts: { v: VoiceLang; label: string }[] = [
    { v: 'en-IN', label: 'English' },
    { v: 'mr-IN', label: 'मराठी' },
  ];
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
      <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
        <Mic className="h-3.5 w-3.5 text-teal" /> {t.voiceLanguage}
      </span>
      <div className="flex rounded-lg bg-white p-0.5 ring-1 ring-slate-200" role="radiogroup">
        {opts.map(({ v, label }) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={value === v}
            onClick={() => onChange(v)}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              value === v ? 'bg-brand text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
