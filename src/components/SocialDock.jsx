import React from 'react';
import SocialLinks from './SocialLinks';

/**
 * Widget flutuante de redes sociais — canto inferior direito da tela, em
 * todas as páginas do site.
 *
 * Quando o player está aberto, o widget sobe para ficar acima dos controles
 * (usa a mesma folga que o Layout reserva para o conteúdo: 224px no celular
 * e 112px a partir de sm). Sem player, encosta no canto da tela.
 */
export default function SocialDock({ playerVisible = false }) {
  return (
    <div
      className={`fixed right-3 sm:right-4 z-40 transition-[bottom] duration-300 ${
        playerVisible ? 'bottom-56 sm:bottom-28' : 'bottom-4 sm:bottom-5'
      }`}
    >
      <SocialLinks variant="dock" />
    </div>
  );
}
