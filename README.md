# Quiz (nome provisório)

Jogo de perguntas para telemóvel, modo individual. TypeScript e Vite, sem framework.

    npm install
    npm run dev      # jogar em desenvolvimento
    npm test         # testes
    npm run build    # verifica tipos e gera dist/

- `src/config.ts`: nome, patamares, dificuldade e tempo de suspense
- `src/data/questions.json`: perguntas aprovadas, as únicas que entram no jogo
- `generator/`: gerador de perguntas e página de revisão (não vão para o jogo)
- `src/game/`: regras, sem interface
- `src/game/helps.ts`: ajudas (50:50, Público, Trocar)
- `src/game/profile.ts`: perfil do jogador (só no dispositivo)
- `src/ui/`: ecrãs e estilos
- `src/main.ts`: liga as regras aos ecrãs

## Criar perguntas

    npm run gerar                                  # rascunhos da Wikidata, todos os temas
    npm run gerar -- --tema arte --quantos 5       # um tema, até 5 por dificuldade e nível
    npm run gerar -- --tema comida --ia            # com IA (paga), também para temas sem Wikidata
    npm run aprovar                                # a IA corrige, explica e aprova sozinha (paga)
    npm run dev                                    # rever e aprovar em /rever.html

A IA precisa de acesso à API da Claude: `ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart`.
A chave também pode ficar num ficheiro `.env`, que o git ignora.

Um tema abre numa dificuldade quando tem 15 perguntas aprovadas: 5 de cada nível.
