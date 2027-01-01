import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

/**
 * ErrorBoundary raiz: se qualquer parte da interface quebrar, o visitante
 * vê um cartão de recuperação (no tema do site) — nunca uma tela preta
 * vazia. Inclui ação de emergência para limpar dados locais antigos
 * (jm-musica:v1: / jm-musica:v2:), que podem estar num formato de uma
 * build anterior e causar crashes específicos do navegador do usuário.
 */
class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { erro: null };
  }

  static getDerivedStateFromError(erro) {
    return { erro };
  }

  componentDidMount() {
    // Sinaliza ao watchdog do index.html que o React realmente montou.
    window.__jmMounted = true;
  }

  componentDidCatch(erro, info) {
    // Diagnóstico no console; em produção pode alimentar um log futuro.
    console.error('[JM] Erro na interface:', erro, info?.componentStack || '');
  }

  handleReload = () => {
    window.location.reload();
  };

  handleLimparDados = () => {
    try {
      Object.keys(window.localStorage)
        .filter((k) => k.startsWith('jm-musica:'))
        .forEach((k) => window.localStorage.removeItem(k));
      Object.keys(window.sessionStorage)
        .filter((k) => k.startsWith('jm-musica:'))
        .forEach((k) => window.sessionStorage.removeItem(k));
    } catch {
      /* storage indisponível — a recarga simples ainda ajuda */
    }
    window.location.reload();
  };

  render() {
    if (this.state.erro) {
      return (
        <div
          role="alert"
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 18,
            fontFamily: "system-ui,-apple-system,'Segoe UI',sans-serif",
            background: '#09090b',
            color: '#f4f4f5',
            textAlign: 'center',
            padding: 24,
          }}
        >
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
            Algo saiu do trilho no site
          </h1>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, maxWidth: 540, color: '#a1a1aa' }}>
            Ocorreu um erro inesperado na interface. Normalmente recarregar a página resolve;
            se o problema continuar, limpe os dados locais do site (favoritos e cache do
            catálogo são regenerados automaticamente — nada é perdido no servidor).
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                padding: '10px 20px',
                borderRadius: 8,
                border: '1px solid #1ed760',
                background: '#1ed760',
                color: '#fff',
                fontSize: 14,
                cursor: 'pointer',
              }}
            >
              Recarregar o site
            </button>
            <button
              type="button"
              onClick={this.handleLimparDados}
              style={{
                padding: '10px 20px',
                borderRadius: 8,
                border: '1px solid #3f3f46',
                background: 'transparent',
                color: '#d4d4d8',
                fontSize: 14,
                cursor: 'pointer',
              }}
            >
              Limpar dados locais e recarregar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const container = document.getElementById('root');
if (!container) throw new Error('Elemento #root não encontrado no index.html.');

ReactDOM.createRoot(container).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>,
);

// O watchdog do index.html é liberado no componentDidMount do
// RootErrorBoundary (montagem real, não apenas o início do render).

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{});
