import { useEffect, useState } from 'react';

const PREFIX = 'jm-musica:v2:';

/**
 * useState persistido em localStorage.
 * Dados sobrevivem ao refresh (F5); falhas de leitura/gravação
 * degradam silenciosamente para estado em memória.
 *
 * Chaves de catálogo podem receber { version }: quando a versão exportada
 * pelo código mudar (novo catálogo em mockData.js), o cache antigo do
 * visitante é descartado e o estado volta ao valor inicial — sem isso,
 * quem já visitou o site continuaria vendo dados antigos após o deploy.
 */
export function useLocalStorage(key, initialValue, options = {}) {
  const { version } = options;
  const storageKey = `${PREFIX}${key}`;

  const [value, setValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw === null) return initialValue;
      const parsed = JSON.parse(raw);
      if (version !== undefined) {
        // Formato versionado: { v: "...", data: ... }
        if (parsed && typeof parsed === 'object' && 'v' in parsed && 'data' in parsed) {
          return parsed.v === version ? parsed.data : initialValue;
        }
        return initialValue; // cache em formato antigo (sem versão)
      }
      return parsed;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      const payload = version !== undefined ? { v: version, data: value } : value;
      window.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      /* storage indisponível (modo privado/quota) — segue em memória */
    }
  }, [storageKey, value, version]);

  return [value, setValue];
}
