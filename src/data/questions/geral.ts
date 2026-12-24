import { theme } from './build';

export const geral = theme('geral', {
  facil: [
    ['ger-f1', 'Quantos dias tem um ano bissexto?', '366', ['364', '365', '367'], 'O dia extra é 29 de fevereiro.'],
    ['ger-f2', 'Quantos lados tem um hexágono?', '6', ['5', '7', '8']],
    ['ger-f3', 'Quantos minutos tem uma hora e meia?', '90', ['60', '75', '120']],
  ],
  media: [
    ['ger-m1', 'Quem pintou a «Mona Lisa»?', 'Leonardo da Vinci', ['Miguel Ângelo', 'Rafael', 'Caravaggio'], 'O quadro está no Museu do Louvre, em Paris.'],
    ['ger-m2', 'Que país ofereceu a Estátua da Liberdade aos Estados Unidos?', 'França', ['Reino Unido', 'Itália', 'Espanha'], 'Foi inaugurada em Nova Iorque, em 1886.'],
    ['ger-m3', 'Quantas casas tem um tabuleiro de xadrez?', '64', ['48', '81', '100'], 'São 8 filas de 8 casas.'],
  ],
  dificil: [
    ['ger-d1', 'Que língua tem mais falantes nativos no mundo?', 'Mandarim', ['Inglês', 'Espanhol', 'Hindi']],
    ['ger-d2', 'Quem escreveu «Cem Anos de Solidão»?', 'Gabriel García Márquez', ['Jorge Luis Borges', 'Pablo Neruda', 'Isabel Allende'], 'O romance foi publicado em 1967.'],
    ['ger-d3', 'Que filósofo foi professor de Alexandre, o Grande?', 'Aristóteles', ['Platão', 'Sócrates', 'Epicuro']],
  ],
  expert: [
    ['ger-e2', 'Como se chama o estudo das bandeiras?', 'Vexilologia', ['Numismática', 'Heráldica', 'Filatelia']],
    ['ger-e1', 'Quem pintou «O Jardim das Delícias Terrenas»?', 'Hieronymus Bosch', ['Pieter Bruegel, o Velho', 'Jan van Eyck', 'Albrecht Dürer'], 'O tríptico está no Museu do Prado, em Madrid.'],
    ['ger-e3', 'Na mitologia grega, quem é a mãe de Aquiles?', 'Tétis', ['Hera', 'Deméter', 'Leto'], 'Tétis era uma ninfa do mar.'],
  ],
});
