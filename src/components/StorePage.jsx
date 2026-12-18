import React from 'react';
import { ShoppingBag, PackageX, AlertTriangle } from 'lucide-react';
import { formatPrice } from '../utils/format';

/**
 * Loja oficial. Antes o botão "Comprar" não fazia absolutamente nada.
 * Agora: cria um pedido real (visível no Painel > Pedidos), baixa o
 * estoque, mostra feedback imediato e trata produto esgotado.
 */
export default function StorePage({ products, onBuy, buyingId }) {
  return (
    <div className="p-8">
      <h1 className="text-xl font-bold text-white mb-2">Loja Oficial</h1>
      <p className="text-[11px] text-zinc-500 mb-6">
        Compras geram pedidos acompanháveis no Painel do artista.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {products.map((product) => {
          const outOfStock = product.stock <= 0;
          const lowStock = !outOfStock && product.stock <= 5;
          return (
            <div
              key={product.id}
              className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={`Imagem do produto ${product.name}`}
                    className="w-12 h-12 rounded-xl object-cover border border-[#1f1f24] mb-3"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-purple-950/50 border border-purple-800/40 flex items-center justify-center mb-3">
                    <ShoppingBag className="w-5 h-5 text-purple-400" aria-hidden="true" />
                  </div>
                )}
                <h3 className="text-sm font-bold text-white">{product.name}</h3>
                {product.description && (
                  <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                    {product.description}
                  </p>
                )}
                {product.category && (
                  <span className="inline-block mt-2 text-[10px] text-zinc-400 border border-[#2c2c34] rounded-full px-2 py-0.5">
                    {product.category}
                  </span>
                )}
                <p
                  className={`text-xs mt-2 flex items-center gap-1.5 ${
                    outOfStock ? 'text-red-400' : lowStock ? 'text-amber-400' : 'text-zinc-400'
                  }`}
                >
                  {outOfStock ? (
                    <>
                      <PackageX className="w-3.5 h-3.5" aria-hidden="true" />
                      Esgotado
                    </>
                  ) : lowStock ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      Últimas {product.stock} un.
                    </>
                  ) : (
                    `Estoque: ${product.stock} un.`
                  )}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between">
                <span className="text-sm font-bold text-white">
                  {formatPrice(product.price)}
                </span>
                <button
                  type="button"
                  onClick={() => onBuy(product)}
                  disabled={outOfStock || buyingId === product.id}
                  aria-label={
                    outOfStock
                      ? `Produto esgotado: ${product.name}`
                      : `Comprar ${product.name}`
                  }
                  className="bg-[#6d28d9] hover:bg-[#7c3aed] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-medium px-3.5 py-2 rounded-lg transition"
                >
                  {buyingId === product.id ? 'Processando…' : 'Comprar'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
