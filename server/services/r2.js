// server/services/r2.js
// ----------------------------------------------------------------------------
// Cloudflare R2 — ÚNICA mídia da plataforma (áudio, prévias, capas).
//
//   * Áudio: bucket PRIVADO — acesso exclusivo por URL assinada (curta),
//     emitida aqui APÓS a verificação de autorização do usuário (regra da
//     seção 21: nunca entregar URL sem validar permissão).
//   * Capas/imagens: domínio público (r2.dev) — chave completa do bucket.
//
// A URL assinada é um GET S3-compatível: o Cloudflare R2 responde a cabeçalhos
// HTTP Range, então o arrastar/avançar/retroceder do player funciona.
// ----------------------------------------------------------------------------

import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
export const BUCKET = process.env.R2_BUCKET;
export const PUBLIC_BASE = process.env.R2_PUBLIC_BASE_URL; // ex.: https://pub-xxxx.r2.dev

let client = null;

function getClient() {
  if (!process.env.R2_ACCOUNT_ID || !process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY || !BUCKET) {
    throw new Error('Credenciais do R2 ausentes (.env): R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET.');
  }
  if (!client) {
    client = new S3Client({
      region: 'auto',
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      forcePathStyle: true, // padrão R2: https://account.r2.cloudflarestorage.com/bucket/chave
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      },
    });
  }
  return client;
}

/**
 * URL assinada de GET para um objeto PRIVADO (áudio/prévia).
 * @param {string} key  chave completa no bucket (ex.: "premium/album/faixa.mp3")
 * @param {number} ttlSeconds  validade da assinatura (padrão 60 s)
 */
export async function presignedMediaUrl(key, ttlSeconds = 60) {
  const command = new GetObjectCommand({ Bucket: BUCKET, Key: key });
  return getSignedUrl(getClient(), command, { expiresIn: ttlSeconds });
}

/** URL pública de capa (chave completa, ex.: "assets/img/x.webp"). */
export function publicCoverUrl(coverKey) {
  if (!coverKey || !PUBLIC_BASE) return null;
  return `${PUBLIC_BASE}/${coverKey}`;
}

/** Prefixo privado onde vivem os áudios completos. */
export const AUDIO_PREFIX = 'premium/';
