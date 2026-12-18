import React from 'react';
import { ShoppingBag } from 'lucide-react';

export default function StorePage({ products }) {
  return (
    <div className="p-8">
      <h1 className="text-xl font-bold text-white mb-6">Loja Oficial</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {products.map((product) => (
          <div
            key={product.id}
            className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-5 flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-purple-950/50 border border-purple-800/40 flex items-center justify-center mb-3">
                <ShoppingBag className="w-5 h-5 text-purple-400" />
              </div>
              <h3 className="text-sm font-bold text-white">{product.name}</h3>
              <p className="text-xs text-zinc-400 mt-1">Estoque: {product.stock} un.</p>
            </div>

            <div className="mt-5 flex items-center justify-between">
              <span className="text-sm font-bold text-white">{product.price}</span>
              <button className="bg-[#6d28d9] hover:bg-[#7c3aed] text-white text-xs font-medium px-3.5 py-2 rounded-lg transition">
                Comprar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}