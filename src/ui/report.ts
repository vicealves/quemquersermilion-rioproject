import { REASONS } from '../game/reports';

/** Janela para assinalar a pergunta que está no ecrã. */
export function openReport(root: HTMLElement): void {
  const box = document.createElement('dialog');
  box.className = 'report';
  box.setAttribute('aria-labelledby', 'report-title');
  box.innerHTML = `<h2 id="report-title">O que está mal nesta pergunta?</h2>
    ${Object.entries(REASONS).map(([id, label]) => `<button class="btn quiet" data-action="report-send" data-reason="${id}">${label}</button>`).join('')}
    <p class="error" role="alert"></p><button class="btn" data-action="report-close">Voltar à partida</button>`;
  box.addEventListener('close', () => box.remove());
  root.append(box);
  box.showModal();
}
