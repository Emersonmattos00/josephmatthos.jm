import { ArrowLeft, ArrowUp } from 'lucide-react';

const CONTACT = 'contato.josephmatthos@gmail.com';
const PRIVACY = 'privacidade.josephmatthos@gmail.com';
const SUPPORT = 'suporte.josephmatthos@gmail.com';
const UPDATED = '30 de dezembro de 2026';

function Section({ title, children }) {
  return (
    <section className="mt-6">
      <h2 className="text-sm font-bold text-white">{title}</h2>
      <div className="text-sm text-zinc-300 leading-relaxed mt-2 space-y-2">{children}</div>
    </section>
  );
}

function Terms() {
  return (
    <>
      <Section title="1. O serviço">
        <p>
          O Joseph Matthos Música é uma plataforma de música autoral de Emerson José de Mello
          Mattos. Nela você pode ouvir prévias gratuitas, assinar o plano Premium, alugar músicas
          ou álbuns por período determinado e adquirir produtos da loja oficial.
        </p>
      </Section>
      <Section title="2. Conta">
        <p>
          Para assinar, alugar ou salvar favoritos e playlists, você cria uma conta com e-mail e
          senha ou com sua conta Google. Você é responsável por manter sua senha em sigilo e por
          tudo o que acontecer na sua conta. Avise-nos em{' '}
          <a className="text-purple-400" href={`mailto:${SUPPORT}`}>{SUPPORT}</a> se suspeitar de
          uso indevido.
        </p>
      </Section>
      <Section title="3. Planos e aluguéis">
        <p>
          No plano <strong>Gratuito</strong>, você ouve uma prévia de 30 segundos de cada música.
          O <strong>Premium mensal</strong> (R$ 19,90/mês) e o <strong>Premium anual</strong>{' '}
          (R$ 179,90/ano) liberam o catálogo completo e a Rádio Joseph Matthos durante a vigência.
          O <strong>aluguel</strong> libera uma música ou um álbum pelo período escolhido (24
          horas a 15 dias), contado a partir da confirmação do pagamento. Preços podem ser
          atualizados; o valor válido é o exibido no momento da compra.
        </p>
      </Section>
      <Section title="4. Pagamentos">
        <p>
          Os pagamentos são processados pelo Mercado Pago (Pix, cartão e outros meios aceitos por
          ele). A liberação do plano ou aluguel acontece após a confirmação do pagamento pelo
          Mercado Pago. Não armazenamos dados do seu cartão.
        </p>
      </Section>
      <Section title="5. Cancelamento e reembolso">
        <p>
          Você pode deixar de renovar a assinatura a qualquer momento; o acesso Premium continua
          até o fim do período já pago. Conforme o Código de Defesa do Consumidor, compras feitas
          pela internet podem ser canceladas em até 7 dias corridos, com reembolso integral,
          desde que o conteúdo não tenha sido consumido de forma incompatível com o
          arrependimento. Para solicitar, escreva para{' '}
          <a className="text-purple-400" href={`mailto:${SUPPORT}`}>{SUPPORT}</a>.
        </p>
      </Section>
      <Section title="6. Uso permitido">
        <p>
          As músicas são protegidas por direitos autorais. É proibido baixar, copiar, redistribuir,
          revender ou usar as faixas fora da plataforma sem autorização escrita, bem como tentar
          burlar limites de prévia, acessar contas de terceiros ou interferir no funcionamento do
          site. Contas que violarem estas regras podem ser suspensas ou excluídas.
        </p>
      </Section>
      <Section title="7. Disponibilidade">
        <p>
          Trabalhamos para manter o serviço no ar, mas ele pode passar por manutenções ou
          indisponibilidades temporárias. O catálogo pode receber novas músicas e álbuns, e itens
          podem ser removidos por questões de direitos ou produção.
        </p>
      </Section>
      <Section title="8. Alterações destes termos">
        <p>
          Estes termos podem ser atualizados. Mudanças relevantes serão avisadas no site, e o uso
          contínuo após a publicação significa concordância com a nova versão.
        </p>
      </Section>
      <Section title="9. Contato">
        <p>
          Dúvidas gerais: <a className="text-purple-400" href={`mailto:${CONTACT}`}>{CONTACT}</a>.
          Suporte: <a className="text-purple-400" href={`mailto:${SUPPORT}`}>{SUPPORT}</a>.
        </p>
      </Section>
    </>
  );
}

function Privacy() {
  return (
    <>
      <Section title="1. Quem somos">
        <p>
          O Joseph Matthos Música, de Emerson José de Mello Mattos, é o controlador dos dados
          pessoais tratados nesta plataforma, conforme a Lei Geral de Proteção de Dados (LGPD —
          Lei nº 13.709/2018). Contato do encarregado de privacidade:{' '}
          <a className="text-purple-400" href={`mailto:${PRIVACY}`}>{PRIVACY}</a>.
        </p>
      </Section>
      <Section title="2. Dados que coletamos">
        <p>
          <strong>Cadastro:</strong> nome, e-mail e senha (guardada de forma criptografada) ou, no
          login com Google, nome e e-mail da conta Google. <strong>Uso:</strong> favoritos,
          playlists, histórico de reprodução e contadores de plays. <strong>Compras:</strong>{' '}
          plano/aluguel contratado, valores, datas e identificador do pagamento no Mercado Pago —
          nunca o número do seu cartão. <strong>Técnicos:</strong> registros de acesso necessários
          à segurança e ao funcionamento (como endereço IP e navegador), conforme o Marco Civil da
          Internet.
        </p>
      </Section>
      <Section title="3. Para que usamos">
        <p>
          Criar e proteger sua conta; liberar o conteúdo contratado (Premium, aluguéis e rádio);
          salvar favoritos e playlists; processar pagamentos e emitir comprovantes; dar suporte;
          melhorar o catálogo a partir de estatísticas de reprodução; e cumprir obrigações legais.
          Não vendemos seus dados pessoais.
        </p>
      </Section>
      <Section title="4. Com quem compartilhamos">
        <p>
          Apenas com os serviços necessários para operar a plataforma: <strong>Mercado Pago</strong>{' '}
          (pagamentos), <strong>Google</strong> (quando você usa o login social), e provedores de
          hospedagem e banco de dados que armazenam o site e as contas. Cada um trata os dados
          conforme suas próprias políticas e a LGPD.
        </p>
      </Section>
      <Section title="5. Cookies e armazenamento local">
        <p>
          Usamos cookies de sessão para manter você conectado e armazenamento local do navegador
          para lembrar preferências, favoritos e o estado do player. Você pode limpar esses dados
          nas configurações do navegador; isso pode encerrar sua sessão no aparelho.
        </p>
      </Section>
      <Section title="6. Seus direitos (LGPD)">
        <p>
          Você pode pedir, a qualquer momento: confirmação e acesso aos seus dados, correção de
          dados incompletos ou desatualizados, exclusão da conta e dos dados, portabilidade e
          informações sobre compartilhamentos. Escreva para{' '}
          <a className="text-purple-400" href={`mailto:${PRIVACY}`}>{PRIVACY}</a> — respondemos
          nos prazos da LGPD. A exclusão da conta remove favoritos, playlists, aluguéis e
          assinatura; registros que a lei obriga a guardar (como os de pagamento) são mantidos pelo
          prazo legal.
        </p>
      </Section>
      <Section title="7. Segurança e retenção">
        <p>
          Senhas são armazenadas com criptografia, o acesso administrativo é restrito e as
          comunicações usam HTTPS. Guardamos seus dados enquanto a conta existir e, depois, apenas
          pelo tempo exigido por lei.
        </p>
      </Section>
      <Section title="8. Alterações desta política">
        <p>
          Esta política pode ser atualizada; a versão vigente estará sempre nesta página, com a
          data da última atualização.
        </p>
      </Section>
      <Section title="9. Contato">
        <p>
          Privacidade e LGPD: <a className="text-purple-400" href={`mailto:${PRIVACY}`}>{PRIVACY}</a>.
          Suporte: <a className="text-purple-400" href={`mailto:${SUPPORT}`}>{SUPPORT}</a>. Outros
          assuntos: <a className="text-purple-400" href={`mailto:${CONTACT}`}>{CONTACT}</a>.
        </p>
      </Section>
    </>
  );
}

export default function LegalPage({ kind, onNavigate }) {
  const isTerms = kind === 'terms';
  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-3xl mx-auto">
      <button
        type="button"
        onClick={() => onNavigate?.('home')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 bg-[#1f1f1f] hover:bg-[#2a2a2a] hover:text-white rounded-full px-3.5 py-1.5 transition mb-5"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Voltar para o site
      </button>
      <h1 className="text-2xl font-extrabold text-white">
        {isTerms ? 'Termos de Uso' : 'Política de Privacidade'}
      </h1>
      <p className="text-xs text-zinc-500 mt-1.5">Última atualização: {UPDATED}</p>
      {isTerms ? <Terms /> : <Privacy />}

      <div className="mt-10 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 bg-[#1f1f1f] hover:bg-[#2a2a2a] hover:text-white rounded-full px-3.5 py-1.5 transition"
        >
          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" /> Voltar ao topo
        </button>
        <button
          type="button"
          onClick={() => onNavigate?.('home')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 bg-[#1f1f1f] hover:bg-[#2a2a2a] hover:text-white rounded-full px-3.5 py-1.5 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Voltar para o site
        </button>
      </div>
    </div>
  );
}
