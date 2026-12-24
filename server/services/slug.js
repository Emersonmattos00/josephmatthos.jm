// server/services/slug.js
// ----------------------------------------------------------------------------
// Slug pt-BR idêntico ao do migrate-catalog-to-neon.mjs (fonte única de
// comportamento entre migração e administração).
// ----------------------------------------------------------------------------

export const slugify = (text) =>
  String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
    .replace(/-+$/g, '');
