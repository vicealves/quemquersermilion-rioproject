import { theme } from './build';

export const tecnologia = theme('tecnologia', {
  facil: [
    ['tec-f1', 'Que dispositivo serve para mover o cursor no ecrã?', 'Rato', ['Impressora', 'Coluna de som', 'Microfone']],
    ['tec-f2', 'Que empresa criou o iPhone?', 'Apple', ['Samsung', 'Nokia', 'Sony']],
    ['tec-f3', 'Que símbolo separa o nome do domínio num endereço de email?', '@', ['#', '&', '%']],
  ],
  media: [
    ['tec-m3', 'Quem fundou a Microsoft com Paul Allen?', 'Bill Gates', ['Steve Jobs', 'Larry Page', 'Michael Dell'], 'Foi em 1975.'],
    ['tec-m2', 'Num computador, o que é a CPU?', 'O processador', ['O ecrã', 'O disco', 'A fonte de alimentação'], 'A sigla vem de central processing unit.'],
    ['tec-m1', 'Quantos bits tem normalmente um byte?', '8', ['4', '10', '16']],
  ],
  dificil: [
    ['tec-d2', 'Que número decimal corresponde ao binário 1010?', '10', ['8', '12', '20'], '8 + 2 = 10.'],
    ['tec-d1', 'Quem inventou a World Wide Web?', 'Tim Berners-Lee', ['Vint Cerf', 'Linus Torvalds', 'Marc Andreessen'], 'Trabalhava no CERN, em 1989.'],
    ['tec-d3', 'Quem projetou a Máquina Analítica, no século XIX?', 'Charles Babbage', ['Samuel Morse', 'George Boole', 'Blaise Pascal'], 'Ada Lovelace escreveu notas famosas sobre esta máquina.'],
  ],
  expert: [
    ['tec-e3', 'Que estrutura de dados segue a regra «último a entrar, primeiro a sair»?', 'Pilha', ['Fila', 'Árvore', 'Grafo']],
    ['tec-e2', 'Quem criou a linguagem de programação C?', 'Dennis Ritchie', ['Bjarne Stroustrup', 'James Gosling', 'Guido van Rossum'], 'Criou-a nos Bell Labs, no início dos anos 70.'],
    ['tec-e1', 'Em que ano foi enviada a primeira mensagem pela ARPANET?', '1969', ['1959', '1975', '1983']],
  ],
});
