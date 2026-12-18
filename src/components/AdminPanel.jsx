import React, { useState } from 'react';

export default function AdminPanel({
  config,
  onSaveConfig,
  tracks,
  albums,
  products,
}) {
  const [activeTab, setActiveTab] = useState('resumo');
  const [form, setForm] = useState(config);
  const [savedMsg, setSavedMsg] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    onSaveConfig(form);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  };

  const tabs = ['Resumo', 'Site', 'Faixas', 'Álbuns', 'Produtos', 'Pedidos'];

  return (
    <div className="p-8">
      <h1 className="text-xl font-bold text-white mb-5">Painel do artista</h1>

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-6 border-b border-[#1f1f24] pb-3">
        {tabs.map((tab) => {
          const id = tab.toLowerCase();
          const active = activeTab === id;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                active
                  ? 'bg-[#2e1065] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Tab: Resumo */}
      {activeTab === 'resumo' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            <p className="text-2xl font-bold text-white mt-1">2</p>
          </div>
          <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-5">
            <span className="text-xs text-zinc-400">Reproduções</span>
            <p className="text-2xl font-bold text-white mt-1">92</p>
          </div>
          <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-5">
            <span className="text-xs text-zinc-400">Favoritos</span>
            <p className="text-2xl font-bold text-white mt-1">0</p>
          </div>
        </div>
      )}

      {/* Tab: Site */}
      {activeTab === 'site' && (
        <form
          onSubmit={handleSave}
          className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-6 max-w-2xl space-y-4"
        >
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Nome do artista</label>
            <input
              type="text"
              value={form.artistName}
              onChange={(e) => setForm({ ...form, artistName: e.target.value })}
              className="w-full bg-[#0b0b0e] border border-[#27272e] rounded-xl px-3.5 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Título da página inicial</label>
            <input
              type="text"
              value={form.heroTitle}
              onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
              className="w-full bg-[#0b0b0e] border border-[#27272e] rounded-xl px-3.5 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Texto de apoio da página inicial</label>
            <input
              type="text"
              value={form.heroSubtitle}
              onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
              className="w-full bg-[#0b0b0e] border border-[#27272e] rounded-xl px-3.5 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Endereço da imagem de fundo (opcional)</label>
            <input
              type="text"
              value={form.bannerUrl}
              onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })}
              className="w-full bg-[#0b0b0e] border border-[#27272e] rounded-xl px-3.5 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Título da seção sobre</label>
            <input
              type="text"
              value={form.aboutTitle}
              onChange={(e) => setForm({ ...form, aboutTitle: e.target.value })}
              className="w-full bg-[#0b0b0e] border border-[#27272e] rounded-xl px-3.5 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Texto sobre o artista</label>
            <input
              type="text"
              value={form.aboutText}
              onChange={(e) => setForm({ ...form, aboutText: e.target.value })}
              className="w-full bg-[#0b0b0e] border border-[#27272e] rounded-xl px-3.5 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Texto do rodapé</label>
            <input
              type="text"
              value={form.footerText}
              onChange={(e) => setForm({ ...form, footerText: e.target.value })}
              className="w-full bg-[#0b0b0e] border border-[#27272e] rounded-xl px-3.5 py-2 text-xs text-white"
            />
          </div>

          <div className="pt-2 flex items-center gap-4">
            <button
              type="submit"
              className="bg-[#6d28d9] hover:bg-[#7c3aed] text-white text-xs font-medium px-5 py-2.5 rounded-xl transition"
            >
              Salvar alterações
            </button>
            {savedMsg && (
              <span className="text-xs text-emerald-400">
                Alterações salvas com sucesso!
              </span>
            )}
          </div>
        </form>
      )}

      {/* Outras abas simples */}
      {['faixas', 'álbuns', 'produtos', 'pedidos'].includes(activeTab) && (
        <div className="bg-[#121215] border border-[#1f1f24] rounded-2xl p-6 text-xs text-zinc-400">
          Gerenciamento de <strong className="text-white">{activeTab}</strong> disponível no painel administrativo.
        </div>
      )}
    </div>
  );
}