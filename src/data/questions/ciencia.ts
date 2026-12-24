import { theme } from './build';

export const ciencia = theme('ciencia', {
  facil: [
    ['cie-f3', 'Que inseto produz mel?', 'Abelha', ['Borboleta', 'Libélula', 'Joaninha']],
    ['cie-f1', 'Que planeta é conhecido como planeta vermelho?', 'Marte', ['Vénus', 'Saturno', 'Neptuno'], 'A cor vem do óxido de ferro na superfície.'],
    ['cie-f2', 'Ao nível do mar, a que temperatura congela a água pura?', '0 °C', ['10 °C', '32 °C', '100 °C']],
  ],
  media: [
    ['cie-m1', 'Que gás absorvem as plantas para fazer a fotossíntese?', 'Dióxido de carbono', ['Hélio', 'Metano', 'Hidrogénio']],
    ['cie-m2', 'Que elemento químico tem o símbolo Au?', 'Ouro', ['Prata', 'Alumínio', 'Cobre'], 'Vem do latim aurum.'],
    ['cie-m3', 'Quantos ossos tem normalmente o esqueleto de um adulto?', '206', ['186', '226', '246']],
  ],
  dificil: [
    ['cie-d2', 'Qual é o osso mais pequeno do corpo humano?', 'Estribo', ['Martelo', 'Bigorna', 'Falange'], 'Fica no ouvido médio e mede cerca de 3 milímetros.'],
    ['cie-d1', 'Que planeta demora mais tempo a rodar sobre si próprio do que a dar a volta ao Sol?', 'Vénus', ['Mercúrio', 'Marte', 'Neptuno'], 'Uma rotação dura cerca de 243 dias terrestres; a órbita, cerca de 225.'],
    ['cie-d3', 'Qual é o símbolo químico do tungsténio?', 'W', ['Tg', 'Tu', 'Ts'], 'Vem de wolfram, o outro nome do metal: volfrâmio.'],
  ],
  expert: [
    ['cie-e3', 'Qual é a única lua do Sistema Solar com uma atmosfera densa?', 'Titã', ['Europa', 'Ganimedes', 'Tritão'], 'Titã é a maior lua de Saturno.'],
    ['cie-e2', 'Qual é a unidade do Sistema Internacional para a atividade radioativa?', 'Becquerel', ['Sievert', 'Gray', 'Tesla'], 'Um becquerel é um decaimento por segundo.'],
    ['cie-e1', 'Que partícula transmite a força nuclear forte entre quarks?', 'Gluão', ['Fotão', 'Bosão W', 'Neutrino']],
  ],
});
