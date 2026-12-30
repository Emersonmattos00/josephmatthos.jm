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

import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { isSafeObjectKey } from './validate.js';

export const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
export const BUCKET = process.env.R2_BUCKET;
export const PUBLIC_BASE = process.env.R2_PUBLIC_BASE_URL; // ex.: https://pub-xxxx.r2.dev

let client = null;

function getClient() {
  if (!process.env.R2_ACCOUNT_ID || !process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY || !process.env.R2_BUCKET) {
    throw new Error('Credenciais do R2 ausentes (.env): R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET.');
  }
  if (!client) {
    client = new S3Client({
      region: 'auto',
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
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
  // Defesa em profundidade: mesmo que uma chave insegura tenha sido gravada
  // no banco (audio_key='../x'), ela nunca vira URL assinada fora do prefixo.
  if (!isSafeObjectKey(key)) throw new Error('Chave de mídia inválida.');
  // TTL curto e limitado: URL assinada é um bearer token de leitura.
  const ttl = Math.min(300, Math.max(10, Math.trunc(Number(ttlSeconds)) || 60));
  const command = new GetObjectCommand({ Bucket: process.env.R2_BUCKET, Key: key });
  return getSignedUrl(getClient(), command, { expiresIn: ttl });
}

/** URL pública de capa (chave completa, ex.: "assets/img/x.webp"). */
export function publicCoverUrl(coverKey) {
  const base = process.env.R2_PUBLIC_BASE_URL;
  if (!coverKey || !base) return null;
  // Capa nunca pode apontar para as áreas privadas: se cover_key fosse
  // 'premium/faixa.mp3', a URL pública entregaria o áudio completo sem auth.
  if (!isSafeObjectKey(coverKey)) return null;
  if (coverKey.startsWith('premium/') || coverKey.startsWith('previas/')) return null;
  const encoded = coverKey.split('/').map(encodeURIComponent).join('/');
  return `${base.replace(/\/+$/, '')}/${encoded}`;
}

/** Prefixo privado onde vivem os áudios completos. */
export const AUDIO_PREFIX = 'premium/';

/** Prefixo público das capas de playlist. */
export const COVER_PREFIX = 'capas/playlists/';

/** Prefixo público das capas de favoritos. */
export const FAVORITES_COVER_PREFIX = 'capas/favoritos/';

/** Sobe uma capa de playlist para o bucket público. Devolve a key salva. */
export async function uploadPlaylistCover({ playlistId, buffer, contentType }) {
  const ext =
    contentType === 'image/png' ? 'png'
    : contentType === 'image/webp' ? 'webp'
    : 'jpg';
  const key = `${COVER_PREFIX}${playlistId}-${Date.now()}.${ext}`;
  await getClient().send(new PutObjectCommand({
    Bucket: process.env.R2_BUCKET,
    Key: key,
    Body: buffer,
    ContentType: contentType,
    CacheControl: 'public, max-age=31536000, immutable',
  }));
  return key;
}

/** Remove uma capa de playlist do bucket (ignora se não existir). */
export async function deletePlaylistCover(key) {
  if (!key || !key.startsWith(COVER_PREFIX)) return;
  try {
    await getClient().send(new DeleteObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key: key,
    }));
  } catch (err) {
    console.warn('[r2] falha ao remover capa de playlist:', key, err.message);
  }
}

/** Sobe uma capa de favoritos (coleção) para o bucket público. */
export async function uploadFavoritesCover({ userId, buffer, contentType }) {
  const ext =
    contentType === 'image/png' ? 'png'
    : contentType === 'image/webp' ? 'webp'
    : 'jpg';
  const key = `${FAVORITES_COVER_PREFIX}${userId}-${Date.now()}.${ext}`;
  await getClient().send(new PutObjectCommand({
    Bucket: process.env.R2_BUCKET,
    Key: key,
    Body: buffer,
    ContentType: contentType,
    CacheControl: 'public, max-age=31536000, immutable',
  }));
  return key;
}

/** Remove uma capa de favoritos do bucket (ignora se não existir). */
export async function deleteFavoritesCover(key) {
  if (!key || !key.startsWith(FAVORITES_COVER_PREFIX)) return;
  try {
    await getClient().send(new DeleteObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key: key,
    }));
  } catch (err) {
    console.warn('[r2] falha ao remover capa de favoritos:', key, err.message);
  }
}
