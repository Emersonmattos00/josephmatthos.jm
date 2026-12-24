import { useEffect, useRef, useState } from 'react';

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
  const { version, sanitize } = options;
  const storageKey = `${PREFIX}${key}`;
  // initialValue/sanitize podem ser recriados a cada render; refs evitam que
  // isso recarregue o valor ou dispare gravações desnecessárias.
  const initialRef = useRef(initialValue);
  const sanitizeRef = useRef(sanitize);
  sanitizeRef.current = sanitize;

  const read = () => {
    const fallback = typeof initialRef.current === 'function' ? initialRef.current() : initialRef.current;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      let data;
      if (version !== undefined) {
        // Formato versionado: { v: "...", data: ... }
        if (parsed && typeof parsed === 'object' && 'v' in parsed && 'data' in parsed) {
          data = parsed.v === version ? parsed.data : fallback;
        } else {
          data = fallback; // cache em formato antigo (sem versão)
        }
      } else {
        data = parsed;
      }
      // Valor salvo por uma build antiga/corrompido não pode derrubar a UI
      // (ex.: tracks como objeto em vez de array, volume fora de 0..1).
      return sanitizeRef.current ? sanitizeRef.current(data, fallback) : data;
    } catch {
      return fallback;
    }
  };

  const [value, setValue] = useState(read);
  const loadedKeyRef = useRef(storageKey);

  // Troca de chave: recarrega o valor da nova chave em vez de gravar o valor
  // da chave anterior por cima dela.
  useEffect(() => {
    if (loadedKeyRef.current === storageKey) return;
    loadedKeyRef.current = storageKey;
    setValue(read());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  useEffect(() => {
    if (loadedKeyRef.current !== storageKey) return;
    try {
      if (value === undefined) {
        window.localStorage.removeItem(storageKey);
        return;
      }
      const payload = version !== undefined ? { v: version, data: value } : value;
      window.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      /* storage indisponível (modo privado/quota) — segue em memória */
    }
  }, [storageKey, value, version]);

  // Sincroniza entre abas do mesmo navegador (o evento storage só dispara
  // nas outras abas, então não há loop de gravação).
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== storageKey) return;
      setValue(read());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, version]);

  return [value, setValue];
}
