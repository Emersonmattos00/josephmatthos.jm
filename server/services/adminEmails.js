// E-mails do dono: todos entram como administrador (pedido de Emerson,
// 2026-12-31). ADMIN_EMAIL apenas acrescenta; nunca remove os do dono.
const DEFAULT_ADMIN_EMAILS =
  'emerson.mattos00@gmail.com,emerson.mattos01@gmail.com,emerson.mattos012@gmail.com,emerson.mattos073@gmail.com';

export const ADMIN_EMAILS = new Set(
  (DEFAULT_ADMIN_EMAILS + ',' + (process.env.ADMIN_EMAIL || ''))
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export const isAdminEmail = (email) =>
  ADMIN_EMAILS.has(String(email || '').trim().toLowerCase());
