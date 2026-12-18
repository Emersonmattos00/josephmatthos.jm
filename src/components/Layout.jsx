import React from 'react';
import { Music2, Home, ListMusic, Disc, Heart, ShoppingBag, Settings, LogOut } from 'lucide-react';

export default function Layout({ currentPage, setCurrentPage, onLogout, children }) {
  const navItems = [
    { id: 'home', label: 'Início', icon: Home },
    { id: 'tracks', label: 'Faixas', icon: ListMusic },
    { id: 'albums', label: 'Álbuns', icon: Disc },
    { id: 'favorites', label: 'Favoritos', icon: Heart },
    { id: 'store', label: 'Loja', icon: ShoppingBag },
    { id: 'admin', label: 'Painel', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-[#09090b] text-white">
      {/* Sidebar */}
      <aside className="w-56 bg-[#111114] border-r border-[#1f1f24] flex flex-col justify-between shrink-0 select-none">
        <div>
          {/* Logo */}
          <div
            onClick={() => setCurrentPage('home')}
            className="p-5 flex items-center gap-2.5 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#6d28d9] to-[#4f46e5] flex items-center justify-center">
              <Music2 className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-sm text-white tracking-tight">
              Joseph Matthes
            </span>
          </div>

          {/* Menu */}
          <nav className="px-3 space-y-1 mt-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentPage(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                    active
                      ? 'bg-[#2e1065] text-white'
                      : 'text-zinc-400 hover:text-white hover:bg-[#18181c]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sair */}
        <div className="p-3">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-[#18181c] transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      {/* Conteúdo Principal */}
      <main className="flex-1 overflow-y-auto min-h-screen">
        {children}
      </main>
    </div>
  );
}