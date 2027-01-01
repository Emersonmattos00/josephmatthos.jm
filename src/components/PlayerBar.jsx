import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  X,
  Music2,
  Shuffle,
  Repeat,
  Repeat1,
  ListMusic,
  Volume2,
  Volume1,
  VolumeX,
} from 'lucide-react';
import { formatSeconds, parseDuration } from '../utils/format';

/**
 * Formata "mm:ss" com minuto com zero à esquerda (00:36), igual ao
 * mostrador da notificação de mídia do sistema (One UI/Spotify).
 */
const mmss = (total) => {
  const safe = Number.isFinite(Number(total)) && Number(total) > 0 ? Number(total) : 0;
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

/**
 * Player em dois formatos:
 *
 * 1. Celular (< sm): cartão no estilo da notificação de mídia do Android
 *    (One UI/Spotify, conforme referência enviada) — capa como fundo
 *    escurecido, artista no topo, título/álbum, progresso com tempos nas
 *    pontas (00:36 ... 04:20) e, na fileira de controles, no lugar do botão
 *    circular marcado dos players nativos, um botão de fechar (X em círculo
 *    branco) que encerra a reprodução e remove o player.
 *
 * 2. Desktop (>= sm): barra compacta fixa no rodapé — progresso no topo,
 *    controles à esquerda, capa e título no centro, fila/volume/fechar à
 *    direita.
 *
 * Quando a faixa tem "Endereço do áudio (MP3)" cadastrado, toca o arquivo
 * real; sem áudio, o tempo avança de forma simulada (1s por segundo) a
 * partir da duração cadastrada.
 */
export default function PlayerBar({
  track,
  queue = [],
  queueLabel = 'Fila',
  isPlaying,
  positionSec,
  totalSec,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onClose,
  hasNext = true,
  hasPrev = true,
  isRealAudio = false,
  shuffle = false,
  onToggleShuffle,
  repeatMode = 'off',
  onToggleRepeat,
  volume = 0.8,
  muted = false,
  onVolumeChange,
  onToggleMute,
  onSelectTrack,
  artistName = 'Joseph Matthos',
}) {
  const duration = Math.max(1, Math.round(Number(totalSec)) || 1);
  const safePosition = Math.min(
    duration,
    Math.max(0, Number.isFinite(Number(positionSec)) ? Number(positionSec) : 0)
  );
  const progress = Math.min(100, Math.max(0, (safePosition / duration) * 100));
  const barRef = useRef(null);
  const mobileBarRef = useRef(null);
  const [queueOpen, setQueueOpen] = useState(false);
  // Capa do fundo do cartão mobile — se a imagem falhar, cai no gradiente.
  const [coverOk, setCoverOk] = useState(true);

  // Volta a tentar mostrar a capa quando a faixa (e a capa) muda.
  useEffect(() => {
    setCoverOk(true);
  }, [track.coverUrl]);

  // Fecha a fila com Esc ou clique fora dela.
  const queueRef = useRef(null);
  useEffect(() => {
    if (!queueOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setQueueOpen(false);
    };
    const onPointer = (e) => {
      if (queueRef.current && !queueRef.current.contains(e.target)) setQueueOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [queueOpen]);

  const seekFromEvent = useCallback(
    (clientX, el) => {
      const target = el || barRef.current;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      onSeek(Math.round(ratio * duration));
    },
    [onSeek, duration]
  );

  const handleProgressKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onSeek(Math.min(duration - 1, safePosition + 5));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onSeek(Math.max(0, safePosition - 5));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onSeek(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onSeek(Math.max(0, duration - 1));
    } else if (e.key === 'PageUp') {
      e.preventDefault();
      onSeek(Math.min(duration - 1, safePosition + 30));
    } else if (e.key === 'PageDown') {
      e.preventDefault();
      onSeek(Math.max(0, safePosition - 30));
    }
  };

  const safeVolume = Number.isFinite(Number(volume))
    ? Math.min(1, Math.max(0, Number(volume)))
    : 0.8;
  const effectiveVolume = muted ? 0 : safeVolume;
  const VolumeIcon =
    effectiveVolume === 0 ? VolumeX : effectiveVolume < 0.5 ? Volume1 : Volume2;

  const iconBtn =
    'w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-[#1e1e24] transition';

  return (
    <>
      {/* ============================================================
          CELULAR — cartão estilo notificação de mídia (One UI/Spotify)
          ============================================================ */}
      <div
        role="region"
        aria-label="Player de música"
        className="sm:hidden fixed bottom-2 inset-x-2 z-50 rounded-2xl overflow-hidden border border-white/10 shadow-2xl"
      >
        {/* Capa como fundo do cartão, escurecida para dar contraste */}
        <div className="absolute inset-0" aria-hidden="true">
          {track.coverUrl && coverOk ? (
            <img
              src={track.coverUrl}
              alt=""
              className="w-full h-full object-cover"
              onError={() => setCoverOk(false)}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-tr from-[#1db954] to-[#169c46]" />
          )}
          <div className="absolute inset-0 bg-black/[0.72]" />
        </div>

        <div className="relative px-4 pt-3 pb-4">
          {/* Linha superior: artista à esquerda, modo de áudio à direita */}
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 min-w-0 text-[11px] font-semibold text-white/85">
              <Music2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{artistName}</span>
            </span>
            <span className="text-[10px] text-white/60 whitespace-nowrap shrink-0">
              {isRealAudio ? 'áudio real' : 'modo simulado'}
            </span>
          </div>

          {/* Título e álbum, como na notificação */}
          <p className="mt-2 text-lg font-bold text-white truncate leading-tight">
            {track.title}
          </p>
          <p className="text-sm text-white/70 truncate leading-tight">
            {track.album || 'Single'}
          </p>

          {/* Progresso com tempos nas pontas (00:36 ... 04:20) */}
          <div
            ref={mobileBarRef}
            role="slider"
            tabIndex={0}
            aria-label="Progresso da faixa"
            aria-valuemin={0}
            aria-valuemax={duration}
            aria-valuenow={Math.round(safePosition)}
            aria-valuetext={`${formatSeconds(safePosition)} de ${formatSeconds(duration)}`}
            onKeyDown={handleProgressKey}
            onClick={(e) => seekFromEvent(e.clientX, mobileBarRef.current)}
            className="relative h-4 flex items-center cursor-pointer mt-3"
          >
            <div className="w-full h-1 rounded-full bg-white/25">
              <div
                className="h-full bg-white rounded-full"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <div className="flex justify-between text-[11px] text-white/70 tabular-nums mt-0.5">
            <span>{mmss(safePosition)}</span>
            <span>{mmss(duration)}</span>
          </div>

          {/* Controles: aleatório, anterior, play, próxima e o botão de
              fechar (X em círculo branco) no lugar do botão circular
              marcado dos players nativos */}
          <div className="mt-2.5 flex items-center justify-between">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-pressed={shuffle}
              aria-label="Ordem aleatória"
              className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
                shuffle ? 'text-green-400' : 'text-white/90'
              }`}
            >
              <Shuffle className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onPrev}
              disabled={!hasPrev}
              aria-label="Faixa anterior"
              className="w-10 h-10 rounded-full flex items-center justify-center text-white disabled:opacity-40"
            >
              <SkipBack className="w-6 h-6 fill-current" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pausar' : 'Tocar'}
              className="w-11 h-11 rounded-full flex items-center justify-center text-white active:scale-95 transition"
            >
              {isPlaying ? (
                <Pause className="w-7 h-7 fill-current" aria-hidden="true" />
              ) : (
                <Play className="w-7 h-7 fill-current" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={!hasNext}
              aria-label="Próxima faixa"
              className="w-10 h-10 rounded-full flex items-center justify-center text-white disabled:opacity-40"
            >
              <SkipForward className="w-6 h-6 fill-current" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar player"
              className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center active:scale-95 transition shadow"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================
          DESKTOP — barra compacta no rodapé (layout anterior mantido)
          ============================================================ */}
      <div
        role="region"
        aria-label="Player de música"
        className="hidden sm:block fixed bottom-0 inset-x-0 lg:left-56 z-50 bg-[#131315]/[0.97] backdrop-blur border-t border-[#232328]"
      >
        {/* Progresso no topo, como na referência */}
        <div className="px-2 pt-1.5">
          <div
            ref={barRef}
            role="slider"
            tabIndex={0}
            aria-label="Progresso da faixa"
            aria-valuemin={0}
            aria-valuemax={duration}
            aria-valuenow={Math.round(safePosition)}
            aria-valuetext={`${formatSeconds(safePosition)} de ${formatSeconds(duration)}`}
            onKeyDown={handleProgressKey}
            onClick={(e) => seekFromEvent(e.clientX, barRef.current)}
            className="group/pb relative h-4 flex items-center cursor-pointer"
          >
            <div className="w-full h-1 rounded-full bg-[#54545a] group-hover/pb:h-1.5 transition-all">
              <div
                className="relative h-full bg-white rounded-full"
                style={{ width: `${progress}%` }}
              >
                <span
                  aria-hidden="true"
                  className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow opacity-0 group-hover/pb:opacity-100 transition-opacity"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 px-3 sm:px-4 pt-1 pb-2.5">
          {/* Controles à esquerda, como na referência */}
          <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-pressed={shuffle}
              aria-label="Ordem aleatória"
              className={`hidden sm:flex w-8 h-8 rounded-full items-center justify-center transition ${
                shuffle
                  ? 'text-green-400 bg-[#0d2b18]/50 hover:text-green-300'
                  : 'text-zinc-400 hover:text-white hover:bg-[#1e1e24]'
              }`}
            >
              <Shuffle className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onPrev}
              disabled={!hasPrev}
              aria-label="Faixa anterior"
              className={`${iconBtn} disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-400`}
            >
              <SkipBack className="w-4 h-4 fill-current" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pausar' : 'Tocar'}
              className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 active:scale-95 transition shrink-0"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-black" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4 fill-black ml-0.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={!hasNext}
              aria-label="Próxima faixa"
              className={`${iconBtn} disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-400`}
            >
              <SkipForward className="w-4 h-4 fill-current" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onToggleRepeat}
              aria-pressed={repeatMode !== 'off'}
              aria-label={
                repeatMode === 'one'
                  ? 'Repetir faixa atual (ativo)'
                  : repeatMode === 'all'
                    ? 'Repetir fila inteira (ativo)'
                    : 'Repetir desligado'
              }
              title={
                repeatMode === 'one'
                  ? 'Repetindo a faixa atual — clique para desligar'
                  : repeatMode === 'all'
                    ? 'Repetindo a fila — clique para repetir só a faixa'
                    : 'Repetição desligada — clique para repetir a fila'
              }
              className={`hidden sm:flex w-8 h-8 rounded-full items-center justify-center transition ${
                repeatMode !== 'off'
                  ? 'text-green-400 bg-[#0d2b18]/50 hover:text-green-300'
                  : 'text-zinc-400 hover:text-white hover:bg-[#1e1e24]'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Repeat className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Capa */}
          {track.coverUrl ? (
            <img
              src={track.coverUrl}
              alt=""
              width={40}
              height={40}
              decoding="async"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="w-10 h-10 rounded-md object-cover shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-md bg-gradient-to-tr from-[#1db954] to-[#169c46] flex items-center justify-center shrink-0">
              <Music2 className="w-4 h-4 text-white" aria-hidden="true" />
            </div>
          )}

          {/* Título, álbum e tempo */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1 sm:flex-none sm:max-w-[320px]">
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-white truncate leading-tight">
                {track.title}
              </p>
              <p className="text-[11px] text-zinc-400 truncate leading-tight">
                {track.album || 'Single'}
              </p>
            </div>
            <span className="text-[11px] text-zinc-400 tabular-nums whitespace-nowrap shrink-0">
              {formatSeconds(safePosition)} / {formatSeconds(duration)}
            </span>
            {isRealAudio && (
              <span className="hidden md:inline-flex items-center text-[10px] text-green-300 border border-green-500/40 rounded-full px-2 py-0.5 shrink-0">
                áudio real
              </span>
            )}
          </div>

          <div className="flex-1 hidden sm:block" aria-hidden="true" />

          {/* Fila de reprodução */}
          <div ref={queueRef} className="relative shrink-0 hidden sm:block">
            <button
              type="button"
              onClick={() => setQueueOpen((open) => !open)}
              aria-expanded={queueOpen}
              aria-haspopup="true"
              aria-controls="player-queue"
              aria-label="Fila de reprodução"
              className={iconBtn}
            >
              <ListMusic className="w-4 h-4" aria-hidden="true" />
            </button>
            {queueOpen && (
              <div id="player-queue" className="absolute bottom-full right-0 mb-3 w-72 bg-[#1a1a1f] border border-[#2a2a31] rounded-xl shadow-2xl overflow-hidden">
                <p className="px-3.5 py-2.5 text-[11px] font-semibold text-zinc-300 border-b border-[#26262d]">
                  {queueLabel} — {queue.length} {queue.length === 1 ? 'faixa' : 'faixas'}
                </p>
                <ul className="max-h-64 overflow-y-auto py-1" aria-label="Fila de reprodução">
                  {[...queue.slice(Math.max(0, queue.findIndex((t) => t.id === track.id))), ...queue.slice(0, Math.max(0, queue.findIndex((t) => t.id === track.id)))].map((queueTrack, queueIndex) => {
                    const current = queueTrack.id === track.id;
                    return (
                      <li key={queueTrack.id}>
                      <button
                        type="button"
                        aria-current={current ? 'true' : undefined}
                        onClick={() => {
                          if (!current) onSelectTrack(queueTrack.id);
                          setQueueOpen(false);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition ${
                          current ? 'bg-[#0d2b18]/60' : 'hover:bg-[#222228]'
                        }`}
                      >
                        <span className={`w-7 h-7 rounded flex items-center justify-center shrink-0 text-xs tabular-nums ${current ? 'text-[#1ed760]' : 'text-zinc-400'}`}>
                          {current ? <Play className="w-4 h-4 fill-[#1ed760]" aria-hidden="true" /> : queueIndex + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={`block text-xs truncate ${
                              current ? 'text-green-300 font-semibold' : 'text-white'
                            }`}
                          >
                            {queueTrack.title}
                          </span>
                          <span className="block text-[10px] text-zinc-400 truncate">
                            {queueTrack.album || 'Single'}
                          </span>
                        </span>
                        <span className="text-[10px] text-zinc-400 tabular-nums shrink-0">
                          {formatSeconds(parseDuration(queueTrack.duration))}
                        </span>
                      </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {/* Volume */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted || volume === 0 ? 'Ativar som' : 'Silenciar'}
              className={iconBtn}
            >
              <VolumeIcon className="w-4 h-4" aria-hidden="true" />
            </button>
            <input
              type="range"
              min="0"
              max="100"
              value={Math.round(effectiveVolume * 100)}
              onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
              aria-label="Volume"
              className="w-20 accent-white cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar player"
            className={`${iconBtn} shrink-0`}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </>
  );
}
