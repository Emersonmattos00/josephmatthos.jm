import { useEffect, useRef } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const STYLES = {
  success: { icon: CheckCircle2, border: 'border-emerald-500/40', iconClass: 'text-emerald-400' },
  error: { icon: AlertCircle, border: 'border-red-500/40', iconClass: 'text-red-400' },
  info: { icon: Info, border: 'border-purple-500/40', iconClass: 'text-purple-300' },
};

/** Limite de caracteres do texto da notificação (o texto integral fica no title). */
const MAX_CHARS = 200;

/**
 * Notificação flutuante única (padrão toast) com região aria-live,
 * substituindo feedbacks inconsistentes espalhados pelas páginas.
 */
export default function Toast({ toast, playerActive }) {
  const timerRef = useRef(null);
  // Guarda o toast em exibição: se um toast novo substituir o atual antes do
  // temporizador disparar, a expiração do antigo não remove o novo.
  const currentRef = useRef(null);
  currentRef.current = toast;

  useEffect(() => {
    if (!toast) return undefined;
    timerRef.current = setTimeout(() => {
      if (currentRef.current === toast) toast.onExpire();
    }, 3200);
    return () => clearTimeout(timerRef.current);
  }, [toast]);

  // A região aria-live fica SEMPRE montada: se ela nasce junto com o texto,
  // leitores de tela frequentemente não anunciam a notificação.
  if (!toast) {
    return <div aria-live="polite" className="sr-only" />;
  }

  const { icon: Icon, border, iconClass } = STYLES[toast.type] || STYLES.info;
  const message = String(toast.message ?? '');
  const text =
    message.length > MAX_CHARS ? `${message.slice(0, MAX_CHARS).trimEnd()}…` : message;

  return (
    <div
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      role={toast.type === 'error' ? 'alert' : 'status'}
      className={`fixed right-4 sm:right-6 z-[70] ${
        // Acima do cartão de player no celular (mais alto) e da barra no desktop.
        playerActive ? 'bottom-[13rem] sm:bottom-24' : 'bottom-6'
      }`}
    >
      <div
        className={`flex items-center gap-2.5 bg-[#18181c] border ${border} rounded-xl px-4 py-3 shadow-2xl max-w-xs sm:max-w-sm`}
      >
        <Icon className={`w-4 h-4 shrink-0 ${iconClass}`} aria-hidden="true" />
        <p
          className="text-xs text-white leading-snug break-words"
          title={message}
        >
          {text}
        </p>
        <button
          type="button"
          onClick={toast.onExpire}
          aria-label="Fechar notificação"
          className="shrink-0 -mr-1 w-6 h-6 rounded-md flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
