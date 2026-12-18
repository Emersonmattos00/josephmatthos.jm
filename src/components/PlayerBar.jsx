import React, { useCallback, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward, X, Music2 } from 'lucide-react';
import { formatSeconds } from '../utils/format';

/**
 * Barra de player fixa no rodapé (estilo Spotify).
 * Quando a faixa tem "Endereço do áudio (MP3)" cadastrado, toca o arquivo
 * real; sem áudio, o tempo avança de forma simulada (1s por segundo)
 * a partir da duração cadastrada. Inclui play/pause, próxima/anterior,
 * busca (clique ou setas do teclado) e fechamento.
 */
export default function PlayerBar({
  track,
  isPlaying,
  positionSec,
  totalSec,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onClose,
  hasNext,
  hasPrev,
  isRealAudio,
}) {
  const duration = Math.max(1, Math.round(totalSec));
  const progress = Math.min(100, (positionSec / duration) * 100);
  const barRef = useRef(null);

  const handleSeekFromEvent = useCallback(
    (clientX) => {
      const el = barRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      onSeek(Math.round(ratio * duration));
    },
    [onSeek, duration]
  );

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSeek(Math.min(duration - 1, positionSec + 5));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSeek(Math.max(0, positionSec - 5));
    }
  };

  return (
    <div
      role="region"
      aria-label="Player de música"
      className="fixed bottom-0 inset-x-0 lg:left-56 z-50 bg-[#121215]/95 backdrop-blur border-t border-[#1f1f24]"
    >
      <div className="flex items-center gap-4 px-4 sm:px-6 py-3">
        {/* Info da faixa */}
        <div className="flex items-center gap-3 min-w-0 w-[38%] sm:w-[28%]">
          {track.coverUrl ? (
            <img
              src={track.coverUrl}
              alt=""
              className="w-9 h-9 rounded-lg object-cover shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-[#6d28d9] to-[#4f46e5] flex items-center justify-center shrink-0">
              <Music2 className="w-4 h-4 text-white" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{track.title}</p>
            <p className="text-[11px] text-zinc-400 truncate">{track.album || 'Single'}</p>
          </div>
        </div>

        {/* Controles + progresso */}
        <div className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onPrev}
              disabled={!hasPrev}
              aria-label="Faixa anterior"
              className="text-zinc-400 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-400 transition"
            >
              <SkipBack className="w-4 h-4 fill-current" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pausar' : 'Tocar'}
              className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition"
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
              className="text-zinc-400 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-400 transition"
            >
              <SkipForward className="w-4 h-4 fill-current" aria-hidden="true" />
            </button>
          </div>

          <div className="w-full flex items-center gap-2.5">
            <span className="text-[10px] text-zinc-400 tabular-nums w-9 text-right">
              {formatSeconds(positionSec)}
            </span>
            <div
              ref={barRef}
              role="slider"
              tabIndex={0}
              aria-label="Progresso da faixa"
              aria-valuemin={0}
              aria-valuemax={duration}
              aria-valuenow={positionSec}
              aria-valuetext={`${formatSeconds(positionSec)} de ${formatSeconds(duration)}`}
              onKeyDown={handleKeyDown}
              onClick={(e) => handleSeekFromEvent(e.clientX)}
              className="relative flex-1 h-4 flex items-center cursor-pointer group/slider"
            >
              <div className="w-full h-1.5 rounded-full bg-[#27272e] overflow-hidden">
                <div
                  className="h-full bg-purple-500 group-hover/slider:bg-purple-400 transition-colors"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div
                className="absolute w-3 h-3 rounded-full bg-white shadow opacity-0 group-hover/slider:opacity-100 transition-opacity pointer-events-none"
                style={{ left: `calc(${progress}% - 6px)` }}
              />
            </div>
            <span className="text-[10px] text-zinc-400 tabular-nums w-9">
              {formatSeconds(duration)}
            </span>
          </div>
        </div>

        {/* Fechar */}
        <div className="flex justify-end w-[38%] sm:w-[28%]">
          {isRealAudio && (
            <span className="hidden sm:inline-flex items-center text-[10px] text-emerald-400 border border-emerald-500/30 rounded-full px-2 py-0.5 mr-2">
              áudio real
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar player"
            className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-[#222228] transition"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
