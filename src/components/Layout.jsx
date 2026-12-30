import { useEffect, useRef, useState } from 'react';
import {
  Music2,
  Home,
  ListMusic,
  Disc,
  Radio,
  Heart,
  ListPlus,
  ShoppingBag,
  Crown,
  UserRound,
  Settings,
  LogOut,
  LogIn,
  Menu,
  X,
  Info,
} from 'lucide-react';

/**
 * Imagens de identidade visual: assets locais empacotados em public/
 * (garantidos no deploy) com fallback para as cópias no Cloudflare R2.
 */
const AVATAR_LOCAL = '/avatar.webp';
const AVATAR_REMOTE =
  'https://pub-9eaf26fd8c784a62bae2457a45edc7d2.r2.dev/assets/img/avatar.webp';

const WATERMARK_URL = '/tema.webp';

const NAV_ITEMS = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'tracks', label: 'Faixas', icon: ListMusic },
  { id: 'albums', label: 'Álbuns', icon: Disc },
  { id: 'radio', label: 'Rádio', icon: Radio },
  { id: 'favorites', label: 'Favoritos', icon: Heart },
  { id: 'playlists', label: 'Playlists', icon: ListPlus },
  { id: 'store', label: 'Loja', icon: ShoppingBag },
  { id: 'subscribe', label: 'Assinar', icon: Crown },
  { id: 'about', label: 'Sobre', icon: Info },
  { id: 'account', label: 'Conta', icon: UserRound, loggedOnly: true },
  { id: 'admin', label: 'Painel', icon: Settings },
];

export default function Layout({
  currentPage,
  setCurrentPage,
  onLogout,
  onNavigate,
  isAdmin = false,
  isLogged = false,
  apiReady = false,
  artistName,
  userEmail,
  hasPlayer,
  currentTrackTitle,
  children,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [avatarSrc, setAvatarSrc] = useState(AVATAR_LOCAL);
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const wasMenuOpenRef = useRef(false);

  // Foco vai para a gaveta ao abrir e volta ao botão ao fechar.
  useEffect(() => {
    if (menuOpen) {
      closeButtonRef.current?.focus();
    } else if (wasMenuOpenRef.current) {
      menuButtonRef.current?.focus();
    }
    wasMenuOpenRef.current = menuOpen;
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [menuOpen]);

  const navigate = (page) => {
    setCurrentPage(page);
    setMenuOpen(false);
  };

  // Visitantes não veem o Painel (exige role 'admin' do servidor) nem a Conta
  // (exige sessão) — o filtro mantém o menu honesto em cada modo.
  const visibleNavItems = NAV_ITEMS.filter(
    (item) =>
      (item.id !== 'admin' || isAdmin) &&
      (!item.loggedOnly || isLogged)
  );

  const avatar = (sizeClass = 'w-8 h-8', iconClass = 'w-4 h-4') => {
    if (avatarSrc) {
      return (
        <img
          src={avatarSrc}
          alt=""
          width={36}
          height={36}
          decoding="async"
          onError={() =>
            setAvatarSrc(avatarSrc === AVATAR_LOCAL ? AVATAR_REMOTE : null)
          }
          className={`${sizeClass} rounded-lg object-cover border border-[#2c2c34] shadow shrink-0`}
        />
      );
    }
    return (
      <div
        className={`${sizeClass} rounded-lg bg-gradient-to-tr from-[#1db954] to-[#169c46] flex items-center justify-center shrink-0`}
      >
        <Music2 className={`${iconClass} text-white`} aria-hidden="true" />
      </div>
    );
  };

  const navList = (variant) => (
    <nav className="px-3 space-y-1 mt-2" aria-label="Navegação principal">
      {visibleNavItems.map((item) => {
        const Icon = item.icon;
        const active = currentPage === item.id;
        return (
          <button
            key={`${variant}-${item.id}`}
            type="button"
            onClick={() => navigate(item.id)}
            aria-current={active ? 'page' : undefined}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
              active
                ? 'bg-[#0d2b18] text-white'
                : 'text-zinc-400 hover:text-white hover:bg-[#18181c]'
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  const logo = (variant) => (
    <button
      type="button"
      onClick={() => navigate('home')}
      className="p-5 flex items-center gap-2.5 cursor-pointer text-left w-full"
      aria-label={`Início — ${artistName || 'Joseph Matthos'}`}
    >
      {avatar('w-9 h-9', 'w-4 h-4')}
      <div className="min-w-0 flex-1">
        <span className="block font-bold text-sm text-white tracking-tight truncate">
          {artistName}
        </span>
        {currentTrackTitle ? (
          <span
            className="mt-0.5 flex items-center gap-1.5 text-[11px] text-green-300 truncate"
            title={`Tocando agora: ${currentTrackTitle}`}
          >
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse shrink-0" />
            <span className="truncate">{currentTrackTitle}</span>
          </span>
        ) : (
          <span className="block text-[10px] text-zinc-500 truncate">
            Nenhuma faixa tocando
          </span>
        )}
      </div>
    </button>
  );

  // Rodapé do menu: usuário logado vê o e-mail e "Sair" (admin ou ouvinte);
  // visitante vê "Entrar" — conta real com API no ar, administrativo sem.
  const accountButton = (variant) => (
    <div className="p-3">
      {isLogged && userEmail && (
        <p className="px-3.5 pb-2 text-[10px] text-zinc-500 truncate" title={userEmail}>
          Conectado: {userEmail}
        </p>
      )}
      {isLogged ? (
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-[#18181c] transition"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Sair</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => (onNavigate ? onNavigate('login') : navigate('login'))}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-[#18181c] transition"
        >
          <LogIn className="w-4 h-4" aria-hidden="true" />
          <span>{apiReady ? 'Entrar / Criar conta' : 'Entrar (admin)'}</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#09090b] text-white relative">
      {/* Marca d'água global ocupando a tela toda */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[60]"
        style={{
          backgroundImage: `url("${WATERMARK_URL}")`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
          backgroundSize: 'cover',
          opacity: 0.07,
        }}
      />

      {/* Barra superior (somente mobile) */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-40 h-14 bg-[#111114]/95 backdrop-blur border-b border-[#1f1f24] flex items-center justify-between px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          {avatar('w-8 h-8', 'w-4 h-4')}
          <div className="min-w-0">
            <span className="block font-bold text-sm truncate">{artistName}</span>
            {currentTrackTitle && (
              <span
                className="flex items-center gap-1 text-[10px] text-green-300 truncate"
                title={`Tocando agora: ${currentTrackTitle}`}
              >
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse shrink-0" />
                <span className="truncate">{currentTrackTitle}</span>
              </span>
            )}
          </div>
        </div>
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Abrir menu de navegação"
          aria-expanded={menuOpen}
          aria-controls="menu-mobile"
          className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-300 hover:text-white hover:bg-[#18181c] transition"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      {/* Overlay da gaveta mobile */}
      {menuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/60"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar desktop */}
      <aside className="hidden lg:flex w-56 bg-[#111114] border-r border-[#1f1f24] flex-col justify-between shrink-0 select-none relative z-10">
        <div>
          {logo('desktop')}
          {navList('desktop')}
        </div>
        {accountButton('desktop')}
      </aside>

      {/* Gaveta mobile */}
      <aside
        id="menu-mobile"
        className={`lg:hidden fixed inset-y-0 left-0 z-50 w-64 bg-[#111114] border-r border-[#1f1f24] flex flex-col justify-between transform transition-[transform,visibility] duration-200 ${
          menuOpen ? 'translate-x-0 visible' : '-translate-x-full invisible'
        }`}
        aria-hidden={!menuOpen}
      >
        <div>
          <div className="flex items-center justify-between pr-3">
            {logo('mobile')}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Fechar menu"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-300 hover:text-white hover:bg-[#18181c] transition"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          {navList('mobile')}
        </div>
        {accountButton('mobile')}
      </aside>

      {/* Conteúdo principal */}
      <main className="flex-1 min-h-screen overflow-y-auto relative z-10">
        <div className={`pt-14 lg:pt-0 ${hasPlayer ? 'pb-56 sm:pb-28' : 'pb-6'}`}>{children}</div>
      </main>
    </div>
  );
}