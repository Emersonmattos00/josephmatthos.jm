import { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  Disc3,
  ListMusic,
  Package,
  Receipt,
  Globe,
  Heart,
  Headphones,
  TrendingUp,
  AlertTriangle,
  Users,
  Download,
} from 'lucide-react';
import AdminUsers from './AdminUsers';
import { formatPrice, formatDate, formatSeconds, parseDuration, albumPlaceholder } from '../utils/format';

const TABS = [
  { id: 'tracks', label: 'Faixas', icon: ListMusic },
  { id: 'albums', label: 'Álbuns', icon: Disc3 },
  { id: 'products', label: 'Produtos', icon: Package },
  { id: 'orders', label: 'Pedidos', icon: Receipt },
  { id: 'users', label: 'Usuários', icon: Users },
  { id: 'site', label: 'Site', icon: Globe },
];

const CATEGORIES = ['Vestuário', 'Mídia física', 'Impressos', 'Acessórios', 'Outro'];
const ORDER_STATUSES = ['Pago', 'Enviado', 'Entregue', 'Cancelado'];
const DURATION_REGEX = /^\d{1,3}:[0-5]\d$/;

/** URL aceitável para áudio/capa/banner: http(s) ou caminho local. Bloqueia
 *  javascript:, data:text/html etc. vindos de dados salvos/importados. */
const isSafeUrl = (value) => {
  const v = String(value || '').trim();
  if (!v) return true;
  if (v.startsWith('/') && !v.startsWith('//')) return true;
  try {
    const url = new URL(v);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

const inputClass =
  'w-full bg-[#0d0d10] border border-[#27272e] focus:border-green-500 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none transition';

/** Campo de formulário com rótulo associado e mensagem de erro (role=alert). */
function Field({ id, label, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-[11px] text-zinc-300 mb-1">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-[10px] text-zinc-500 mt-1">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-[10px] text-red-400 mt-1">
          {error}
        </p>
      )}
    </div>
  );
}

function Checkbox({ id, label, checked, onChange }) {
  return (
    <label
      htmlFor={id}
      className="flex items-center gap-2 text-[11px] text-zinc-300 cursor-pointer select-none"
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="w-3.5 h-3.5 accent-[#1db954]"
      />
      {label}
    </label>
  );
}

function FormShell({ title, onCancel, onSubmit, children }) {
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="bg-[#121215] border border-[#2a2a31] rounded-2xl p-5 mb-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold text-white">{title}</h3>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancelar edição"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-[#1e1e24] transition"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
      {children}
      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-medium text-zinc-300 border border-[#2c2c34] hover:border-zinc-400 px-4 py-2 rounded-lg transition"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 bg-[#1db954] hover:bg-[#1ed760] text-white text-xs font-semibold px-4 py-2 rounded-lg transition"
        >
          <Save className="w-3.5 h-3.5" aria-hidden="true" /> Salvar
        </button>
      </div>
    </form>
  );
}

function TableShell({ head, children }) {
  return (
    <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs min-w-[640px]">
        <thead className="sticky top-0 z-10 bg-[#0a0a0c]">
          <tr className="border-b border-[#1f1f24] text-[11px] text-zinc-400">
            {head.map((h) => (
              <th key={h} scope="col" className="py-3 px-4 font-medium whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1b1b20]">{children}</tbody>
      </table>
    </div>
  );
}

function EmptyRow({ colSpan, message }) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-10 px-4 text-center text-zinc-400">
        {message}
      </td>
    </tr>
  );
}

function ActionButtons({ onEdit, onDelete, editLabel, deleteLabel }) {
  return (
    <div className="flex gap-1 justify-end">
      <button
        type="button"
        onClick={onEdit}
        aria-label={editLabel}
        className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-[#1e1e24] transition"
      >
        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={deleteLabel}
        className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-red-400 hover:bg-[#1e1e24] transition"
      >
        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

const PublishedBadge = ({ published }) => (
  <span
    className={`text-[10px] px-2 py-0.5 rounded-full border whitespace-nowrap ${
      published
        ? 'text-emerald-400 border-emerald-500/40'
        : 'text-zinc-400 border-[#2c2c34]'
    }`}
  >
    {published ? 'Publicado' : 'Rascunho'}
  </span>
);

/**
 * Painel administrativo com estatísticas calculadas dos dados reais
 * (antes: "Reproduções: 92" fixo no código) e CRUD completo nas abas
 * Faixas, Álbuns, Produtos e Pedidos (antes: abas mortas) + configuração
 * do conteúdo do site.
 */
export default function AdminPanel({
  tracks,
  albums,
  products,
  orders,
  siteConfig,
  favoritesCount,
  onSaveTrack,
  onDeleteTrack,
  onSaveAlbum,
  onDeleteAlbum,
  onSaveProduct,
  onDeleteProduct,
  onUpdateOrderStatus,
  onDeleteOrder,
  onUpdateSiteConfig,
}) {
  const [tab, setTab] = useState('tracks');

  // ---- Estatísticas reais ----
  const totalPlays = tracks.reduce((sum, t) => sum + (Number(t.plays) || 0), 0);
  const revenue = orders
    .filter((o) => o.status !== 'Cancelado')
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const lowStock = products.filter((p) => Number.isFinite(Number(p.stock)) && Number(p.stock) <= 3);
  const stats = [
    { label: 'Reproduções', value: totalPlays, icon: Headphones },
    { label: 'Faixas', value: tracks.length, icon: ListMusic },
    { label: 'Favoritos salvos', value: favoritesCount, icon: Heart },
    { label: 'Pedidos', value: orders.length, icon: Receipt },
    { label: 'Receita', value: formatPrice(revenue), icon: TrendingUp },
    { label: 'Estoque baixo', value: lowStock.length, icon: AlertTriangle },
  ];

  // ---- Estado dos formulários ----
  const [trackForm, setTrackForm] = useState(null);
  const [trackErrors, setTrackErrors] = useState({});
  const [albumForm, setAlbumForm] = useState(null);
  const [albumErrors, setAlbumErrors] = useState({});
  const [productForm, setProductForm] = useState(null);
  const [productErrors, setProductErrors] = useState({});
  const [siteForm, setSiteForm] = useState(null);
  const [siteErrors, setSiteErrors] = useState({});

  const openTrackForm = (track = null) => {
    setTrackErrors({});
    setTrackForm(
      track
        ? {
            id: track.id,
            title: track.title,
            album: track.album || '',
            durationText: formatSeconds(parseDuration(track.duration)),
            order: track.order ?? 1,
            audioUrl: track.audioUrl || '',
            coverUrl: track.coverUrl || '',
            featured: Boolean(track.featured),
            published: track.published !== false,
          }
        : { id: null, title: '', album: '', durationText: '3:00', order: 1, audioUrl: '', coverUrl: '', featured: false, published: true }
    );
  };

  const submitTrackForm = (e) => {
    e.preventDefault();
    const errors = {};
    if (!trackForm.title.trim()) errors.title = 'Informe o título da faixa.';
    if (!DURATION_REGEX.test(trackForm.durationText.trim()))
      errors.durationText = 'Use o formato m:ss (ex.: 3:45).';
    const orderNum = Number(trackForm.order);
    if (!Number.isInteger(orderNum) || orderNum < 1) errors.order = 'Ordem deve ser um número a partir de 1.';
    if (!isSafeUrl(trackForm.audioUrl)) errors.audioUrl = 'Use um endereço http(s) válido.';
    if (!isSafeUrl(trackForm.coverUrl)) errors.coverUrl = 'Use um endereço http(s) válido.';
    if (
      trackForm.album &&
      tracks.some(
        (t) => t.id !== trackForm.id && t.album === trackForm.album && Number(t.order) === orderNum
      )
    ) {
      errors.order = 'Já existe uma faixa nesta ordem do álbum.';
    }
    setTrackErrors(errors);
    if (Object.keys(errors).length) return;
    const [minutes, seconds] = trackForm.durationText.trim().split(':').map(Number);
    onSaveTrack(
      {
        title: trackForm.title.trim(),
        album: trackForm.album,
        duration: minutes * 60 + seconds,
        order: orderNum,
        audioUrl: trackForm.audioUrl.trim(),
        coverUrl: trackForm.coverUrl.trim(),
        featured: trackForm.featured,
        published: trackForm.published,
      },
      trackForm.id
    );
    setTrackForm(null);
  };

  const openAlbumForm = (album = null) => {
    setAlbumErrors({});
    setAlbumForm(
      album
        ? {
            id: album.id,
            title: album.title,
            year: album.year ?? new Date().getFullYear(),
            description: album.description || '',
            cover: album.cover || '',
            published: album.published !== false,
          }
        : { id: null, title: '', year: new Date().getFullYear(), description: '', cover: '', published: true }
    );
  };

  const submitAlbumForm = (e) => {
    e.preventDefault();
    const errors = {};
    if (!albumForm.title.trim()) errors.title = 'Informe o título do álbum.';
    const yearNum = Number(albumForm.year);
    if (!Number.isInteger(yearNum) || yearNum < 1900 || yearNum > 2100)
      errors.year = 'Ano entre 1900 e 2100.';
    if (!isSafeUrl(albumForm.cover)) errors.cover = 'Use um endereço http(s) válido.';
    if (
      albums.some(
        (a) =>
          a.id !== albumForm.id &&
          a.title.trim().toLowerCase() === albumForm.title.trim().toLowerCase()
      )
    ) {
      errors.title = 'Já existe um álbum com este título.';
    }
    setAlbumErrors(errors);
    if (Object.keys(errors).length) return;
    onSaveAlbum(
      {
        title: albumForm.title.trim(),
        year: yearNum,
        description: albumForm.description.trim(),
        cover: albumForm.cover.trim(),
        published: albumForm.published,
      },
      albumForm.id
    );
    setAlbumForm(null);
  };

  const openProductForm = (product = null) => {
    setProductErrors({});
    setProductForm(
      product
        ? {
            id: product.id,
            name: product.name,
            description: product.description || '',
            category: product.category || CATEGORIES[0],
            price: product.price,
            stock: product.stock,
            imageUrl: product.imageUrl || '',
            published: product.published !== false,
          }
        : { id: null, name: '', description: '', category: CATEGORIES[0], price: '', stock: '', imageUrl: '', published: true }
    );
  };

  const submitProductForm = (e) => {
    e.preventDefault();
    const errors = {};
    if (!productForm.name.trim()) errors.name = 'Informe o nome do produto.';
    const price = Number(productForm.price);
    if (!productForm.price || !Number.isFinite(price) || price <= 0)
      errors.price = 'Preço deve ser maior que zero.';
    const stock = Number(productForm.stock);
    if (productForm.stock === '' || Number.isNaN(stock) || stock < 0 || !Number.isInteger(stock))
      errors.stock = 'Estoque deve ser um número inteiro a partir de 0.';
    if (!isSafeUrl(productForm.imageUrl)) errors.imageUrl = 'Use um endereço http(s) válido.';
    setProductErrors(errors);
    if (Object.keys(errors).length) return;
    onSaveProduct(
      {
        name: productForm.name.trim(),
        description: productForm.description.trim(),
        category: productForm.category,
        price,
        stock,
        imageUrl: productForm.imageUrl.trim(),
        published: productForm.published,
      },
      productForm.id
    );
    setProductForm(null);
  };

  const openSiteForm = () => {
    setSiteErrors({});
    setSiteForm({
      artistName: '',
      heroTitle: '',
      heroSubtitle: '',
      bannerUrl: '',
      aboutTitle: '',
      aboutText: '',
      footerText: '',
      ...siteConfig,
    });
  };

  const submitSiteForm = (e) => {
    e.preventDefault();
    const errors = {};
    if (!siteForm.artistName.trim()) errors.artistName = 'Informe o nome do artista.';
    if (!siteForm.heroTitle.trim()) errors.heroTitle = 'Informe o título do banner.';
    if (!isSafeUrl(siteForm.bannerUrl)) errors.bannerUrl = 'Use um endereço http(s) válido.';
    setSiteErrors(errors);
    if (Object.keys(errors).length) return;
    onUpdateSiteConfig({
      artistName: siteForm.artistName.trim(),
      heroTitle: siteForm.heroTitle.trim(),
      heroSubtitle: siteForm.heroSubtitle.trim(),
      bannerUrl: siteForm.bannerUrl.trim(),
      aboutTitle: siteForm.aboutTitle.trim(),
      aboutText: siteForm.aboutText.trim(),
      footerText: siteForm.footerText.trim(),
    });
    setSiteForm(null);
  };

  const confirmDelete = (message, action) => {
    if (window.confirm(message)) action();
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-6xl mx-auto">
      <h1 className="text-lg font-extrabold text-white mb-1">Painel administrativo</h1>
      <p className="text-xs text-zinc-400 mb-5">
        Estatísticas calculadas dos dados reais do catálogo.
      </p>

      {/* Estatísticas */}
      <section aria-label="Estatísticas" className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-[#121215] border border-[#1f1f24] rounded-xl px-4 py-3.5"
            >
              <Icon className="w-4 h-4 text-green-400 mb-2" aria-hidden="true" />
              <p className="text-sm font-extrabold text-white leading-none">{stat.value}</p>
              <p className="text-[10px] text-zinc-400 mt-1.5">{stat.label}</p>
            </div>
          );
        })}
      </section>

      {/* Abas */}
      <div role="tablist" aria-label="Seções do painel" className="flex gap-1.5 mb-5 flex-wrap">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`tab-${item.id}`}
              aria-selected={active}
              aria-controls={`panel-${item.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setTab(item.id)}
              onKeyDown={(e) => {
                const idx = TABS.findIndex((t) => t.id === item.id);
                let next = null;
                if (e.key === 'ArrowRight') next = TABS[(idx + 1) % TABS.length];
                if (e.key === 'ArrowLeft') next = TABS[(idx - 1 + TABS.length) % TABS.length];
                if (e.key === 'Home') next = TABS[0];
                if (e.key === 'End') next = TABS[TABS.length - 1];
                if (next) {
                  e.preventDefault();
                  setTab(next.id);
                  document.getElementById(`tab-${next.id}`)?.focus();
                }
              }}
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-2 rounded-xl transition ${
                active
                  ? 'bg-[#0d2b18] text-white'
                  : 'text-zinc-400 hover:text-white hover:bg-[#18181c]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" /> {item.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {/* ================= FAIXAS ================= */}
        {tab === 'tracks' && (
          <div>
            {!trackForm && (
              <button
                type="button"
                onClick={() => openTrackForm()}
                className="mb-5 inline-flex items-center gap-1.5 bg-[#1db954] hover:bg-[#1ed760] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Nova faixa
              </button>
            )}
            {trackForm && (
              <FormShell
                title={trackForm.id ? `Editar faixa #${trackForm.id}` : 'Nova faixa'}
                onCancel={() => setTrackForm(null)}
                onSubmit={submitTrackForm}
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field id="track-title" label="Título *" error={trackErrors.title}>
                    <input
                      id="track-title"
                      type="text"
                      value={trackForm.title}
                      onChange={(e) => setTrackForm({ ...trackForm, title: e.target.value })}
                      aria-invalid={Boolean(trackErrors.title)}
                      placeholder="Ex.: A Verdade Mente?"
                      className={inputClass}
                    />
                  </Field>
                  <Field id="track-album" label="Álbum" hint="Deixe vazio para tratar como single.">
                    <select
                      id="track-album"
                      value={trackForm.album}
                      onChange={(e) => setTrackForm({ ...trackForm, album: e.target.value })}
                      className={inputClass}
                    >
                      <option value="">Sem álbum (single)</option>
                      {trackForm.album && !albums.some((a) => a.title === trackForm.album) && (
                        <option value={trackForm.album}>{trackForm.album} (atual)</option>
                      )}
                      {albums.map((album) => (
                        <option key={album.id} value={album.title}>
                          {album.title}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field id="track-duration" label="Duração (m:ss) *" error={trackErrors.durationText}>
                    <input
                      id="track-duration"
                      type="text"
                      inputMode="numeric"
                      value={trackForm.durationText}
                      onChange={(e) => setTrackForm({ ...trackForm, durationText: e.target.value })}
                      aria-invalid={Boolean(trackErrors.durationText)}
                      placeholder="3:45"
                      className={inputClass}
                    />
                  </Field>
                  <Field id="track-order" label="Ordem no álbum" error={trackErrors.order}>
                    <input
                      id="track-order"
                      type="number"
                      min="1"
                      value={trackForm.order}
                      onChange={(e) => setTrackForm({ ...trackForm, order: e.target.value })}
                      aria-invalid={Boolean(trackErrors.order)}
                      className={inputClass}
                    />
                  </Field>
                  <Field
                    id="track-audio"
                    label="Endereço do áudio (MP3)"
                    hint="Com MP3 cadastrado o player toca o arquivo real; sem, simula o tempo." error={trackErrors.audioUrl}
                  >
                    <input
                      id="track-audio"
                      type="url"
                      value={trackForm.audioUrl}
                      onChange={(e) => setTrackForm({ ...trackForm, audioUrl: e.target.value })}
                      placeholder="https://…/faixa.mp3"
                      className={inputClass}
                    />
                  </Field>
                  <Field id="track-cover" label="Capa da faixa (URL)" error={trackErrors.coverUrl}>
                    <input
                      id="track-cover"
                      type="url"
                      value={trackForm.coverUrl}
                      onChange={(e) => setTrackForm({ ...trackForm, coverUrl: e.target.value })}
                      placeholder="https://…/capa.jpg"
                      className={inputClass}
                    />
                  </Field>
                </div>
                <div className="flex gap-5">
                  <Checkbox
                    id="track-featured"
                    label="Destaque"
                    checked={trackForm.featured}
                    onChange={(e) => setTrackForm({ ...trackForm, featured: e.target.checked })}
                  />
                  <Checkbox
                    id="track-published"
                    label="Publicada (visível no site)"
                    checked={trackForm.published}
                    onChange={(e) => setTrackForm({ ...trackForm, published: e.target.checked })}
                  />
                </div>
              </FormShell>
            )}
            <TableShell head={['Ordem', 'Faixa', 'Álbum', 'Duração', 'Plays', 'Status', '']}>
              {tracks.length === 0 ? (
                <EmptyRow colSpan={7} message="Nenhuma faixa cadastrada. Clique em “Nova faixa”." />
              ) : (
                tracks.map((track) => (
                  <tr key={track.id} className="hover:bg-[#18181d] transition">
                    <td className="py-3 px-4 text-zinc-400">{track.order}</td>
                    <td className="py-3 px-4 font-medium text-white">
                      {track.title}
                      {track.featured && (
                        <span className="ml-2 text-[9px] text-green-300 border border-green-500/40 rounded-full px-1.5 py-0.5">
                          destaque
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-zinc-400">{track.album || 'Single'}</td>
                    <td className="py-3 px-4 text-zinc-400">
                      {formatSeconds(parseDuration(track.duration))}
                    </td>
                    <td className="py-3 px-4 text-zinc-400">{Number(track.plays) || 0}</td>
                    <td className="py-3 px-4">
                      <PublishedBadge published={track.published !== false} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                      {track.audioUrl && (
                        <a
                          href={track.audioUrl}
                          download={`${track.title}.mp3`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Baixar ${track.title}`}
                          title="Baixar música"
                          className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-[#27272a] transition"
                        >
                          <Download className="w-4 h-4" aria-hidden="true" />
                        </a>
                      )}
                      <ActionButtons
                        onEdit={() => openTrackForm(track)}
                        onDelete={() =>
                          confirmDelete(
                            `Excluir a faixa "${track.title}"? Os plays registrados serão perdidos.`,
                            () => onDeleteTrack(track)
                          )
                        }
                        editLabel={`Editar faixa ${track.title}`}
                        deleteLabel={`Excluir faixa ${track.title}`}
                      />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </TableShell>
          </div>
        )}

        {/* ================= ÁLBUNS ================= */}
        {tab === 'albums' && (
          <div>
            {!albumForm && (
              <button
                type="button"
                onClick={() => openAlbumForm()}
                className="mb-5 inline-flex items-center gap-1.5 bg-[#1db954] hover:bg-[#1ed760] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Novo álbum
              </button>
            )}
            {albumForm && (
              <FormShell
                title={albumForm.id ? `Editar álbum #${albumForm.id}` : 'Novo álbum'}
                onCancel={() => setAlbumForm(null)}
                onSubmit={submitAlbumForm}
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field id="album-title" label="Título *" error={albumErrors.title}>
                    <input
                      id="album-title"
                      type="text"
                      value={albumForm.title}
                      onChange={(e) => setAlbumForm({ ...albumForm, title: e.target.value })}
                      aria-invalid={Boolean(albumErrors.title)}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="album-year" label="Ano de lançamento *" error={albumErrors.year}>
                    <input
                      id="album-year"
                      type="number"
                      min="1900"
                      max="2100"
                      value={albumForm.year}
                      onChange={(e) => setAlbumForm({ ...albumForm, year: e.target.value })}
                      aria-invalid={Boolean(albumErrors.year)}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="album-cover" label="Capa (URL)" hint="Sem URL, o site gera uma capa com as iniciais." error={albumErrors.cover}>
                    <input
                      id="album-cover"
                      type="url"
                      value={albumForm.cover}
                      onChange={(e) => setAlbumForm({ ...albumForm, cover: e.target.value })}
                      placeholder="https://…/capa.jpg"
                      className={inputClass}
                    />
                  </Field>
                  <Field id="album-description" label="Descrição">
                    <input
                      id="album-description"
                      type="text"
                      value={albumForm.description}
                      onChange={(e) => setAlbumForm({ ...albumForm, description: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                </div>
                <Checkbox
                  id="album-published"
                  label="Publicado (visível no site)"
                  checked={albumForm.published}
                  onChange={(e) => setAlbumForm({ ...albumForm, published: e.target.checked })}
                />
              </FormShell>
            )}
            <TableShell head={['Capa', 'Álbum', 'Ano', 'Faixas', 'Status', '']}>
              {albums.length === 0 ? (
                <EmptyRow colSpan={6} message="Nenhum álbum cadastrado." />
              ) : (
                albums.map((album) => (
                  <tr key={album.id} className="hover:bg-[#18181d] transition">
                    <td className="py-3 px-4">
                      <img
                        src={album.cover || albumPlaceholder(album.title)}
                        alt=""
                        width={36}
                        height={36}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          if (!e.currentTarget.src.startsWith('data:')) {
                            e.currentTarget.src = albumPlaceholder(album.title);
                          }
                        }}
                        className="w-9 h-9 rounded-md object-cover bg-[#1f1f26]"
                      />
                    </td>
                    <td className="py-3 px-4 font-medium text-white">{album.title}</td>
                    <td className="py-3 px-4 text-zinc-400">{album.year}</td>
                    <td className="py-3 px-4 text-zinc-400">
                      {
                        tracks.filter(
                          (t) =>
                            t.albumId === album.id ||
                            (t.albumId == null && t.album === album.title)
                        ).length
                      }
                    </td>
                    <td className="py-3 px-4">
                      <PublishedBadge published={album.published !== false} />
                    </td>
                    <td className="py-3 px-4">
                      <ActionButtons
                        onEdit={() => openAlbumForm(album)}
                        onDelete={() =>
                          confirmDelete(
                            `Excluir o álbum "${album.title}"? As faixas dele ficarão sem álbum.`,
                            () => onDeleteAlbum(album)
                          )
                        }
                        editLabel={`Editar álbum ${album.title}`}
                        deleteLabel={`Excluir álbum ${album.title}`}
                      />
                    </td>
                  </tr>
                ))
              )}
            </TableShell>
          </div>
        )}

        {/* ================= PRODUTOS ================= */}
        {tab === 'products' && (
          <div>
            {!productForm && (
              <button
                type="button"
                onClick={() => openProductForm()}
                className="mb-5 inline-flex items-center gap-1.5 bg-[#1db954] hover:bg-[#1ed760] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Novo produto
              </button>
            )}
            {productForm && (
              <FormShell
                title={productForm.id ? `Editar produto #${productForm.id}` : 'Novo produto'}
                onCancel={() => setProductForm(null)}
                onSubmit={submitProductForm}
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field id="product-name" label="Nome *" error={productErrors.name}>
                    <input
                      id="product-name"
                      type="text"
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                      aria-invalid={Boolean(productErrors.name)}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="product-category" label="Categoria">
                    <select
                      id="product-category"
                      value={productForm.category}
                      onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                      className={inputClass}
                    >
                      {productForm.category && !CATEGORIES.includes(productForm.category) && (
                        <option value={productForm.category}>{productForm.category}</option>
                      )}
                      {CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field id="product-price" label="Preço (R$) *" error={productErrors.price}>
                    <input
                      id="product-price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={productForm.price}
                      onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                      aria-invalid={Boolean(productErrors.price)}
                      placeholder="89.90"
                      className={inputClass}
                    />
                  </Field>
                  <Field id="product-stock" label="Estoque *" error={productErrors.stock}>
                    <input
                      id="product-stock"
                      type="number"
                      min="0"
                      step="1"
                      value={productForm.stock}
                      onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                      aria-invalid={Boolean(productErrors.stock)}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="product-image" label="Imagem (URL)" hint="Sem URL, o site gera uma imagem com as iniciais." error={productErrors.imageUrl}>
                    <input
                      id="product-image"
                      type="url"
                      value={productForm.imageUrl}
                      onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="product-description" label="Descrição">
                    <input
                      id="product-description"
                      type="text"
                      value={productForm.description}
                      onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                </div>
                <Checkbox
                  id="product-published"
                  label="Publicado (visível na loja)"
                  checked={productForm.published}
                  onChange={(e) => setProductForm({ ...productForm, published: e.target.checked })}
                />
              </FormShell>
            )}
            <TableShell head={['Produto', 'Categoria', 'Preço', 'Estoque', 'Status', '']}>
              {products.length === 0 ? (
                <EmptyRow colSpan={6} message="Nenhum produto cadastrado." />
              ) : (
                products.map((product) => (
                  <tr key={product.id} className="hover:bg-[#18181d] transition">
                    <td className="py-3 px-4 font-medium text-white">{product.name}</td>
                    <td className="py-3 px-4 text-zinc-400">{product.category}</td>
                    <td className="py-3 px-4 text-zinc-400">{formatPrice(product.price)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={
                          product.stock <= 0
                            ? 'text-red-400 font-semibold'
                            : product.stock <= 3
                            ? 'text-amber-400 font-semibold'
                            : 'text-zinc-400'
                        }
                      >
                        {product.stock}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <PublishedBadge published={product.published !== false} />
                    </td>
                    <td className="py-3 px-4">
                      <ActionButtons
                        onEdit={() => openProductForm(product)}
                        onDelete={() =>
                          confirmDelete(`Excluir o produto "${product.name}"?`, () =>
                            onDeleteProduct(product)
                          )
                        }
                        editLabel={`Editar produto ${product.name}`}
                        deleteLabel={`Excluir produto ${product.name}`}
                      />
                    </td>
                  </tr>
                ))
              )}
            </TableShell>
          </div>
        )}

        {/* ================= PEDIDOS ================= */}
        {tab === 'orders' && (
          <TableShell head={['Pedido', 'Comprador', 'Itens', 'Total', 'Data', 'Status', '']}>
            {orders.length === 0 ? (
              <EmptyRow colSpan={7} message="Nenhum pedido ainda — as compras feitas na loja aparecem aqui." />
            ) : (
              orders
                .slice()
                .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0))
                .map((order) => (
                  <tr key={order.id} className="hover:bg-[#18181d] transition">
                    <td className="py-3 px-4 font-semibold text-white">#{order.id}</td>
                    <td className="py-3 px-4 text-zinc-300">{order.buyer}</td>
                    <td className="py-3 px-4 text-zinc-400">
                      {(Array.isArray(order.items) ? order.items : [])
                        .map((item) => `${item.qty ?? 1}× ${item.name ?? ''}`)
                        .join(', ')}
                    </td>
                    <td className="py-3 px-4 text-white font-medium">{formatPrice(order.total)}</td>
                    <td className="py-3 px-4 text-zinc-400 whitespace-nowrap">{formatDate(order.date)}</td>
                    <td className="py-3 px-4">
                      <select
                        value={order.status}
                        onChange={(e) => onUpdateOrderStatus(order.id, e.target.value)}
                        aria-label={`Status do pedido ${order.id}`}
                        className="bg-[#0d0d10] border border-[#27272e] rounded-lg px-2 py-1.5 text-[11px] text-white focus:outline-none focus:border-green-500"
                      >
                        {ORDER_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            confirmDelete(`Excluir o pedido #${order.id}?`, () => onDeleteOrder(order.id))
                          }
                          aria-label={`Excluir pedido ${order.id}`}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-red-400 hover:bg-[#1e1e24] transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
            )}
          </TableShell>
        )}

        {/* ================= USUÁRIOS ================= */}
        {tab === 'users' && <AdminUsers />}

        {/* ================= SITE ================= */}
        {tab === 'site' && (
          <div>
            {!siteForm && (
              <button
                type="button"
                onClick={openSiteForm}
                className="mb-5 inline-flex items-center gap-1.5 bg-[#1db954] hover:bg-[#1ed760] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" /> Editar conteúdo do site
              </button>
            )}
            {siteForm && (
              <FormShell
                title="Conteúdo do site"
                onCancel={() => setSiteForm(null)}
                onSubmit={submitSiteForm}
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field id="site-artist" label="Nome do artista *" error={siteErrors.artistName}>
                    <input
                      id="site-artist"
                      type="text"
                      value={siteForm.artistName}
                      onChange={(e) => setSiteForm({ ...siteForm, artistName: e.target.value })}
                      aria-invalid={Boolean(siteErrors.artistName)}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="site-hero-title" label="Título do banner *" error={siteErrors.heroTitle}>
                    <input
                      id="site-hero-title"
                      type="text"
                      value={siteForm.heroTitle}
                      onChange={(e) => setSiteForm({ ...siteForm, heroTitle: e.target.value })}
                      aria-invalid={Boolean(siteErrors.heroTitle)}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="site-banner" label="Banner (URL)" error={siteErrors.bannerUrl}>
                    <input
                      id="site-banner"
                      type="url"
                      value={siteForm.bannerUrl}
                      onChange={(e) => setSiteForm({ ...siteForm, bannerUrl: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="site-hero-subtitle" label="Subtítulo do banner">
                    <input
                      id="site-hero-subtitle"
                      type="text"
                      value={siteForm.heroSubtitle}
                      onChange={(e) => setSiteForm({ ...siteForm, heroSubtitle: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="site-about-title" label="Título da seção Sobre">
                    <input
                      id="site-about-title"
                      type="text"
                      value={siteForm.aboutTitle}
                      onChange={(e) => setSiteForm({ ...siteForm, aboutTitle: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                  <Field id="site-footer" label="Rodapé">
                    <input
                      id="site-footer"
                      type="text"
                      value={siteForm.footerText}
                      onChange={(e) => setSiteForm({ ...siteForm, footerText: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                </div>
                <Field id="site-about-text" label="Texto da seção Sobre">
                  <textarea
                    id="site-about-text"
                    rows="3"
                    value={siteForm.aboutText}
                    onChange={(e) => setSiteForm({ ...siteForm, aboutText: e.target.value })}
                    className={`${inputClass} resize-y`}
                  />
                </Field>
              </FormShell>
            )}
            <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-5 space-y-2 text-xs text-zinc-300">
              <p>
                <span className="text-zinc-500">Artista:</span> {siteConfig.artistName}
              </p>
              <p>
                <span className="text-zinc-500">Banner:</span> {siteConfig.heroTitle} — {siteConfig.heroSubtitle}
              </p>
              <p>
                <span className="text-zinc-500">Sobre:</span> {siteConfig.aboutText}
              </p>
              <p>
                <span className="text-zinc-500">Rodapé:</span> {siteConfig.footerText}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
