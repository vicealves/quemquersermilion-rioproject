# Debaixo da Língua (nome provisório)

Jogo de perguntas para telemóvel, modo individual. TypeScript e Vite, sem framework.

    npm install
    npm run dev      # jogar em desenvolvimento
    npm test         # testes
    npm run build    # verifica tipos e gera dist/

- `src/config.ts`: nome, patamares, dificuldade, temas e tempo de suspense. Ao juntar ou tirar um tema, o nome antigo fica em `MERGED`, porque os jogadores ainda o têm guardado
- `src/data/questions.json`: perguntas aprovadas, as únicas que entram no jogo
- `docs/revisao-perguntas.md`: o que mudou na revisão das perguntas, e porquê
- `generator/`: gerador de perguntas e página de revisão (não vão para o jogo)
- `src/game/`: regras, sem interface
- `src/game/helps.ts`: ajudas (50:50, Público, Trocar)
- `src/game/ranked.ts`: modo Competitivo (pontos, ligas e escolha da pergunta seguinte)
- `src/game/calendar.ts`: Desafio do dia e Tema da semana, decididos pela data
- `src/game/profile.ts`: perfil do jogador (só no dispositivo)
- `src/ui/`: ecrãs e estilos
- `src/ui/feedback.ts`: texto do botão "Dar opinião" (o jogo não envia nada sozinho)
- `src/main.ts`: liga as regras aos ecrãs

## Modos

- **Jogar**: escolhes dificuldade e tema. 12 perguntas, acaba ao primeiro erro.
- **Desafio do dia**: 12 perguntas iguais para quem tem a mesma versão do jogo, uma tentativa por dia. Segunda e terça Fácil, quarta e quinta Médio, sexta e sábado Difícil, domingo Expert.
- **Competitivo**: sempre 12 perguntas, mesmo com erros. Os pontos sobem e descem a cada resposta, e a dificuldade segue os pontos. Acertar com ajuda vale metade. Sair a meio conta a pergunta aberta como errada.
- **Tema da semana**: muda à segunda-feira e dá experiência a dobrar em qualquer modo.

Sem conta, tudo fica guardado só no dispositivo. Os pontos são calculados no telemóvel, por isso quem souber mexer no código consegue falsificá-los, e mudar a data deixa repetir o desafio.

## Conta e Firebase

A conta é opcional e serve para guardar o progresso. Quem joga sem conta não contacta o Firebase.

- `src/firebase.ts`: configuração do projeto (valores públicos)
- `src/cloud.ts`: pedidos ao Authentication e ao Firestore
- `src/account.ts`: sessão, e quando se lê e escreve
- `src/game/save.ts`: o que se guarda, e como se junta o dispositivo com a conta
- `src/ui/account-view.ts`: ecrãs de conta
- `src/ui/legal.ts`: Política de Privacidade e Termos (atualizar também a data)
- `firestore.rules`: cada um só lê e escreve no seu documento, pontos impossíveis são recusados, e só o administrador consulta os outros

Coleção `users`, um documento por `uid`: `username`, `avatar`, `bestScore`, `totalPoints`, `gamesPlayed`, `rankedPoints`, `save` (o jogo completo, em texto) e `updatedAt`. O email não fica aqui.

Gasto: 1 leitura ao abrir o jogo com sessão (ou ao voltar depois de 5 minutos), mais 1 por hora para as correções, e 1 escrita no fim de cada partida ou ao mudar o perfil. Nunca a cada pergunta.

## Administração

Menu dentro do jogo, em Perfil: números, perguntas assinaladas, e corrigir ou desligar perguntas. Código em `src/admin.ts` e `src/cloud-admin.ts`, descarregado só ao abrir. **Quem protege é o `firestore.rules`**, não o botão: a conta tem de ter uma ficha em `admins`, entrar pelo Google e confirmar quem é de 12 em 12 horas.

Dar acesso: a pessoa entra no jogo com o Google; na consola do Firebase, copia-se o UID em Authentication e cria-se em Firestore o documento `admins/<UID>`, com um campo qualquer; a pessoa sai da conta e volta a entrar. Tirar acesso: apagar esse documento.

- `config/questions`: as correções. Quem tem conta recebe-as ao abrir o jogo, no máximo uma hora depois. Quem joga sem conta só as recebe na publicação seguinte.
- `reports/<pergunta>`: contadores das perguntas assinaladas, sem dizer quem assinalou.
- Passar as correções para o jogo: em Perguntas, «Copiar correções», colar num ficheiro e correr `npm run correcoes -- ficheiro.json`. Depois publicar. Na correção seguinte, o menu esquece as que o jogo já tem.

## Segurança

- `firebase.json`: o browser só aceita código do próprio site e do login Google. Um serviço externo novo tem de ser acrescentado à `Content-Security-Policy`.
- Os limites de pontos em `firestore.rules` seguem `LADDER` e `src/game/ranked.ts`. Se mudarem as regras do jogo, mudam os dois.
- `src/log.ts`: avisos técnicos, só em desenvolvimento. O site publicado não escreve na consola nem leva sourcemaps.
- App Check (contra bots), com reCAPTCHA Enterprise: `src/firebase.ts` envia a prova em cada pedido, só no site publicado. Quem joga sem conta não o descarrega. Para recusar pedidos sem prova, carregar em «Aplicar» (Enforce) no Firestore, na consola do Firebase, e só depois de as métricas mostrarem os pedidos verificados. A partir daí, `npm run dev` precisa de um token de depuração do App Check para usar contas.
- Não protegido: as respostas vão dentro do jogo, os pontos são calculados no telemóvel e o Desafio do dia segue a data do telemóvel. Antes de haver tabela de jogadores ou prémios, isto tem de passar para um servidor.

## Publicar

    npx firebase-tools@16 login    # só na primeira vez
    npm run deploy                 # build, regras do Firestore e site

## Criar perguntas

    npm run gerar                                  # rascunhos da Wikidata, todos os temas
    npm run gerar -- --tema arte --quantos 5       # um tema, até 5 por dificuldade e nível
    npm run gerar -- --tema comida --ia            # com IA (paga), também para temas sem Wikidata
    npm run aprovar                                # a IA corrige, explica e aprova sozinha (paga)
    npm run dev                                    # rever e aprovar em /rever.html

A IA precisa de acesso à API da Claude: `ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart`.
A chave também pode ficar num ficheiro `.env`, que o git ignora.

Um tema abre numa dificuldade quando tem 15 perguntas aprovadas: 5 de cada nível.
O gerador não passa de 8 perguntas com o mesmo molde (15 para livros, quadros e filmes): ver `maxOf` em `generator/recipes.ts`.
