import { ShoppingBag, Receipt, ShoppingBasket, Crown, Music2, Disc3 } from 'lucide-react';
import { formatPrice, formatDate, albumPlaceholder } from '../utils/format';

/**
 * Loja oficial com fluxo de compra funcional: ao comprar, o estoque é
 * decrementado, o pedido é registrado e aparece tanto na seção
 * "Seus pedidos" quanto no painel admin (antes o botão era morto).
 *
 * Fase 3: com a API no ar, um banner leva a ouvidoria de assinaturas/aluguéis
 * da página Conta (planos reais do servidor). Sem API o banner não aparece.
 */
export default function StorePage({ products, orders, userEmail, onBuy, onNavigate }) {
  const published = products.filter((p) => p.published !== false);
  const myOrders = orders
    .filter((o) => userEmail && o.buyer === userEmail)
    .slice()
    .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  const imageOf = (product) => product.imageUrl || albumPlaceholder(product.name);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-6xl mx-auto space-y-8">
      <header>
        <h1 className="text-lg font-extrabold text-white mb-1">Loja oficial</h1>
        <p className="text-xs text-zinc-400">
          Produtos, planos Premium e aluguel de músicas e álbuns — pagamento pelo Mercado Pago.
        </p>
      </header>

      <section aria-label="Planos e aluguéis" className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: Crown, title: 'Planos Premium', desc: 'Mensal R$ 19,90 · Anual R$ 179,90. Catálogo completo e rádio.', action: 'Ver planos', page: 'subscribe' },
          { icon: Music2, title: 'Alugar música', desc: 'A partir de R$ 2,90 por 24h, até 15 dias. Escolha a faixa e toque em Alugar.', action: 'Escolher música', page: 'tracks' },
          { icon: Disc3, title: 'Alugar álbum', desc: 'A partir de R$ 9,90 por 24h, até 15 dias. Abra o álbum e alugue inteiro.', action: 'Escolher álbum', page: 'albums' },
        ].map(({ icon: Icon, title, desc, action, page }) => (
          <div key={title} className="bg-[#121215] border border-green-500/30 rounded-2xl p-5 flex flex-col">
            <Icon className="w-6 h-6 text-green-400" aria-hidden="true" />
            <h2 className="text-sm font-bold text-white mt-3">{title}</h2>
            <p className="text-[11px] text-zinc-400 mt-1 flex-1">{desc}</p>
            <button
              type="button"
              onClick={() => onNavigate?.(page)}
              className="mt-4 self-start bg-[#1db954] hover:bg-[#1ed760] text-white text-xs font-semibold px-4 py-2 rounded-full transition"
            >
              {action}
            </button>
          </div>
        ))}
      </section>

      {published.length === 0 ? (
        <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl py-14 text-center">
          <ShoppingBasket className="w-8 h-8 text-zinc-600 mx-auto" aria-hidden="true" />
          <p className="text-sm text-white font-semibold mt-3">Nenhum produto publicado</p>
          <p className="text-xs text-zinc-400 mt-1">
            Os produtos cadastrados no painel aparecem aqui.
          </p>
        </div>
      ) : (
        <section
          aria-label="Produtos"
          className="grid grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {published.map((product) => {
            const stock = Number(product.stock);
            const soldOut = !Number.isFinite(stock) || stock <= 0;
            const lowStock = !soldOut && stock <= 3;
            return (
              <article
                key={product.id}
                className="bg-[#121215] border border-[#1f1f24] rounded-2xl overflow-hidden flex flex-col hover:border-[#3a3a44] transition"
              >
                <div className="aspect-[4/3] overflow-hidden relative bg-[#18181d]">
                  <img
                    src={imageOf(product)}
                    alt=""
                    width={600}
                    height={450}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      if (!e.currentTarget.src.startsWith('data:')) {
                        e.currentTarget.src = albumPlaceholder(product.name);
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-2 right-2 text-[10px] font-semibold px-2 py-1 rounded-full border backdrop-blur ${
                      soldOut
                        ? 'text-red-300 bg-red-950/70 border-red-500/40'
                        : lowStock
                        ? 'text-amber-300 bg-amber-950/70 border-amber-500/40'
                        : 'text-zinc-200 bg-black/50 border-[#2a2a31]'
                    }`}
                  >
                    {soldOut ? 'Esgotado' : lowStock ? `Últimas ${stock}` : `${stock} un.`}
                  </span>
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <p className="text-[10px] text-green-400 font-semibold uppercase tracking-wide">
                    {product.category || 'Produto'}
                  </p>
                  <h2 className="text-xs font-bold text-white mt-1 leading-snug">{product.name}</h2>
                  {product.description && (
                    <p className="text-[11px] text-zinc-400 mt-1 flex-1">{product.description}</p>
                  )}
                  <p className="text-sm font-extrabold text-white mt-2.5">
                    {formatPrice(product.price)}
                  </p>
                  <button
                    type="button"
                    onClick={() => onBuy(product)}
                    disabled={soldOut}
                    aria-label={`Comprar ${product.name} por ${formatPrice(product.price)}`}
                    className={`mt-3 inline-flex items-center justify-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-xl transition ${
                      soldOut
                        ? 'bg-[#1f1f26] text-zinc-500 cursor-not-allowed'
                        : 'bg-[#1db954] hover:bg-[#1ed760] text-white'
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                    {soldOut ? 'Sem estoque' : 'Comprar'}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {myOrders.length > 0 && (
        <section aria-labelledby="meus-pedidos">
          <h2
            id="meus-pedidos"
            className="text-base font-bold text-white mb-3 flex items-center gap-2"
          >
            <Receipt className="w-4 h-4 text-green-400" aria-hidden="true" /> Seus pedidos
          </h2>
          <ul className="space-y-2">
            {myOrders.map((order) => (
              <li
                key={order.id}
                className="bg-[#121215] border border-[#1f1f24] rounded-xl px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs"
              >
                <span className="font-semibold text-white">#{order.id}</span>
                <span className="text-zinc-300 flex-1 min-w-[140px]">
                  {(Array.isArray(order.items) ? order.items : [])
                    .map((item) => `${item.qty ?? 1}× ${item.name ?? ''}`)
                    .join(', ')}
                </span>
                <span className="text-zinc-400">{formatDate(order.date)}</span>
                <span className="font-semibold text-white">{formatPrice(order.total)}</span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full border ${
                    order.status === 'Cancelado'
                      ? 'text-red-400 border-red-500/40'
                      : 'text-emerald-400 border-emerald-500/40'
                  }`}
                >
                  {order.status}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
