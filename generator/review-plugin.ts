import { existsSync } from 'node:fs';
import type { IncomingMessage } from 'node:http';
import type { Plugin } from 'vite';
import type { Question } from '../src/game/types.ts';
import { explain, review } from './ai.ts';
import { decide, FILES, read, settle, update } from './store.ts';

async function json(req: IncomingMessage): Promise<unknown> {
  let body = '';
  for await (const chunk of req) body += chunk;
  return JSON.parse(body);
}

/** Página /rever.html e a sua API. Só existe em desenvolvimento: não vai no build. */
export function reviewPlugin(): Plugin {
  return {
    name: 'rever-perguntas',
    apply: 'serve',
    // Aprovar escreve neste ficheiro. Não recarregar as páginas abertas: perdia-se o filtro e o texto por guardar.
    handleHotUpdate: ({ file }) => (/\/questions\.json$/.test(file) ? [] : undefined),
    configureServer(server) {
      server.middlewares.use('/api/rascunhos', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        try {
          if (req.method === 'POST') {
            // Obriga a JSON: impede que outro site envie formulários para aqui.
            if (!req.headers['content-type']?.startsWith('application/json')) throw new Error('Pedido inválido.');
            const body = (await json(req)) as { action: string; ids?: string[]; question?: Question };
            if (body.action === 'editar' && body.question) update([body.question]);
            else if ((body.action === 'aprovar' || body.action === 'rejeitar') && Array.isArray(body.ids)) decide(body.ids, body.action === 'aprovar');
            else if (body.action === 'ia' && Array.isArray(body.ids)) {
              if (existsSync('.env')) process.loadEnvFile('.env');
              settle(await review(read(FILES.drafts).filter((q) => body.ids!.includes(q.id))));
            } else throw new Error('Ação desconhecida.');
          }
          res.end(JSON.stringify({ drafts: read(FILES.drafts), approved: read(FILES.approved).map(({ category, difficulty, level }) => ({ category, difficulty, level })) }));
        } catch (error) {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: explain(error) }));
        }
      });
    },
  };
}
