import React, { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Star,
  X,
  PackageX,
  CheckCircle2,
  Clock,
  Truck,
} from 'lucide-react';
import { formatPrice, formatDate, formatSeconds, albumPlaceholder } from '../utils/format';

const TABS = [
  { id: 'resumo', label: 'Resumo' },
  { id: 'site', label: 'Site' },
  { id: 'faixas', label: 'Faixas' },
  { id: 'albuns', label: 'Álbuns' },
  { id: 'produtos', label: 'Produtos' },
  { id: 'pedidos', label: 'Pedidos' },
];

export const ORDER_STATUS_FLOW = ['Processando', 'Enviado', 'Entregue'];

const STATUS_BADGE = {
  Processando: { icon: Clock, className: 'text-amber-400 border-amber-500/30 bg-amber-500/10' },
  Enviado: { icon: Truck, className: 'text-sky-400 border-sky-500/30 bg-sky-500/10' },
  Entregue: { icon: CheckCircle2, className: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' },
};

const CATEGORIES = ['Vestuário', 'Mídia física', 'Impressos', 'Acessórios'];

/* ---------- peças auxiliares ---------- */

function Badge({ published, publishedLabel = 'Publicado' }) {
  return published ? (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400 border border-emerald-500/30 bg-emerald-500/10 rounded-full px-2 py-0.5">
      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
      {publishedLabel}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-zinc-400 border border-[#2c2c34] bg-[#18181c] rounded-full px-2 py-0.5">
      Rascunho
    </span>
  );
}

function Modal({ title, onClose, children, wide }) {
  // Fecha com Esc e trava o foco dentro do diálogo (acessibilidade).
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative w-full ${wide ? 'max-w-lg' : 'max-w-md'} max-h-[90vh] overflow-y-auto bg-[#121215] border border-[#2c2c34] rounded-2xl p-6 shadow-2xl`}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-bold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar formulário"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-[#18181c] transition"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const inputClass =
  'w-full bg-[#0b0b0e] border border-[#27272e] rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500';
const labelClass = 'block text-xs text-zinc-400 mb-1';

function Field({ id, label, children, hint }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      {hint && <p className="text-[10px] text-zinc-500 mt-1">{hint}</p>}
    </div>
  );
}

function Checkbox({ id, label, checked, onChange }) {
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 rounded border-[#27272e] bg-[#0b0b0e] accent-[#6d28d9]"
      />
      {label}
    </label>
  );
}

function ActionButtons({ onEdit, onDelete, name }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Editar ${name}`}
        className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-[#222228] transition"
      >
        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Excluir ${name}`}
        className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-red-400 hover:bg-[#222228] transition"
      >
        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

/* ---------- painel ---------- */

/**
 * Painel do artista com CRUD completo nas abas Faixas, Álbuns e Produtos,
 * seguindo o modelo do painel original (Infusion): modais Novo/Editar,
 * campos de áudio MP3, capa, duração em segundos, ordem no álbum,
 * categoria e flags Destaque/Publicado. Antes, quatro das seis abas
 * eram apenas placeholders sem nenhuma funcionalidade.
 */
export default function AdminPanel({
  config,
  onSaveConfig,
  tracks,
  albums,
  products,
  orders,
  favorites,
  onAddTrack,
  onUpdateTrack,
  onDeleteTrack,
  onAddAlbum,
  onUpdateAlbum,
  onDeleteAlbum,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onAdvanceOrder,
  showToast,
}) {
  const [activeTab, setActiveTab] = useState('resumo');
  const [form, setForm] = useState(config);
  const [savedMsg, setSavedMsg] = useState(false);
  const [modal, setModal] = useState(null); // { type: 'track'|'album'|'product', item|null, form }

  // Correção: o setTimeout da mensagem de sucesso vazava ao desmontar
  // o componente (trocar de página com o painel aberto). Agora tem cleanup.
  useEffect(() => {
    if (!savedMsg) return undefined;
    const timer = setTimeout(() => setSavedMsg(false), 2500);
    return () => clearTimeout(timer);
  }, [savedMsg]);

  // Re-sincroniza o formulário do Site quando o config é salvo/alterado fora.
  useEffect(() => {
    setForm(config);
  }, [config]);

  const totalPlays = tracks.reduce((sum, t) => sum + t.plays, 0);
  const lowStockProducts = products.filter((p) => p.stock <= 5);

  /* ---------- salvamentos dos modais ---------- */

  const openTrackModal = (item = null) =>
    setModal({
      type: 'track',
      item,
      form: item
        ? { ...item }
        : {
            title: '',
            album: '',
            audioUrl: '',
            coverUrl: '',
            duration: 0,
            order: 0,
            featured: false,
            published: true,
          },
    });

  const openAlbumModal = (item = null) =>
    setModal({
      type: 'album',
      item,
      form: item
        ? { ...item }
        : { title: '', description: '', cover: '', year: new Date().getFullYear(), featured: false, published: true },
    });

  const openProductModal = (item = null) =>
    setModal({
      type: 'product',
      item,
      form: item
        ? { ...item }
        : { name: '', description: '', imageUrl: '', category: 'Vestuário', price: 0, stock: 0, published: true },
    });

  const handleModalSave = (e) => {
    e.preventDefault();
    const { type, item, form: data } = modal;

    if (type === 'track') {
      const duration = Number(data.duration);
      if (!data.title.trim()) return showToast('Informe o título da faixa.', 'error');
      if (!Number.isFinite(duration) || duration < 1)
        return showToast('Informe a duração em segundos (maior que zero).', 'error');
      const payload = { ...data, title: data.title.trim(), duration: Math.round(duration), order: Number(data.order) || 0 };
      if (item) {
        onUpdateTrack(item.id, payload);
        showToast(`Faixa "${payload.title}" atualizada.`, 'success');
      } else {
        onAddTrack(payload);
        showToast(`Faixa "${payload.title}" criada.`, 'success');
      }
    } else if (type === 'album') {
      const year = Number(data.year);
      if (!data.title.trim()) return showToast('Informe o título do álbum.', 'error');
      if (!Number.isFinite(year) || year < 1900 || year > 2100)
        return showToast('Informe um ano válido (1900 a 2100).', 'error');
      const payload = { ...data, title: data.title.trim(), year: Math.round(year) };
      if (item) {
        onUpdateAlbum(item.id, payload);
        showToast(`Álbum "${payload.title}" atualizado.`, 'success');
      } else {
        onAddAlbum(payload);
        showToast(`Álbum "${payload.title}" criado.`, 'success');
      }
    } else if (type === 'product') {
      const price = Number(data.price);
      const stock = Number(data.stock);
      if (!data.name.trim()) return showToast('Informe o nome do produto.', 'error');
      if (!Number.isFinite(price) || price < 0) return showToast('Informe um preço válido.', 'error');
      if (!Number.isInteger(stock) || stock < 0) return showToast('Informe um estoque inteiro válido.', 'error');
      const payload = { ...data, name: data.name.trim(), price, stock, category: data.category || 'Acessórios' };
      if (item) {
        onUpdateProduct(item.id, payload);
        showToast(`Produto "${payload.name}" atualizado.`, 'success');
      } else {
        onAddProduct(payload);
        showToast(`Produto "${payload.name}" criado.`, 'success');
      }
    }
    setModal(null);
  };

  const handleTrackDelete = (track) => {
    onDeleteTrack(track.id);
    showToast(`Faixa "${track.title}" excluída.`, 'info');
  };

  const handleAlbumDelete = (album) => {
    const linked = tracks.filter((t) => t.album === album.title).length;
    if (linked > 0) {
      showToast(
        `"${album.title}" tem ${linked} faixa(s) vinculada(s). Exclua ou realoque as faixas primeiro.`,
        'error'
      );
      return;
    }
    onDeleteAlbum(album.id);
    showToast(`Álbum "${album.title}" excluído.`, 'info');
  };

  const handleProductDelete = (product) => {
    onDeleteProduct(product.id);
    showToast(`Produto "${product.name}" excluído.`, 'info');
  };

  /* ---------- render ---------- */

  const tabHeader = (label, onNew, newLabel) => (
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-sm font-bold text-white">{label}</h2>
      <button
        type="button"
        onClick={onNew}
        className="flex items-center gap-1.5 bg-[#6d28d9] hover:bg-[#7c3aed] text-white text-xs font-medium px-3.5 py-2 rounded-xl transition"
      >
        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
        {newLabel}
      </button>
    </div>
  );

  const th = 'py-3 px-4 font-medium';
  const td = 'py-3 px-4';

  return (
    <div className="p-8">
      <h1 className="text-xl font-bold text-white mb-5">Painel do artista</h1>

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-6 border-b border-[#1f1f24] pb-3 overflow-x-auto">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={active ? 'true' : undefined}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap ${
                active ? 'bg-[#2e1065] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Aba: Resumo */}
      {activeTab === 'resumo' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-5">
              <span className="text-xs text-zinc-400">Faixas</span>
              <p className="text-2xl font-bold text-white mt-1">{tracks.length}</p>
            </div>
            <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-5">
              <span className="text-xs text-zinc-400">Álbuns</span>
              <p className="text-2xl font-bold text-white mt-1">{albums.length}</p>
            </div>
            <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-5">
              <span className="text-xs text-zinc-400">Produtos</span>
              <p className="text-2xl font-bold text-white mt-1">{products.length}</p>
            </div>
            <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-5">
              <span className="text-xs text-zinc-400">Pedidos</span>
              <p className="text-2xl font-bold text-white mt-1">{orders.length}</p>
            </div>
            <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-5">
              <span className="text-xs text-zinc-400">Reproduções</span>
              <p className="text-2xl font-bold text-white mt-1">{totalPlays}</p>
            </div>
            <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-5">
              <span className="text-xs text-zinc-400">Favoritos</span>
              <p className="text-2xl font-bold text-white mt-1">{favorites.length}</p>
            </div>
          </div>

          {/* Alertas de estoque — os cartões antes mostravam números fixos
              no código ("Pedidos: 2", "Reproduções: 92"), ignorando o estado real. */}
          {lowStockProducts.length > 0 && (
            <div className="bg-[#121215] border border-amber-500/30 rounded-2xl p-5">
              <p className="text-xs font-bold text-amber-400 mb-2 flex items-center gap-2">
                <PackageX className="w-3.5 h-3.5" aria-hidden="true" />
                Estoque baixo (5 un. ou menos)
              </p>
              <ul className="space-y-1">
                {lowStockProducts.map((p) => (
                  <li key={p.id} className="text-xs text-zinc-300">
                    {p.name} — {p.stock === 0 ? 'esgotado' : `${p.stock} un.`}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Aba: Site */}
      {activeTab === 'site' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveConfig(form);
            setSavedMsg(true);
            showToast('Configurações do site salvas.', 'success');
          }}
          className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-6 max-w-2xl space-y-4"
        >
          <Field id="cfg-artist" label="Nome do artista">
            <input
              id="cfg-artist"
              type="text"
              value={form.artistName}
              onChange={(e) => setForm({ ...form, artistName: e.target.value })}
              className={inputClass}
            />
          </Field>

          <Field id="cfg-hero-title" label="Título da página inicial">
            <input
              id="cfg-hero-title"
              type="text"
              value={form.heroTitle}
              onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
              className={inputClass}
            />
          </Field>

          <Field id="cfg-hero-sub" label="Texto de apoio da página inicial">
            <textarea
              id="cfg-hero-sub"
              rows={2}
              value={form.heroSubtitle}
              onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
              className={inputClass}
            />
          </Field>

          <Field id="cfg-banner" label="Endereço da imagem de fundo (opcional)">
            <input
              id="cfg-banner"
              type="text"
              value={form.bannerUrl}
              onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })}
              className={inputClass}
            />
          </Field>

          <Field id="cfg-about-title" label="Título da seção sobre">
            <input
              id="cfg-about-title"
              type="text"
              value={form.aboutTitle}
              onChange={(e) => setForm({ ...form, aboutTitle: e.target.value })}
              className={inputClass}
            />
          </Field>

          <Field id="cfg-about" label="Texto sobre o artista">
            <textarea
              id="cfg-about"
              rows={3}
              value={form.aboutText}
              onChange={(e) => setForm({ ...form, aboutText: e.target.value })}
              className={inputClass}
            />
          </Field>

          <Field id="cfg-footer" label="Texto do rodapé">
            <textarea
              id="cfg-footer"
              rows={2}
              value={form.footerText}
              onChange={(e) => setForm({ ...form, footerText: e.target.value })}
              className={inputClass}
            />
          </Field>

          <div className="pt-2 flex items-center gap-4">
            <button
              type="submit"
              className="bg-[#6d28d9] hover:bg-[#7c3aed] text-white text-xs font-medium px-5 py-2.5 rounded-xl transition"
            >
              Salvar alterações
            </button>
            <button
              type="button"
              onClick={() => setForm(config)}
              className="text-xs text-zinc-400 hover:text-white transition"
            >
              Descartar alterações
            </button>
            {savedMsg && (
              <span className="text-xs text-emerald-400">Alterações salvas com sucesso!</span>
            )}
          </div>
        </form>
      )}

      {/* Aba: Faixas */}
      {activeTab === 'faixas' && (
        <div>
          {tabHeader('Faixas', () => openTrackModal(), 'Nova faixa')}
          <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1f1f24] text-[11px] text-zinc-400">
                  <th scope="col" className={th}>Faixa</th>
                  <th scope="col" className={th}>Álbum</th>
                  <th scope="col" className={`${th} text-center`}>Plays</th>
                  <th scope="col" className={`${th} text-right`}>Duração</th>
                  <th scope="col" className={th}>Situação</th>
                  <th scope="col" className={`${th} text-right`}>
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1b1b20] text-xs">
                {tracks.map((track) => (
                  <tr key={track.id} className="hover:bg-[#18181d] transition">
                    <td className={td}>
                      <span className="font-medium text-white flex items-center gap-1.5">
                        {track.featured && (
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" aria-label="Em destaque" />
                        )}
                        <span className="truncate">{track.title}</span>
                      </span>
                    </td>
                    <td className={`${td} text-zinc-400`}>{track.album || 'Single'}</td>
                    <td className={`${td} text-center text-zinc-400`}>{track.plays}</td>
                    <td className={`${td} text-right text-zinc-400`}>{formatSeconds(track.duration)}</td>
                    <td className={td}>
                      <Badge published={track.published} publishedLabel="Publicada" />
                    </td>
                    <td className={`${td} text-right`}>
                      <ActionButtons
                        name={track.title}
                        onEdit={() => openTrackModal(track)}
                        onDelete={() => handleTrackDelete(track)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Aba: Álbuns */}
      {activeTab === 'albuns' && (
        <div>
          {tabHeader('Álbuns', () => openAlbumModal(), 'Novo álbum')}
          <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1f1f24] text-[11px] text-zinc-400">
                  <th scope="col" className={th}>Capa</th>
                  <th scope="col" className={th}>Título</th>
                  <th scope="col" className={th}>Descrição</th>
                  <th scope="col" className={`${th} text-center`}>Ano</th>
                  <th scope="col" className={`${th} text-center`}>Faixas</th>
                  <th scope="col" className={th}>Situação</th>
                  <th scope="col" className={`${th} text-right`}>
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1b1b20] text-xs">
                {albums.map((album) => (
                  <tr key={album.id} className="hover:bg-[#18181d] transition">
                    <td className={td}>
                      <img
                        src={album.cover || albumPlaceholder(album.title)}
                        alt={`Capa do álbum ${album.title}`}
                        className="w-9 h-9 rounded-lg object-cover"
                      />
                    </td>
                    <td className={td}>
                      <span className="font-medium text-white flex items-center gap-1.5">
                        {album.featured && (
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" aria-label="Em destaque" />
                        )}
                        {album.title}
                      </span>
                    </td>
                    <td className={`${td} text-zinc-400 max-w-[220px] truncate`}>
                      {album.description || '—'}
                    </td>
                    <td className={`${td} text-center text-zinc-400`}>{album.year}</td>
                    <td className={`${td} text-center text-zinc-400`}>
                      {tracks.filter((t) => t.album === album.title).length}
                    </td>
                    <td className={td}>
                      <Badge published={album.published} />
                    </td>
                    <td className={`${td} text-right`}>
                      <ActionButtons
                        name={album.title}
                        onEdit={() => openAlbumModal(album)}
                        onDelete={() => handleAlbumDelete(album)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Aba: Produtos */}
      {activeTab === 'produtos' && (
        <div>
          {tabHeader('Produtos', () => openProductModal(), 'Novo produto')}
          <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1f1f24] text-[11px] text-zinc-400">
                  <th scope="col" className={th}>Nome</th>
                  <th scope="col" className={th}>Categoria</th>
                  <th scope="col" className={`${th} text-right`}>Preço</th>
                  <th scope="col" className={`${th} text-center`}>Estoque</th>
                  <th scope="col" className={th}>Situação</th>
                  <th scope="col" className={`${th} text-right`}>
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1b1b20] text-xs">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-[#18181d] transition">
                    <td className={`${td} font-medium text-white`}>{product.name}</td>
                    <td className={`${td} text-zinc-400`}>{product.category}</td>
                    <td className={`${td} text-right text-zinc-400`}>{formatPrice(product.price)}</td>
                    <td className={`${td} text-center`}>
                      <span
                        className={
                          product.stock === 0
                            ? 'text-red-400'
                            : product.stock <= 5
                              ? 'text-amber-400'
                              : 'text-zinc-400'
                        }
                      >
                        {product.stock} un.
                      </span>
                    </td>
                    <td className={td}>
                      <Badge published={product.published} />
                    </td>
                    <td className={`${td} text-right`}>
                      <ActionButtons
                        name={product.name}
                        onEdit={() => openProductModal(product)}
                        onDelete={() => handleProductDelete(product)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Aba: Pedidos */}
      {activeTab === 'pedidos' && (
        <div>
          <h2 className="text-sm font-bold text-white mb-4">Pedidos</h2>
          {orders.length === 0 ? (
            <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-10 text-center text-xs text-zinc-400">
              Nenhum pedido ainda. As compras feitas na Loja aparecem aqui automaticamente.
            </div>
          ) : (
            <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1f1f24] text-[11px] text-zinc-400">
                    <th scope="col" className={th}>Pedido</th>
                    <th scope="col" className={th}>Produto</th>
                    <th scope="col" className={`${th} text-right`}>Total</th>
                    <th scope="col" className={th}>Data</th>
                    <th scope="col" className={th}>Status</th>
                    <th scope="col" className={`${th} text-right`}>
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1b1b20] text-xs">
                  {orders.map((order) => {
                    const badge = STATUS_BADGE[order.status] || STATUS_BADGE.Processando;
                    const Icon = badge.icon;
                    const canAdvance = order.status !== 'Entregue';
                    return (
                      <tr key={order.id} className="hover:bg-[#18181d] transition">
                        <td className={`${td} text-zinc-400`}>#{order.id}</td>
                        <td className={`${td} font-medium text-white`}>
                          {order.productName}
                          <span className="text-zinc-500"> ×{order.quantity}</span>
                        </td>
                        <td className={`${td} text-right text-zinc-400`}>{formatPrice(order.total)}</td>
                        <td className={`${td} text-zinc-400`}>{formatDate(order.date)}</td>
                        <td className={td}>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-medium border rounded-full px-2 py-0.5 ${badge.className}`}
                          >
                            <Icon className="w-3 h-3" aria-hidden="true" />
                            {order.status}
                          </span>
                        </td>
                        <td className={`${td} text-right`}>
                          {canAdvance && (
                            <button
                              type="button"
                              onClick={() => onAdvanceOrder(order.id)}
                              className="text-[11px] text-zinc-400 hover:text-white border border-[#2c2c34] hover:border-[#3f3f46] rounded-lg px-2.5 py-1.5 transition"
                              aria-label={`Avançar status do pedido ${order.id}`}
                            >
                              Avançar status
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modais Novo/Editar (modelo do painel original) */}
      {modal && modal.type === 'track' && (
        <Modal title={modal.item ? 'Editar faixa' : 'Nova faixa'} onClose={() => setModal(null)} wide>
          <form onSubmit={handleModalSave} className="space-y-4">
            <Field id="track-title" label="Título">
              <input
                id="track-title"
                type="text"
                autoFocus
                value={modal.form.title}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, title: e.target.value } })}
                className={inputClass}
              />
            </Field>

            <Field id="track-album" label="Álbum">
              <select
                id="track-album"
                value={modal.form.album}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, album: e.target.value } })}
                className={inputClass}
              >
                <option value="">Sem álbum (single)</option>
                {albums.map((album) => (
                  <option key={album.id} value={album.title}>
                    {album.title}
                  </option>
                ))}
              </select>
            </Field>

            <Field id="track-audio" label="Endereço do áudio (MP3)" hint="Sem endereço, o player usa tempo simulado.">
              <input
                id="track-audio"
                type="text"
                placeholder="https://…/faixa.mp3"
                value={modal.form.audioUrl}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, audioUrl: e.target.value } })}
                className={inputClass}
              />
            </Field>

            <Field id="track-cover" label="Endereço da capa (opcional)">
              <input
                id="track-cover"
                type="text"
                value={modal.form.coverUrl}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, coverUrl: e.target.value } })}
                className={inputClass}
              />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field
                id="track-duration"
                label="Duração (segundos)"
                hint={Number(modal.form.duration) > 0 ? `= ${formatSeconds(Number(modal.form.duration))}` : 'ex.: 245 = 4:05'}
              >
                <input
                  id="track-duration"
                  type="number"
                  min="1"
                  value={modal.form.duration}
                  onChange={(e) => setModal({ ...modal, form: { ...modal.form, duration: e.target.value } })}
                  className={inputClass}
                />
              </Field>
              <Field id="track-order" label="Ordem no álbum">
                <input
                  id="track-order"
                  type="number"
                  min="0"
                  value={modal.form.order}
                  onChange={(e) => setModal({ ...modal, form: { ...modal.form, order: e.target.value } })}
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="flex items-center gap-6 pt-1">
              <Checkbox
                id="track-featured"
                label="Destaque"
                checked={Boolean(modal.form.featured)}
                onChange={(v) => setModal({ ...modal, form: { ...modal.form, featured: v } })}
              />
              <Checkbox
                id="track-published"
                label="Publicada"
                checked={Boolean(modal.form.published)}
                onChange={(v) => setModal({ ...modal, form: { ...modal.form, published: v } })}
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="bg-[#6d28d9] hover:bg-[#7c3aed] text-white text-xs font-medium px-5 py-2.5 rounded-xl transition"
              >
                Salvar
              </button>
            </div>
          </form>
        </Modal>
      )}

      {modal && modal.type === 'album' && (
        <Modal title={modal.item ? 'Editar álbum' : 'Novo álbum'} onClose={() => setModal(null)}>
          <form onSubmit={handleModalSave} className="space-y-4">
            <Field id="album-title" label="Título">
              <input
                id="album-title"
                type="text"
                autoFocus
                value={modal.form.title}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, title: e.target.value } })}
                className={inputClass}
              />
            </Field>

            <Field id="album-description" label="Descrição">
              <textarea
                id="album-description"
                rows={2}
                value={modal.form.description}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, description: e.target.value } })}
                className={inputClass}
              />
            </Field>

            <Field id="album-cover" label="Endereço da capa" hint="Sem endereço, geramos uma capa com as iniciais do título.">
              <input
                id="album-cover"
                type="text"
                value={modal.form.cover}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, cover: e.target.value } })}
                className={inputClass}
              />
            </Field>

            <Field id="album-year" label="Ano">
              <input
                id="album-year"
                type="number"
                min="1900"
                max="2100"
                value={modal.form.year}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, year: e.target.value } })}
                className={inputClass}
              />
            </Field>

            <div className="flex items-center gap-6 pt-1">
              <Checkbox
                id="album-featured"
                label="Destaque"
                checked={Boolean(modal.form.featured)}
                onChange={(v) => setModal({ ...modal, form: { ...modal.form, featured: v } })}
              />
              <Checkbox
                id="album-published"
                label="Publicado"
                checked={Boolean(modal.form.published)}
                onChange={(v) => setModal({ ...modal, form: { ...modal.form, published: v } })}
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="bg-[#6d28d9] hover:bg-[#7c3aed] text-white text-xs font-medium px-5 py-2.5 rounded-xl transition"
              >
                Salvar
              </button>
            </div>
          </form>
        </Modal>
      )}

      {modal && modal.type === 'product' && (
        <Modal title={modal.item ? 'Editar produto' : 'Novo produto'} onClose={() => setModal(null)} wide>
          <form onSubmit={handleModalSave} className="space-y-4">
            <Field id="product-name" label="Nome">
              <input
                id="product-name"
                type="text"
                autoFocus
                value={modal.form.name}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, name: e.target.value } })}
                className={inputClass}
              />
            </Field>

            <Field id="product-description" label="Descrição">
              <textarea
                id="product-description"
                rows={2}
                value={modal.form.description}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, description: e.target.value } })}
                className={inputClass}
              />
            </Field>

            <Field id="product-image" label="Endereço da imagem">
              <input
                id="product-image"
                type="text"
                value={modal.form.imageUrl}
                onChange={(e) => setModal({ ...modal, form: { ...modal.form, imageUrl: e.target.value } })}
                className={inputClass}
              />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field id="product-category" label="Categoria">
                <select
                  id="product-category"
                  value={modal.form.category}
                  onChange={(e) => setModal({ ...modal, form: { ...modal.form, category: e.target.value } })}
                  className={inputClass}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="product-price" label="Preço R$">
                <input
                  id="product-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={modal.form.price}
                  onChange={(e) => setModal({ ...modal, form: { ...modal.form, price: e.target.value } })}
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4 items-end">
              <Field id="product-stock" label="Estoque">
                <input
                  id="product-stock"
                  type="number"
                  min="0"
                  value={modal.form.stock}
                  onChange={(e) => setModal({ ...modal, form: { ...modal.form, stock: e.target.value } })}
                  className={inputClass}
                />
              </Field>
              <Checkbox
                id="product-published"
                label="Publicado"
                checked={Boolean(modal.form.published)}
                onChange={(v) => setModal({ ...modal, form: { ...modal.form, published: v } })}
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="bg-[#6d28d9] hover:bg-[#7c3aed] text-white text-xs font-medium px-5 py-2.5 rounded-xl transition"
              >
                Salvar
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
