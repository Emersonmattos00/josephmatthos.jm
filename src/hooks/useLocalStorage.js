import { useEffect, useState } from 'react';

const PREFIX = 'jm-musica:v2:';

/**
 * useState persistido em localStorage.
 * Dados sobrevivem ao refresh (F5); falhas de leitura/gravação
 * degradam silenciosamente para estado em memória.
 */
export function useLocalStorage(key, initialValue) {
  const storageKey = `${PREFIX}${key}`;

  const [value, setValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      return raw !== null ? JSON.parse(raw) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      /* storage indisponível (modo privado/quota) — segue em memória */
    }
  }, [storageKey, value]);

  return [value, setValue];
}
