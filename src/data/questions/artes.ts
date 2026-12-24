import { theme } from './build';

export const artes = theme('artes', {
  facil: [
    ['art-f2', 'Qual destes é um instrumento de sopro?', 'Flauta', ['Harpa', 'Tambor', 'Violoncelo']],
    ['art-f3', 'Que banda gravou «Let It Be»?', 'The Beatles', ['Queen', 'ABBA', 'The Rolling Stones']],
    ['art-f1', 'Quantas cordas tem normalmente um violino?', '4', ['3', '6', '8']],
  ],
  media: [
    ['art-m3', 'Quem era o vocalista dos Queen em «Bohemian Rhapsody»?', 'Freddie Mercury', ['David Bowie', 'Mick Jagger', 'Elton John']],
    ['art-m2', 'Quem realizou «E.T. – O Extraterrestre»?', 'Steven Spielberg', ['George Lucas', 'James Cameron', 'Ridley Scott']],
    ['art-m1', 'Quantas teclas tem normalmente um piano?', '88', ['66', '76', '96'], 'São 52 brancas e 36 pretas.'],
  ],
  dificil: [
    ['art-d3', 'Quem compôs «As Quatro Estações»?', 'Antonio Vivaldi', ['Johann Sebastian Bach', 'Georg Friedrich Händel', 'Joseph Haydn'], 'São quatro concertos para violino.'],
    ['art-d2', 'Quem realizou o filme «Psico», de 1960?', 'Alfred Hitchcock', ['Orson Welles', 'Stanley Kubrick', 'Billy Wilder']],
    ['art-d1', 'Quem compôs a ópera «As Bodas de Fígaro»?', 'Mozart', ['Verdi', 'Rossini', 'Puccini'], 'Estreou em Viena, em 1786.'],
  ],
  expert: [
    ['art-e1', 'Quem realizou «Os Sete Samurais»?', 'Akira Kurosawa', ['Yasujiro Ozu', 'Kenji Mizoguchi', 'Takeshi Kitano'], 'O filme é de 1954.'],
    ['art-e2', 'Quem compôs «A Sagração da Primavera»?', 'Igor Stravinsky', ['Claude Debussy', 'Sergei Prokofiev', 'Maurice Ravel'], 'A estreia, em Paris em 1913, causou escândalo.'],
    ['art-e3', 'Que filme ganhou o prémio principal na primeira cerimónia dos Óscares, em 1929?', '«Asas»', ['«Metrópolis»', '«O Cantor de Jazz»', '«Luzes da Cidade»']],
  ],
});
