import { theme } from './build';

export const historia = theme('historia', {
  facil: [
    ['his-f2', 'Qual é a capital de Espanha?', 'Madrid', ['Barcelona', 'Sevilha', 'Valência']],
    ['his-f1', 'Que oceano banha a costa de Portugal continental?', 'Atlântico', ['Índico', 'Pacífico', 'Ártico']],
    ['his-f3', 'Em que continente fica o deserto do Sara?', 'África', ['Ásia', 'Oceânia', 'América do Sul']],
  ],
  media: [
    ['his-m3', 'Qual é o maior oceano do mundo?', 'Pacífico', ['Atlântico', 'Índico', 'Ártico']],
    ['his-m2', 'Em que ano caiu o Muro de Berlim?', '1989', ['1979', '1985', '1993']],
    ['his-m1', 'Qual é a capital da Austrália?', 'Camberra', ['Sydney', 'Melbourne', 'Perth']],
  ],
  dificil: [
    ['his-d1', 'Em que ano foi assinado o Tratado de Tordesilhas?', '1494', ['1488', '1492', '1500'], 'Dividiu as novas terras entre Portugal e Castela.'],
    ['his-d3', 'Que estreito separa a Ásia da América do Norte?', 'Bering', ['Magalhães', 'Ormuz', 'Bósforo']],
    ['his-d2', 'Qual é a capital do Cazaquistão?', 'Astana', ['Almaty', 'Tasquente', 'Bisqueque'], 'Chamou-se Nur-Sultan entre 2019 e 2022.'],
  ],
  expert: [
    ['his-e3', 'Em que ano conquistaram os Otomanos Constantinopla?', '1453', ['1415', '1476', '1499'], 'Foi o fim do Império Bizantino.'],
    ['his-e2', 'Que imperador romano sucedeu a Augusto?', 'Tibério', ['Calígula', 'Cláudio', 'Nero'], 'Tibério governou entre os anos 14 e 37.'],
    ['his-e1', 'Qual é a capital do Burquina Fasso?', 'Uagadugu', ['Niamey', 'Bamaco', 'Lomé']],
  ],
});
