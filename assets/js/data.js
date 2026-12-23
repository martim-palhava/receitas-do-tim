/* =========================================================
   Receitas do Tim — dados
   Para adicionar uma receita, copia um bloco { ... } e muda os campos.
   estado: 'feita' ou 'quero'
   foto / galeria: id de uma foto do Unsplash ("photo-…") ou caminho
   para uma foto tua, por exemplo 'fotos/brownies-1.jpg'.
   ========================================================= */

window.RECEITAS = [
  {
    id: 'brownies',
    nome: 'Brownies',
    estado: 'feita',
    categoria: 'Doces',
    tempo: '45 min',
    porcoes: '12 quadrados',
    forno: '180 °C',
    vezes: 3,
    datas: ['2026-12-14', '2026-11-30', '2026-10-02'],
    fonte: 'exemplo.com',
    foto: 'fotos/brownies.jpg',
    galeria: [
      'photo-1515037893149-de7f840978e2',
      'photo-1762922425478-7049c54bfbec',
      'photo-1769434128994-fa6634bf6310',
      'photo-1636743715220-d8f8dd900b87'
    ],
    lembretes: [
      'Usar a minha travessa pequena (20×20). Na grande ficam muito finos.',
      'Tirar quando o palito sai com migalhas húmidas, não limpo.'
    ],
    ingredientes: ['200 g chocolate negro', '150 g manteiga', '200 g açúcar', '3 ovos', '80 g farinha', '20 g cacau em pó', '1 pitada de sal'],
    passos: [
      ['Pré-aquecer o forno', 'Forno a 180 °C. Forrar a travessa pequena com papel vegetal.'],
      ['Derreter chocolate e manteiga', 'Derreter {200 g} de chocolate negro com {150 g} de manteiga em banho-maria, mexendo até ficar liso. Deixar arrefecer um pouco.'],
      ['Bater ovos com açúcar', 'Bater {3 ovo|ovos} com {200 g} de açúcar uns 3 minutos, até ficar mais claro e espumoso.'],
      ['Juntar tudo', 'Envolver o chocolate nos ovos e depois peneirar por cima {80 g} de farinha, {20 g} de cacau e {1 pitada|pitadas} de sal.'],
      ['Ir ao forno', '22 a 25 minutos. O centro deve ficar ainda húmido.'],
      ['Arrefecer e cortar', 'Pelo menos 1 hora antes de cortar em 12 quadrados.']
    ]
  },
  {
    id: 'bolachas-chocolate-branco-macadamia',
    nome: 'Bolachas de chocolate branco e macadâmia',
    estado: 'feita',
    categoria: 'Bolachas',
    tempo: '13–15 min',
    porcoes: '≈ 12 bolachas',
    forno: '175–180 °C',
    repouso: '12 h a 4 dias',
    vezes: 1,
    datas: [],
    fonte: 'Receita traduzida e adaptada',
    foto: 'https://static01.nyt.com/images/2022/11/30/dining/SE-White-Chocolate-Macadamia-COOKIEWEEK/merlin_216761685_98436024-b7aa-40ca-a3f1-b092de054297-threeByTwoMediumAt2X.jpg',
    galeria: [],
    lembretes: [
      'Começar na véspera: a massa repousa no frigorífico pelo menos 12 h antes de ir ao forno.',
      'O leite em pó dá o sabor a caramelo. Encontra-se na zona de pastelaria ou do leite.'
    ],
    ingredientes: [
      '280 g açúcar branco',
      '1 vagem de baunilha (opcional)',
      '168 g manteiga sem sal',
      '20 g leite em pó magro ({3 c. sopa})',
      '2 c. chá extrato de baunilha',
      '2 c. chá sal kosher (≈ {6 g}, ou {1 c. chá} de sal fino)',
      '1 c. chá fermento em pó',
      '½ c. chá bicarbonato de sódio',
      '¼ c. chá extrato de amêndoa',
      '2 ovos grandes',
      '240 g farinha de trigo sem fermento',
      '130 g macadâmia torrada e salgada, picada (+ extra)',
      '160 g chocolate branco picado (+ extra)',
      'Flor de sal q.b.'
    ],
    passos: [
      '# Massa | Dia 1',
      ['Açúcar com baunilha', 'Pôr {280 g} de açúcar na taça da batedeira. Se usares a vagem, abre-a ao meio, raspa as sementes e junta-as.'],
      ['Derreter a manteiga', 'Derreter {168 g} de manteiga, com a vagem se a usares, em lume médio até fazer espuma.'],
      ['Tostar com o leite em pó', 'Juntar {20 g} de leite em pó e mexer sempre até dourar (~2 min). Baixar o lume e mexer mais ~30 s, até ficar bem tostada.'],
      ['Juntar ao açúcar', 'Tirar a vagem e despejar tudo sobre o açúcar.'],
      ['Bater 6 minutos', 'Juntar {2 c. chá} de extrato de baunilha, {2 c. chá} de sal kosher, {1 c. chá} de fermento, {½ c. chá} de bicarbonato, {¼ c. chá} de extrato de amêndoa e {2 ovo|ovos}. Bater com a vara em velocidade média-alta durante 6 min, raspando a taça uma vez.'],
      ['Farinha e recheio', 'Envolver {240 g} de farinha com uma espátula. Juntar {130 g} de macadâmia e {160 g} de chocolate branco.'],
      ['Porcionar', 'Fazer bolas de ~75 g, achatar ligeiramente e pressionar chocolate e macadâmia extra por cima.'],
      ['Frigorífico', 'Tapar e levar ao frigorífico 12 h a 4 dias (ou congelar).'],
      '# Forno | Dia 2',
      ['Forno a 175–180 °C', 'Tabuleiro com papel vegetal, a meio do forno.'],
      ['6 de cada vez', 'Polvilhar com flor de sal e cozer 13–15 min, até estarem fofas, rachadas e douradas nas bordas. Massa congelada: +2 min.'],
      ['Arrefecer', 'Passar para uma grelha e repetir com o resto. Não é preciso arrefecer o tabuleiro entre fornadas.']
    ]
  },
  {
    id: 'bolachas-48-horas',
    nome: 'Bolachas de 48 horas',
    estado: 'feita',
    categoria: 'Bolachas',
    tempo: '18–20 min',
    porcoes: '≈ 9 bolachas',
    forno: '160–165 °C',
    repouso: '36 a 48 h',
    vezes: 1,
    datas: [],
    fonte: 'Alvin Zhou · Tasty',
    link: 'https://tasty.co/recipe/brown-butter-toffee-chocolate-chip-cookies',
    video: 'https://www.youtube.com/watch?v=e1xCU9ydG-A',
    foto: 'fotos/bolachas-48-horas.jpg',
    galeria: [],
    lembretes: [
      'Começar com 2 dias de antecedência: a massa repousa 36 a 48 h no frigorífico.',
      'Um termómetro de cozinha ajuda muito no toffee.'
    ],
    ingredientes: [
      '# Toffee',
      '113 g manteiga sem sal ({1 barra|barras})',
      '220 g açúcar mascavado claro',
      '1 c. chá sal kosher',
      'Água q.b., se for preciso',
      '# Manteiga queimada',
      '226 g manteiga sem sal ({2 barra|barras})',
      '2 cubos de gelo',
      '# Massa',
      '100 g açúcar branco',
      '330 g açúcar mascavado escuro',
      '2 c. chá café expresso em pó',
      '2 c. chá sal kosher',
      '½ c. chá bicarbonato de sódio',
      '2 ovos',
      '2 c. chá extrato de baunilha',
      '315 g farinha de trigo',
      '170 g chocolate 70% cacau, picado',
      'Flor de sal (Maldon) q.b.'
    ],
    passos: [
      '# Toffee | Dia 1',
      ['Derreter', 'Num tacho antiaderente, em lume médio, derreter {113 g} de manteiga com {220 g} de açúcar mascavado claro e {1 c. chá} de sal kosher, sempre a mexer.'],
      ['Se separar', 'Se ficar granulado ou separar, juntar um pouco de água e mexer com força.'],
      ['Caramelizar até 143 °C', 'Continuar a cozinhar até chegar aos 143 °C (10–15 min).'],
      ['Congelar', 'Espalhar num tabuleiro com papel vegetal e levar ao congelador ~30 min, até endurecer.'],
      '# Manteiga queimada | Dia 1',
      ['Tostar', 'Em lume médio-alto, cozinhar {226 g} de manteiga até ficar castanho-escura e com cheiro a avelã. Tirar do lume.'],
      ['Gelo', 'Juntar {2 cubo|cubos} de gelo, um de cada vez (vai borbulhar), deixando derreter antes de juntar o seguinte.'],
      '# Massa | Dia 1',
      ['Secos', 'Numa taça grande, misturar {100 g} de açúcar branco, {330 g} de açúcar mascavado escuro, {2 c. chá} de café expresso em pó, {2 c. chá} de sal kosher e {½ c. chá} de bicarbonato.'],
      ['Manteiga', 'Deitar a manteiga queimada sobre os açúcares e mexer. Pode parecer separado.'],
      ['Ovos', 'Bater {2 ovo|ovos} com {2 c. chá} de baunilha à parte, juntar e mexer até ficar liso e brilhante.'],
      ['Farinha', 'Envolver {315 g} de farinha com uma espátula até não haver farinha seca.'],
      ['Partir o toffee', 'Partir o toffee num saco duplo com um rolo da massa.'],
      ['Toffee e chocolate', 'Envolver o toffee e {170 g} de chocolate na massa.'],
      ['Porcionar', 'Fazer bolas grandes com uma colher de gelado.'],
      ['Frigorífico', 'Tapar com película, com um canto aberto, e levar ao frigorífico 36 a 48 h.'],
      '# Forno | Dia 3',
      ['Forno a 160–165 °C', 'Tabuleiros com papel vegetal e bolas com pelo menos 5 cm de distância.'],
      ['Cozer 18–20 min', 'Até as bordas estarem douradas e o centro ainda mole.'],
      ['Finalizar', 'Polvilhar logo com flor de sal e deixar arrefecer por completo.']
    ]
  },
  {
    id: 'bolachas-gengibre-maple',
    nome: 'Bolachas de gengibre com cobertura de maple syrup',
    estado: 'feita',
    categoria: 'Bolachas',
    tempo: '9–11 min',
    porcoes: '≈ 24 bolachas',
    forno: '175–180 °C',
    repouso: 'Não precisa',
    vezes: 1,
    datas: [],
    fonte: 'Pinch of Yum',
    link: 'https://pinchofyum.com/soft-gingerbread-cookies-with-maple-glaze',
    video: 'https://www.youtube.com/watch?v=SO2gYICtDkg',
    foto: 'https://pinchofyum.com/tachyon/Gingerbread-Cookies-3.jpg?w=1400',
    galeria: ['https://pinchofyum.com/tachyon/Gingerbread-Cookies-1.jpg?w=900', 'https://pinchofyum.com/tachyon/Gingerbread-Cookies-2.jpg?w=900', 'https://pinchofyum.com/tachyon/Gingerbread-Cookies-4.jpg?w=900', 'https://pinchofyum.com/tachyon/Gingerbread-Cookies-5.jpg?w=900'],
    lembretes: [
      'Com mel ficam mais claras e douram mais depressa: vigiar a partir dos 9 min.',
      'Pesar a farinha. Se ficarem muito rasas, juntar 1 c. sopa de farinha.',
      'Se a massa estiver mole demais para fazer bolas, 1–2 h no frigorífico.',
      'Duram 3 a 5 dias num recipiente fechado.',
      'Congelar: cozidas sem cobertura, ou bolas cruas antes do açúcar.'
    ],
    ingredientes: [
      '# Bolachas',
      '170 g manteiga sem sal, amolecida',
      '200 g açúcar branco + extra para envolver',
      '1 ovo grande',
      '113 g mel',
      '307 g farinha de trigo sem fermento',
      '2 c. chá bicarbonato de sódio',
      '¾ c. chá sal',
      '1½ c. chá gengibre em pó',
      '# Cobertura de maple syrup',
      '1 c. sopa manteiga derretida',
      '1 c. sopa maple syrup puro',
      '180 g açúcar em pó',
      '2 c. sopa leite (+ um pouco, se for preciso)',
      '1 pitada de sal'
    ],
    passos: [
      '# Bolachas',
      ['Forno a 175–180 °C', 'Pré-aquecer o forno.'],
      ['Manteiga e açúcar', 'Na batedeira, bater {170 g} de manteiga com {200 g} de açúcar até ficar fofo e claro.'],
      ['Ovo e mel', 'Juntar {1 ovo|ovos} e {113 g} de mel.'],
      ['Secos', 'Juntar {307 g} de farinha, {2 c. chá} de bicarbonato, {¾ c. chá} de sal e {1½ c. chá} de gengibre, e misturar até formar uma massa mole.'],
      ['Bolas', 'Fazer bolas um pouco maiores que uma bola de golfe e passá-las por açúcar.'],
      ['Cozer 9–11 min', 'Deixar uns minutos no tabuleiro e passar para uma grelha. Achatam um pouco ao arrefecer.'],
      '# Cobertura de maple syrup',
      ['Misturar', 'Bater {1 c. sopa} de manteiga derretida, {1 c. sopa} de maple syrup, {180 g} de açúcar em pó, {2 c. sopa} de leite e {1 pitada|pitadas} de sal até ficar liso e bem espesso. Se estiver espesso demais, juntar leite 1 c. chá de cada vez.'],
      ['Mergulhar', 'Com as bolachas frias, mergulhar um lado, tirar o excesso e pousar em papel vegetal. Decorar antes de secar.'],
      ['Secar', 'Deixar secar 1–2 h antes de servir.']
    ]
  }
];

window.DICAS = {
  temperaturas: [
    {
      grupo: 'Vaca — picanha, lombo, entrecôte',
      linhas: [
        ['Mal passada', '50–52 °C', 'Centro vermelho'],
        ['Média-mal', '55–57 °C', 'O ponto da picanha'],
        ['Média', '60–63 °C', 'Rosado no centro'],
        ['Bem passada', '70 °C +', 'Sem rosa, mais seca']
      ]
    },
    {
      grupo: 'Aves e porco',
      linhas: [
        ['Frango / peru, peito', '74 °C', 'Mínimo seguro'],
        ['Frango, coxa', '80–85 °C', 'Fica mais tenra'],
        ['Porco, lombo', '63 °C', 'Com 3 min de repouso'],
        ['Carne picada', '71 °C', 'Hambúrguer bem cozinhado']
      ]
    },
    {
      grupo: 'Peixe',
      linhas: [
        ['Salmão', '50–52 °C', 'Translúcido no centro'],
        ['Peixe branco', '55–60 °C', 'Lasca com facilidade']
      ]
    }
  ],
  outras: [
    ['Carne', 'Deixar a carne repousar', '5 a 10 minutos antes de cortar, para os sucos não fugirem. A temperatura ainda sobe 2–3 °C.'],
    ['Carne', 'Secar antes de selar', 'Carne seca com papel de cozinha ganha crosta. Molhada, coze em vez de dourar.'],
    ['Massas', 'Sal na água da massa', 'Cerca de 10 g de sal por litro. Guarda uma concha da água para ligar o molho.'],
    ['Ovos', 'Tempos dos ovos cozidos', 'A partir da água a ferver: 6 min gema mole, 8 min cremosa, 10 min dura.'],
    ['Medidas', 'Conversões rápidas', '1 chávena = 240 ml · 1 colher de sopa = 15 ml · 1 colher de chá = 5 ml.'],
    ['Forno', 'Ventilado ou convencional', 'Com ventilação, baixa cerca de 20 °C ao que diz a receita.']
  ]
};
