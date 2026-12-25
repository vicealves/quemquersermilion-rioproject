import { esc } from './parts';

export type LegalId = 'privacidade' | 'termos';

/** Um parágrafo, ou uma lista (`ol`: com números). */
type Block = string | { list: readonly string[]; ordered?: boolean };
interface Doc {
  title: string;
  intro: string;
  sections: readonly (readonly [title: string, ...blocks: Block[]])[];
}

const UPDATED = 'Última atualização: Dezembro de 2026';
const CONTACT = 'alvesvicente04@gmail.com';

const DOCS: Record<LegalId, Doc> = {
  privacidade: {
    title: 'Política de Privacidade',
    intro: 'A presente Política de Privacidade explica como o jogo "Debaixo da Língua" recolhe, utiliza e protege os dados pessoais dos utilizadores durante a fase de testes (Beta), em conformidade com o Regulamento Geral sobre a Proteção de Dados (RGPD - Regulamento (UE) 2016/679).',
    sections: [
      ['1. Responsável pelo Tratamento de Dados', 'O responsável pelo tratamento dos dados recolhidos através deste jogo é Vicente Alves.'],
      ['2. Dados Recolhidos e Finalidade',
        'Para permitir a criação de perfis e o funcionamento do jogo, recolhemos apenas os dados estritamente necessários:',
        { list: [
          'Dados de Autenticação: Endereço de e-mail e identificador único de utilizador (UID), bem como o nome e foto de perfil associados caso opte por iniciar sessão com a conta Google.',
          'Dados de Perfil e Jogo: Nome de utilizador (username), avatar escolhido, pontuações, estatísticas de partidas e progresso acumulado.',
        ] },
        'Estes dados são utilizados exclusivamente para:',
        { ordered: true, list: [
          'Criar e gerir a sua conta de jogador;',
          'Guardar o seu progresso e apresentar tabelas de classificação (leaderboards);',
          'Corrigir erros técnicos e melhorar a estabilidade do jogo durante a fase Beta.',
        ] }],
      ['3. Armazenamento e Partilha de Dados', { list: [
        'Os dados são armazenados de forma segura através da infraestrutura Google Firebase (Firebase Authentication e Cloud Firestore), da Google. Os dados de autenticação podem ser tratados nos Estados Unidos, com as garantias previstas no RGPD.',
        'Os outros jogadores não têm acesso ao seu nome de utilizador, avatar, pontuações, progresso ou endereço de e-mail.',
        'O responsável pelo jogo pode consultar o nome de utilizador, as pontuações e as estatísticas dos jogadores para gerir o jogo. Quando assinala uma pergunta com erro, guardamos apenas quantas vezes foi assinalada e o motivo, sem registar quem o fez.',
        'Para proteger as contas contra programas automáticos (bots), usamos o Firebase App Check com o reCAPTCHA Enterprise, da Google. Quando abre o ecrã de conta ou joga com sessão iniciada, a Google recebe dados técnicos, como o endereço IP e informação sobre o dispositivo, o navegador e a utilização da página, e pode guardar um cookie de segurança. Quem joga sem conta não passa por esta verificação.',
        'Não vendemos, alugamos nem partilhamos os seus dados pessoais com terceiros para fins comerciais ou publicitários.',
        'Não utilizamos cookies de rastreamento ou publicidade, recorrendo apenas ao armazenamento local do navegador estritamente necessário para manter a sua sessão ativa.',
      ] }],
      ['4. Conservação e Eliminação dos Dados', `Os seus dados são conservados enquanto mantiver a sua conta ativa no jogo. Pode eliminar a sua conta e todos os dados associados a qualquer momento diretamente nas definições do seu perfil no jogo, ou enviando um pedido para ${CONTACT}.`],
      ['5. Direitos do Utilizador',
        `Nos termos do RGPD, tem o direito de solicitar o acesso, retificação, limitação, portabilidade ou eliminação dos seus dados pessoais a qualquer momento, através do e-mail ${CONTACT}.`,
        'Se considerar que os seus dados não estão a ser tratados corretamente, pode também apresentar queixa à Comissão Nacional de Proteção de Dados (CNPD), em www.cnpd.pt.'],
      ['6. Idade Mínima', `Para criar conta é necessário ter pelo menos 13 anos. Os menores de 13 anos só podem criar conta com a autorização dos pais ou de quem exerça as responsabilidades parentais. Se souber de uma conta criada sem essa autorização, escreva para ${CONTACT} e a conta será eliminada.`],
    ],
  },
  termos: {
    title: 'Termos e Condições de Utilização',
    intro: 'Bem-vindo ao "Debaixo da Língua". Ao criar uma conta ou jogar, concorda com os presentes Termos e Condições.',
    sections: [
      ['1. Natureza do Jogo e Prémios Fictícios', { list: [
        'O "Debaixo da Língua" é um jogo de perguntas e cultura geral de caráter exclusivamente recreativo e gratuito.',
        'Quaisquer valores monetários, pontos, moedas ou prémios exibidos no decorrer das partidas são meramente fictícios e virtuais, não tendo qualquer valor financeiro real nem conferindo direito a pagamentos, reembolsos ou prémios físicos.',
      ] }],
      ['2. Versão de Testes (Beta)', { list: [
        'O jogo encontra-se atualmente em fase de testes (Beta), podendo conter erros técnicos, falhas de desempenho ou imprecisões nas perguntas.',
        'A equipa reserva-se o direito de alterar mecânicas, atualizar conteúdos ou reiniciar pontuações e classificações (resets) a qualquer momento antes do lançamento oficial, sem aviso prévio.',
      ] }],
      ['3. Regras de Conduta e Contas', { list: [
        'O utilizador compromete-se a não escolher nomes de utilizador (usernames) ofensivos, difamatórios ou que violem direitos de terceiros.',
        'É estritamente proibido explorar falhas técnicas (exploits), utilizar programas automáticos (bots) ou manipular pontuações.',
        'Reservamo-nos o direito de suspender ou eliminar contas que violem estas regras durante os testes.',
      ] }],
      ['4. Propriedade Intelectual', 'Todos os elementos do jogo, incluindo o nome "Debaixo da Língua", código, design, textos e base de dados de perguntas, são propriedade dos respetivos criadores e não podem ser copiados, distribuídos ou explorados comercialmente sem autorização prévia.'],
      ['5. Limitação de Responsabilidade', 'O jogo é fornecido "tal como está" (as is), não sendo garantida a sua disponibilidade ininterrupta.'],
      ['6. Lei Aplicável e Contacto', `Estes Termos regem-se pela legislação portuguesa. Para qualquer questão, sugestão ou reporte de erros durante a fase Beta, contacte: ${CONTACT}.`],
    ],
  },
};

const text = (s: string) => esc(s).replace(CONTACT, `<a href="mailto:${CONTACT}">${CONTACT}</a>`);
function block(b: Block): string {
  if (typeof b === 'string') return `<p>${text(b)}</p>`;
  const tag = b.ordered ? 'ol' : 'ul';
  return `<${tag}>${b.list.map((item) => `<li>${text(item)}</li>`).join('')}</${tag}>`;
}

/** Abre o texto por cima do ecrã atual, sem perder o que já estava escrito no registo. */
export function openLegal(root: HTMLElement, id: LegalId): void {
  const { title, intro, sections } = DOCS[id];
  const box = document.createElement('dialog');
  box.className = 'legal';
  box.setAttribute('aria-labelledby', 'legal-title');
  box.innerHTML = `<h2 id="legal-title" tabindex="-1" autofocus>${title}</h2>
    <div class="text" tabindex="0" role="region" aria-labelledby="legal-title"><p class="note">${UPDATED}</p>${block(intro)}${sections.map(([name, ...blocks]) => `<h3>${name}</h3>${blocks.map(block).join('')}`).join('')}</div>
    <button class="btn" data-action="legal-close">Fechar</button>`;
  box.addEventListener('close', () => box.remove());
  root.append(box);
  box.showModal();
}

export const legalLinks = (): string =>
  '<button type="button" data-action="legal" data-doc="termos">Termos e Condições</button><button type="button" data-action="legal" data-doc="privacidade">Política de Privacidade</button>';

export const legalFooter = (): string => `<footer class="legal-links">${legalLinks()}</footer>`;
