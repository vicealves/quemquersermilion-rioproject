import type { Difficulty, Question } from '../game/types';

const q = (
  id: string, difficulty: Difficulty, category: string, question: string,
  options: [string, string, string, string], correctOptionIndex: number, explanation?: string,
): Question => ({ id, difficulty, category, question, options, correctOptionIndex, ...(explanation && { explanation }) });

// A ordem das opções é baralhada em cada partida.
export const QUESTIONS: readonly Question[] = [
  q('f01', 'facil', 'Portugal', 'Qual é a capital de Portugal?', ['Lisboa', 'Porto', 'Coimbra', 'Braga'], 0),
  q('f02', 'facil', 'Cultura geral', 'Quantos dias tem um ano bissexto?', ['364', '365', '366', '367'], 2, 'O dia extra é 29 de fevereiro.'),
  q('f03', 'facil', 'Ciência e natureza', 'Que planeta é conhecido como planeta vermelho?', ['Vénus', 'Marte', 'Saturno', 'Neptuno'], 1, 'A cor vem do óxido de ferro na superfície.'),
  q('f04', 'facil', 'Cultura geral', 'Quantos lados tem um hexágono?', ['5', '6', '7', '8'], 1),
  q('f05', 'facil', 'Ciência e natureza', 'Ao nível do mar, a que temperatura congela a água pura?', ['0 °C', '10 °C', '32 °C', '100 °C'], 0),
  q('f06', 'facil', 'História e geografia', 'Que oceano banha a costa de Portugal continental?', ['Índico', 'Pacífico', 'Ártico', 'Atlântico'], 3),
  q('f07', 'facil', 'Desporto', 'Com quantos jogadores em campo começa cada equipa num jogo de futebol de 11?', ['9', '10', '11', '12'], 2, 'São dez jogadores de campo e um guarda-redes.'),
  q('f08', 'facil', 'Ciência e natureza', 'Que gás absorvem as plantas para fazer a fotossíntese?', ['Dióxido de carbono', 'Hélio', 'Metano', 'Hidrogénio'], 0),
  q('f09', 'facil', 'Ciência e natureza', 'Qual é o maior animal do planeta?', ['Elefante-africano', 'Baleia-azul', 'Girafa', 'Tubarão-baleia'], 1, 'Pode ultrapassar os 30 metros de comprimento.'),
  q('f10', 'facil', 'Música e cinema', 'Quantas cordas tem normalmente um violino?', ['3', '4', '6', '8'], 1),
  q('f11', 'facil', 'Portugal', 'Que rio desagua junto à cidade do Porto?', ['Tejo', 'Mondego', 'Guadiana', 'Douro'], 3),
  q('f12', 'facil', 'Ciência e natureza', 'Que inseto produz mel?', ['Abelha', 'Borboleta', 'Libélula', 'Joaninha'], 0),

  q('m01', 'media', 'Portugal', 'Em que ano aconteceu a Revolução dos Cravos?', ['1968', '1972', '1974', '1976'], 2, 'Foi a 25 de abril de 1974.'),
  q('m02', 'media', 'Ciência e natureza', 'Que elemento químico tem o símbolo Au?', ['Prata', 'Ouro', 'Alumínio', 'Cobre'], 1, 'Vem do latim aurum.'),
  q('m03', 'media', 'Portugal', 'Quem escreveu «Os Lusíadas»?', ['Fernando Pessoa', 'Eça de Queirós', 'Gil Vicente', 'Luís de Camões'], 3, 'A obra foi publicada em 1572.'),
  q('m04', 'media', 'História e geografia', 'Qual é a capital da Austrália?', ['Camberra', 'Sydney', 'Melbourne', 'Perth'], 0),
  q('m05', 'media', 'Portugal', 'Qual é a montanha mais alta de Portugal?', ['Serra da Estrela', 'Pico Ruivo', 'Montanha do Pico', 'Serra do Gerês'], 2, 'Fica nos Açores e tem 2351 metros.'),
  q('m06', 'media', 'Ciência e natureza', 'Quantos ossos tem normalmente o esqueleto de um adulto?', ['186', '206', '226', '246'], 1),
  q('m07', 'media', 'Ciência e natureza', 'Qual é o maior planeta do Sistema Solar?', ['Saturno', 'Úrano', 'Terra', 'Júpiter'], 3),
  q('m08', 'media', 'Cultura geral', 'Quem pintou a «Mona Lisa»?', ['Leonardo da Vinci', 'Miguel Ângelo', 'Rafael', 'Caravaggio'], 0, 'O quadro está no Museu do Louvre, em Paris.'),
  q('m09', 'media', 'Tecnologia', 'Quantos bits tem normalmente um byte?', ['4', '8', '10', '16'], 1),

  q('d01', 'dificil', 'História e geografia', 'Em que ano foi assinado o Tratado de Tordesilhas?', ['1488', '1492', '1494', '1500'], 2, 'Dividiu as novas terras entre Portugal e Castela.'),
  q('d02', 'dificil', 'Ciência e natureza', 'Qual é o símbolo químico do tungsténio?', ['W', 'Tg', 'Tu', 'Ts'], 0, 'Vem de wolfram, o outro nome do metal: volfrâmio.'),
  q('d03', 'dificil', 'História e geografia', 'Qual é a capital do Cazaquistão?', ['Almaty', 'Astana', 'Tasquente', 'Bisqueque'], 1, 'Chamou-se Nur-Sultan entre 2019 e 2022.'),
  q('d04', 'dificil', 'Música e cinema', 'Quem compôs a ópera «As Bodas de Fígaro»?', ['Verdi', 'Rossini', 'Puccini', 'Mozart'], 3, 'Estreou em Viena, em 1786.'),
  q('d05', 'dificil', 'Portugal', 'Que português recebeu o Prémio Nobel da Medicina em 1949?', ['Egas Moniz', 'Ricardo Jorge', 'Abel Salazar', 'Sousa Martins'], 0),
  q('d06', 'dificil', 'Ciência e natureza', 'Que planeta demora mais tempo a rodar sobre si próprio do que a dar a volta ao Sol?', ['Mercúrio', 'Marte', 'Vénus', 'Neptuno'], 2, 'Uma rotação dura cerca de 243 dias terrestres; a órbita, cerca de 225.'),
  q('d07', 'dificil', 'Tecnologia', 'Quem projetou a Máquina Analítica, no século XIX?', ['Alan Turing', 'Charles Babbage', 'George Boole', 'Blaise Pascal'], 1, 'Ada Lovelace escreveu notas famosas sobre esta máquina.'),
  q('d08', 'dificil', 'Ciência e natureza', 'Qual é o osso mais pequeno do corpo humano?', ['Martelo', 'Bigorna', 'Falange', 'Estribo'], 3, 'Fica no ouvido médio e mede cerca de 3 milímetros.'),
  q('d09', 'dificil', 'História e geografia', 'Que estreito separa a Ásia da América do Norte?', ['Bering', 'Magalhães', 'Ormuz', 'Bósforo'], 0),
];
