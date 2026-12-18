import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  X,
  Music2,
  Shuffle,
  Repeat,
  ListMusic,
  Volume2,
  Volume1,
  VolumeX,
} from 'lucide-react';
import { formatSeconds, parseDuration } from '../utils/format';

/**
 * Barra de player fixa no rodapé, no layout da referência enviada:
 * progresso no topo (parte tocada branca sobre trilho cinza), controles
 * à esquerda (aleatório, anterior, play, próxima, repetir), capa e título
 * com tempo no centro, e fila de reprodução, volume e fechar à direita.
 *
 * Quando a faixa tem "Endereço do áudio (MP3)" cadastrado, toca o arquivo
 * real; sem áudio, o tempo avança de forma simulada (1s por segundo) a
 * partir da duração cadastrada.
 */
export default function PlayerBar({
  track,
  queue = [],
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
  repeat = false,
  onToggleRepeat,
  volume = 0.8,
  muted = false,
  onVolumeChange,
  onToggleMute,
  onSelectTrack,
}) {
  const duration = Math.max(1, Math.round(totalSec));
  const progress = Math.min(100, (positionSec / duration) * 100);
  const barRef = useRef(null);
  const [queueOpen, setQueueOpen] = useState(false);

  // Fecha a fila com a tecla Esc.
  useEffect(() => {
    if (!queueOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setQueueOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [queueOpen]);

  const seekFromEvent = useCallback(
    (clientX) => {
      const el = barRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      onSeek(Math.round(ratio * duration));
    },
    [onSeek, duration]
  );

  const handleProgressKey = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSeek(Math.min(duration - 1, positionSec + 5));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSeek(Math.max(0, positionSec - 5));
    }
  };

  const effectiveVolume = muted ? 0 : volume;
  const VolumeIcon =
    effectiveVolume === 0 ? VolumeX : effectiveVolume < 0.5 ? Volume1 : Volume2;

  const iconBtn =
    'w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-[#1e1e24] transition';

  return (
    <div
      role="region"
      aria-label="Player de música"
      className="fixed bottom-0 inset-x-0 lg:left-56 z-50 bg-[#131315]/[0.97] backdrop-blur border-t border-[#232328]"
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
          aria-valuenow={positionSec}
          aria-valuetext={`${formatSeconds(positionSec)} de ${formatSeconds(duration)}`}
          onKeyDown={handleProgressKey}
          onClick={(e) => seekFromEvent(e.clientX)}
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
                ? 'text-purple-400 bg-[#2e1065]/50 hover:text-purple-300'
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
            aria-pressed={repeat}
            aria-label="Repetir"
            className={`hidden sm:flex w-8 h-8 rounded-full items-center justify-center transition ${
              repeat
                ? 'text-purple-400 bg-[#2e1065]/50 hover:text-purple-300'
                : 'text-zinc-400 hover:text-white hover:bg-[#1e1e24]'
            }`}
          >
            <Repeat className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Capa */}
        {track.coverUrl ? (
          <img
            src={track.coverUrl}
            alt=""
            className="w-10 h-10 rounded-md object-cover shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-md bg-gradient-to-tr from-[#6d28d9] to-[#4f46e5] flex items-center justify-center shrink-0">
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
            {formatSeconds(positionSec)} / {formatSeconds(duration)}
          </span>
          {isRealAudio && (
            <span className="hidden md:inline-flex items-center text-[10px] text-purple-300 border border-purple-500/40 rounded-full px-2 py-0.5 shrink-0">
              áudio real
            </span>
          )}
        </div>

        <div className="flex-1 hidden sm:block" aria-hidden="true" />

        {/* Fila de reprodução */}
        <div className="relative shrink-0 hidden sm:block">
          <button
            type="button"
            onClick={() => setQueueOpen((open) => !open)}
            aria-expanded={queueOpen}
            aria-label="Fila de reprodução"
            className={iconBtn}
          >
            <ListMusic className="w-4 h-4" aria-hidden="true" />
          </button>
          {queueOpen && (
            <div className="absolute bottom-full right-0 mb-3 w-72 bg-[#1a1a1f] border border-[#2a2a31] rounded-xl shadow-2xl overflow-hidden">
              <p className="px-3.5 py-2.5 text-[11px] font-semibold text-zinc-300 border-b border-[#26262d]">
                Fila — {queue.length} {queue.length === 1 ? 'faixa' : 'faixas'}
              </p>
              <div
                className="max-h-64 overflow-y-auto py-1"
                role="list"
                aria-label="Fila de reprodução"
              >
                {queue.map((queueTrack) => {
                  const current = queueTrack.id === track.id;
                  return (
                    <button
                      key={queueTrack.id}
                      type="button"
                      role="listitem"
                      onClick={() => {
                        if (!current) onSelectTrack(queueTrack.id);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition ${
                        current ? 'bg-[#2e1065]/60' : 'hover:bg-[#222228]'
                      }`}
                    >
                      <span className="w-7 h-7 rounded bg-gradient-to-tr from-[#6d28d9] to-[#4f46e5] flex items-center justify-center shrink-0">
                        <Music2 className="w-3 h-3 text-white" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-xs truncate ${
                            current ? 'text-purple-300 font-semibold' : 'text-white'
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
                  );
                })}
              </div>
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
  );
}
