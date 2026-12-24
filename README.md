# Quiz (nome provisório)

Jogo de perguntas para telemóvel, modo individual. TypeScript e Vite, sem framework.

    npm install
    npm run dev      # jogar em desenvolvimento
    npm test         # testes
    npm run build    # verifica tipos e gera dist/

- `src/config.ts`: nome, patamares, dificuldade e tempo de suspense
- `src/data/questions/`: perguntas, um ficheiro por tema
- `src/game/`: regras, sem interface
- `src/game/helps.ts`: ajudas (50:50, Público, Trocar)
- `src/game/profile.ts`: perfil do jogador (só no dispositivo)
- `src/ui/`: ecrãs e estilos
- `src/main.ts`: liga as regras aos ecrãs
