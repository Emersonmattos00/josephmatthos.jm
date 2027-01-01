import { useEffect, useState } from 'react';
import { ArrowLeft, ImagePlus } from 'lucide-react';

const BANNER_PADRAO =
  'https://pub-9eaf26fd8c784a62bae2457a45edc7d2.r2.dev/assets/img/odespertar.webp';

export default function AboutPage({ onNavigate, isAdmin }) {
  const [banner, setBanner] = useState(() => {
    try { return localStorage.getItem('jm-about-banner') || BANNER_PADRAO; } catch { return BANNER_PADRAO; }
  });
  useEffect(() => {
    try { localStorage.setItem('jm-about-banner', banner); } catch { /* sem armazenamento */ }
  }, [banner]);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-10 max-w-3xl mx-auto">
      <div className="mb-8">
        <img
          src={banner}
          alt="Joseph Matthos"
          className="w-full aspect-[21/9] object-cover rounded-2xl border border-[#2c2c34]"
          onError={(e) => { e.currentTarget.src = BANNER_PADRAO; }}
        />
        {isAdmin && (
          <div className="flex flex-wrap gap-2 mt-3">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200 bg-[#1f1f1f] hover:bg-[#2a2a2a] rounded-full px-3.5 py-1.5 cursor-pointer transition">
              <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" /> Trocar banner
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const img = new Image();
                  const url = URL.createObjectURL(file);
                  img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = 1260; canvas.height = 540;
                    const ctx = canvas.getContext('2d');
                    const scale = Math.max(1260 / img.width, 540 / img.height);
                    const w = img.width * scale; const h = img.height * scale;
                    ctx.drawImage(img, (1260 - w) / 2, (540 - h) / 2, w, h);
                    URL.revokeObjectURL(url);
                    setBanner(canvas.toDataURL('image/jpeg', 0.85));
                  };
                  img.src = url;
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => {
                const url = window.prompt('Caminho da imagem do banner (R2 ou URL):', banner.startsWith('http') ? banner : '');
                if (url?.trim()) setBanner(url.trim());
              }}
              className="text-xs font-semibold text-zinc-300 bg-[#1f1f1f] hover:bg-[#2a2a2a] hover:text-white rounded-full px-3.5 py-1.5 transition"
            >
              Usar caminho R2
            </button>
          </div>
        )}
      </div>
      <header className="mb-10">
        <p className="uppercase tracking-[0.12em] text-xs text-green-400 mb-2">
          Hip Hop Poético, Filosófico e Inspirador
        </p>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight mb-4">
          Joseph Matthos
        </h1>
        <p className="text-lg text-zinc-400">
          Transforma pensamentos em poesia, experiências em música e reflexões em mensagens.
        </p>
      </header>

      <div className="space-y-5 text-zinc-300 leading-relaxed">
        <p>
          Joseph Matthos é um artista do universo Hip Hop que transforma pensamentos em poesia,
          experiências em música e reflexões em mensagens. Sua identidade artística nasce do
          encontro entre a musicalidade do rap, a profundidade da filosofia e a força das palavras
          que despertam consciências.
        </p>
        <p>
          Muito além das batidas e rimas, sua música propõe uma viagem pelo comportamento humano,
          pelas relações, pelos conflitos interiores e pelas contradições de uma sociedade cada vez
          mais conectada, mas nem sempre mais consciente.
        </p>
        <p>
          Com uma abordagem crítica, poética e, por vezes, carregada de ironia e humor inteligente,
          Joseph Matthos aborda temas como egoísmo, vaidade, orgulho, individualismo,
          superficialidade, amor, solidão, reciprocidade, valores humanos, autoconhecimento e
          transformação pessoal.
        </p>
        <p>
          Suas letras transitam entre a reflexão e a provocação, utilizando metáforas, analogias,
          ditados populares e observações do cotidiano para questionar aquilo que muitas vezes é
          aceito sem reflexão. Sua proposta não é simplesmente apontar os erros do mundo, mas também
          convidar cada pessoa a olhar para dentro de si.
        </p>

        <blockquote className="border-l-[3px] border-[#1db954] bg-green-500/10 rounded-r-lg px-5 py-4 text-white font-semibold">
          Hip Hop Poético, Filosófico e Inspirador.
          <span className="block mt-2 font-normal text-sm text-zinc-400">
            Um estilo em que a palavra tem propósito, a mensagem tem profundidade e a música se
            torna um instrumento de expressão, questionamento e consciência.
          </span>
        </blockquote>

        <p>
          Em seus projetos, Joseph Matthos explora diferentes dimensões da existência humana. Seus
          trabalhos percorrem caminhos que vão dos dilemas emocionais às prisões invisíveis da mente,
          dos conflitos da sociedade às descobertas da alma, sempre buscando transformar sentimentos,
          pensamentos e experiências em composições que dialogam com a realidade.
        </p>
        <p>
          Sem a necessidade de romantizar a vida ou alimentar ilusões, sua proposta artística valoriza
          a autenticidade, a humanidade, a sabedoria adquirida com o tempo e a importância de enxergar
          além das aparências.
        </p>
        <p>
          Joseph Matthos acredita na força da música como linguagem universal e na poesia como uma
          maneira de dizer aquilo que muitas vezes as palavras comuns não conseguem expressar.
        </p>

        <blockquote className="border-l-[3px] border-[#1db954] bg-green-500/10 rounded-r-lg px-5 py-4 text-white italic">
          Sua arte não pretende oferecer respostas para tudo, mas despertar perguntas que talvez
          nunca deveriam ter deixado de ser feitas.
        </blockquote>

        <p className="font-semibold text-white">
          Porque, em um mundo onde muitos disputam atenção, ainda existe espaço para quem deseja
          despertar consciência.
        </p>
      </div>

      <footer className="mt-12 pt-6 border-t border-white/10 text-sm text-zinc-400">
        <p>
          <strong className="text-white tracking-wide">JOSEPH MATTHOS</strong> — Música para os
          ouvidos, reflexão para a mente e inspiração para a alma.
        </p>
        <button
          type="button"
          onClick={() => onNavigate?.('home')}
          className="inline-flex items-center gap-1.5 mt-4 text-xs font-semibold text-zinc-300 bg-[#1f1f1f] hover:bg-[#2a2a2a] hover:text-white rounded-full px-3.5 py-1.5 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Voltar ao início
        </button>
      </footer>
    </div>
  );
}
