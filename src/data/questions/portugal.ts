import { theme } from './build';

export const portugal = theme('portugal', {
  facil: [
    ['por-f1', 'Qual é a capital de Portugal?', 'Lisboa', ['Porto', 'Coimbra', 'Braga']],
    ['por-f2', 'Que rio desagua junto à cidade do Porto?', 'Douro', ['Tejo', 'Mondego', 'Guadiana']],
    ['por-f3', 'Que cidade é famosa pelos ovos-moles?', 'Aveiro', ['Évora', 'Faro', 'Viseu']],
  ],
  media: [
    ['por-m3', 'Quem foi o primeiro rei de Portugal?', 'D. Afonso Henriques', ['D. Dinis', 'D. João I', 'D. Sancho I']],
    ['por-m2', 'Quem escreveu «Os Lusíadas»?', 'Luís de Camões', ['Fernando Pessoa', 'Eça de Queirós', 'Gil Vicente'], 'A obra foi publicada em 1572.'],
    ['por-m1', 'Em que ano aconteceu a Revolução dos Cravos?', '1974', ['1968', '1972', '1976'], 'Foi a 25 de abril de 1974.'],
  ],
  dificil: [
    ['por-d1', 'Qual é a montanha mais alta de Portugal?', 'Montanha do Pico', ['Serra da Estrela', 'Pico Ruivo', 'Serra do Gerês'], 'Fica nos Açores e tem 2351 metros.'],
    ['por-d3', 'Em que ano entrou Portugal na Comunidade Económica Europeia?', '1986', ['1974', '1981', '1992'], 'Espanha entrou no mesmo dia, 1 de janeiro.'],
    ['por-d2', 'Que português recebeu o Prémio Nobel da Medicina em 1949?', 'Egas Moniz', ['Ricardo Jorge', 'Abel Salazar', 'Sousa Martins']],
  ],
  expert: [
    ['por-e2', 'Quem projetou a Torre dos Clérigos, no Porto?', 'Nicolau Nasoni', ['Carlos Mardel', 'Diogo de Boitaca', 'Eugénio dos Santos'], 'Nasoni nasceu em Itália e viveu no Porto.'],
    ['por-e3', 'Quem foi eleito presidente da República Portuguesa em 1911?', 'Manuel de Arriaga', ['Teófilo Braga', 'Bernardino Machado', 'Sidónio Pais'], 'Foi o primeiro presidente eleito. Teófilo Braga chefiara o governo provisório.'],
    ['por-e1', 'Em que ano foi assinado o Tratado de Windsor, entre Portugal e Inglaterra?', '1386', ['1297', '1415', '1494']],
  ],
});
