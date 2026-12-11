import * as THREE from 'three';
import type { FaunaSpecies, MonsterArchetype, ShopId, TownId } from './types';

export type TownBestiaryEntryId =
  | 'town_mushroom_skylight'
  | 'town_mirror_bridge'
  | 'town_willow_root';

export type ResidentBestiaryEntryId =
  | 'res_elara'
  | 'res_milo'
  | 'res_ivo'
  | 'res_bolota'
  | 'res_trapo'
  | 'res_orin'
  | 'res_selene'
  | 'res_bram'
  | 'res_rolha'
  | 'res_tinta'
  | 'res_nori'
  | 'res_tarek'
  | 'res_lira'
  | 'res_salvia'
  | 'res_asa_verde';

export type BestiaryCategoryId = 'hostile' | 'furtive' | 'nature' | 'towns' | 'residents';
export type BestiaryEntryId =
  | MonsterArchetype
  | FaunaSpecies
  | TownBestiaryEntryId
  | ResidentBestiaryEntryId;

export interface BestiaryCategoryMeta {
  id: BestiaryCategoryId;
  title: string;
  shortTitle: string;
  subtitle: string;
  accentHex: string;
}

export const BESTIARY_CATEGORIES: BestiaryCategoryMeta[] = [
  {
    id: 'hostile',
    title: 'Seres Hostis',
    shortTitle: 'Hostis',
    subtitle: 'Ameaças diretas que caçam, agarram ou atacam na escuridão.',
    accentHex: '#8d2424',
  },
  {
    id: 'furtive',
    title: 'Furtivos e Observadores',
    shortTitle: 'Furtivos',
    subtitle: 'Espreitadores, ladrões da floresta e vultos silenciosos.',
    accentHex: '#7d5b1f',
  },
  {
    id: 'nature',
    title: 'Fauna e Natureza',
    shortTitle: 'Natureza',
    subtitle: 'Animais silvestres que fornecem ingredientes e essências.',
    accentHex: '#2f6a3c',
  },
  {
    id: 'towns',
    title: 'Cidades',
    shortTitle: 'Cidades',
    subtitle: 'As 3 vilas do vale, suas atmosferas e encomendas.',
    accentHex: '#255c78',
  },
  {
    id: 'residents',
    title: 'Moradores',
    shortTitle: 'Moradores',
    subtitle: 'Clientes, artesãos e mercadores das três cidades.',
    accentHex: '#693b6e',
  },
];

export interface BestiaryEntryDef {
  id: BestiaryEntryId;
  number: number;
  category: BestiaryCategoryId;
  kind: 'monster' | 'fauna' | 'town' | 'resident';
  name: string;
  habitat: string;
  lockedHint?: string;
  lore: string;
  survivalTitle: string;
  survivalTip: string;
  silhouetteKind:
    | 'tall_arms'
    | 'statue'
    | 'crawler_low'
    | 'horned_runner'
    | 'mushroom_beast'
    | 'drowned'
    | 'hanging'
    | 'pale_stalker'
    | 'winged_fairy'
    | 'hooded_thief'
    | 'shadow_figure'
    | 'gnome'
    | 'tall_eyes'
    | 'smooth_head'
    | 'frog'
    | 'rabbit'
    | 'fox'
    | 'boar'
    | 'deer'
    | 'beetle'
    | 'squirrel'
    | 'owl'
    | 'town_mushroom'
    | 'town_bridge'
    | 'town_willow'
    | 'resident';
  portraitColors: [string, string, string];
}

export const BESTIARY_ENTRIES: BestiaryEntryDef[] = [
  // ================= SERES HOSTIS (8) =================
  {
    id: 'shadow_puller',
    number: 1,
    category: 'hostile',
    kind: 'monster',
    name: 'Puxador das Sombras',
    habitat: 'Estradas e bordas da mata',
    lore: 'Braços longos espreitam entre os troncos densos. Ele odeia ser ignorado pelas costas.',
    survivalTitle: 'COMO SOBREVIVER',
    survivalTip:
      'Mantenha o olhar nele ao recuar ou passar. Se desviar os olhos perto demais, ele puxa você para o mato.',
    silhouetteKind: 'tall_arms',
    portraitColors: ['#131018', '#2a2234', '#9e8bb8'],
  },
  {
    id: 'moss_statue',
    number: 2,
    category: 'hostile',
    kind: 'monster',
    name: 'Estátua de Musgo',
    habitat: 'Clarabóias e trilhas antigas',
    lore: 'Escultura de líquen que se move apenas quando ninguém a observa diretamente.',
    survivalTitle: 'COMO SOBREVIVER',
    survivalTip:
      'Olhe fixamente para congelá-la no lugar. Se virar as costas por perto, ela avança para agarrar você.',
    silhouetteKind: 'statue',
    portraitColors: ['#18231a', '#485a47', '#89a36f'],
  },
  {
    id: 'dew_tracker',
    number: 3,
    category: 'hostile',
    kind: 'monster',
    name: 'Rastreador do Orvalho',
    habitat: 'Trilhas úmidas da madrugada',
    lore: 'Predador cego ao silêncio, mas atraído por clarões fortes e passos apressados.',
    survivalTitle: 'COMO SOBREVIVER',
    survivalTip:
      'Fique imóvel e apague ou reduza o lampião por alguns segundos até ele passar sem notar você.',
    silhouetteKind: 'crawler_low',
    portraitColors: ['#101b24', '#2b475a', '#7de2d1'],
  },
  {
    id: 'thorn_runner',
    number: 4,
    category: 'hostile',
    kind: 'monster',
    name: 'Corredor dos Espinhos',
    habitat: 'Encruzilhadas e desvios',
    lore: 'Fera veloz de galhos retorcidos que solta um guincho agudo antes de investir.',
    survivalTitle: 'COMO SOBREVIVER',
    survivalTip:
      'Ouça o aviso e desvie para o lado antes da investida. Corra [Shift] ou voe alto de libélula.',
    silhouetteKind: 'horned_runner',
    portraitColors: ['#221311', '#5a2d24', '#d87e4a'],
  },
  {
    id: 'spore_crawler',
    number: 5,
    category: 'hostile',
    kind: 'monster',
    name: 'Esporo-Rastejante',
    habitat: 'Clarabóia dos Cogumelos',
    lore: 'Disfarça-se como cogumelo comum até sentir passos correndo ou voos baixos por perto.',
    survivalTitle: 'COMO SOBREVIVER',
    survivalTip:
      'Não corra nem voe baixo perto de cogumelos grandes em Clarabóia. Caminhe devagar para não provocá-lo.',
    silhouetteKind: 'mushroom_beast',
    portraitColors: ['#24172b', '#6d355a', '#e898c8'],
  },
  {
    id: 'drowned_reflection',
    number: 6,
    category: 'hostile',
    kind: 'monster',
    name: 'Reflexo Afogado',
    habitat: "Ponte do Espelho d'Água",
    lore: "Aparição encharcada que emerge das poças nos canais da Ponte do Espelho d'Água.",
    survivalTitle: 'COMO SOBREVIVER',
    survivalTip:
      'NUNCA pise nas poças de água perto dele e mantenha o olhar firme ao cruzar a estrada.',
    silhouetteKind: 'drowned',
    portraitColors: ['#0d1822', '#264b61', '#77b6c4'],
  },
  {
    id: 'vine_hanged',
    number: 7,
    category: 'hostile',
    kind: 'monster',
    name: 'Enforcado dos Cipós',
    habitat: 'Raiz Oca do Salgueiro',
    lore: 'Desce devagar dos galhos altos e pende sobre o caminho procurando o brilho de lampiões.',
    survivalTitle: 'COMO SOBREVIVER',
    survivalTip:
      'Apague o lampião imediatamente quando ele descer dos galhos. No escuro ou na brasa ele não consegue puxar você.',
    silhouetteKind: 'hanging',
    portraitColors: ['#131810', '#334029', '#a9b574'],
  },
  {
    id: 'jumpscare_stalker',
    number: 8,
    category: 'hostile',
    kind: 'monster',
    name: 'Perseguidor Pálido',
    habitat: 'Noites avançadas na floresta',
    lore: 'Entidade implacável das entregas mais tardias. Seu rosto pálido aparece onde a luz falha.',
    survivalTitle: 'COMO SOBREVIVER',
    survivalTip:
      'Ilumine-o com o lampião forte para desacelerá-lo e fuja correndo ou voando alto. Nunca ande no escuro quando surgir.',
    silhouetteKind: 'pale_stalker',
    portraitColors: ['#0a0a0e', '#32323d', '#e4e0d8'],
  },

  // ================= FURTIVOS E OBSERVADORES (6) =================
  {
    id: 'magpie_fairy',
    number: 9,
    category: 'furtive',
    kind: 'monster',
    name: 'Fada-Gralha',
    habitat: 'Qualquer trecho escuro da mata',
    lore: 'Pequenas ladras aladas que se aproximam apenas quando o viajante apaga a chama do lampião.',
    survivalTitle: 'COMO SOBREVIVER',
    survivalTip:
      'Acenda o lampião forte e olhe na direção dela para espantá-la com a luz. Doces das Fadas também afastam ataques.',
    silhouetteKind: 'winged_fairy',
    portraitColors: ['#1b1530', '#4f4685', '#b9d9ff'],
  },
  {
    id: 'parcel_thief',
    number: 10,
    category: 'furtive',
    kind: 'monster',
    name: 'Ladrão de Encomendas',
    habitat: 'Estradas entre vilas',
    lore: 'Espreitador rápido de saco às costas que cobiça caixas embaladas e foge ziguezagueando.',
    survivalTitle: 'COMO SOBREVIVER',
    survivalTip:
      'Se ele roubar a caixa, persiga correndo [Shift] ou na libélula e aperte [E] para recuperá-la.',
    silhouetteKind: 'hooded_thief',
    portraitColors: ['#1d1814', '#5c4430', '#d6a45b'],
  },
  {
    id: 'distant_silhouette',
    number: 11,
    category: 'furtive',
    kind: 'monster',
    name: 'Vulto Distante',
    habitat: 'Neblina inicial da floresta',
    lore: 'Presença silenciosa vista à distância na primeira noite. Apenas observa o carteiro passar.',
    survivalTitle: 'COMO SOBREVIVER',
    survivalTip:
      'Inofensivo. Ao se aproximar dele, afunda suavemente e desaparece na neblina sem atacar.',
    silhouetteKind: 'shadow_figure',
    portraitColors: ['#12151f', '#2d374c', '#7c8ca8'],
  },
  {
    id: 'peeking_gnome',
    number: 12,
    category: 'furtive',
    kind: 'monster',
    name: 'Gnomo Espreitador',
    habitat: 'Atrás de troncos e moitas',
    lore: 'Criatura baixa de gorro pontudo que espia viajantes por trás dos pinheiros.',
    survivalTitle: 'COMO SOBREVIVER',
    survivalTip:
      'Inofensivo. Basta encará-lo diretamente ou chegar perto para que fuja apressado para o mato.',
    silhouetteKind: 'gnome',
    portraitColors: ['#1b1a14', '#6d3124', '#c9a67d'],
  },
  {
    id: 'tall_big_eyes',
    number: 13,
    category: 'furtive',
    kind: 'monster',
    name: 'Alto dos Olhos Grandes',
    habitat: 'Margens das trilhas',
    lore: 'Figura esguia cujos olhos pálidos acompanham cada movimento seu sem emitir som.',
    survivalTitle: 'COMO SOBREVIVER',
    survivalTip:
      'Não causa dano. Encarar seus olhos por alguns segundos ou caminhar para perto faz ele recuar na sombra.',
    silhouetteKind: 'tall_eyes',
    portraitColors: ['#0f1218', '#29303f', '#f2f0db'],
  },
  {
    id: 'smooth_watcher',
    number: 14,
    category: 'furtive',
    kind: 'monster',
    name: 'Observador Liso',
    habitat: 'Beira de pontes e encruzilhadas',
    lore: 'Silhueta sem traços faciais que inclina a cabeça em ângulos estranhos enquanto vigia.',
    survivalTitle: 'COMO SOBREVIVER',
    survivalTip:
      'Apenas observa em silêncio e não ataca. Mantenha a calma e continue sua rota.',
    silhouetteKind: 'smooth_head',
    portraitColors: ['#14161a', '#444b54', '#a8aeb8'],
  },

  // ================= FAUNA E NATUREZA (8) =================
  {
    id: 'frog',
    number: 15,
    category: 'nature',
    kind: 'fauna',
    name: 'Sapo-da-Floresta',
    habitat: 'Lago da Cabana e riachos',
    lore: 'Anfíbio tranquilo que repousa nas margens úmidas coaxando ao cair da tarde.',
    survivalTitle: 'HÁBITAT & COLETA',
    survivalTip:
      'Aproxime-se sem correr e aperte [E] para coletar Resina Mágica. Espirros de resfriado assustam-no para a água.',
    silhouetteKind: 'frog',
    portraitColors: ['#142619', '#3f7846', '#9ad468'],
  },
  {
    id: 'rabbit',
    number: 16,
    category: 'nature',
    kind: 'fauna',
    name: 'Coelho-da-Mata',
    habitat: 'Clareira Noroeste',
    lore: 'Saltador ágil de orelhas compridas que fareja brotos frescos sob a luz do dia.',
    survivalTitle: 'HÁBITAT & COLETA',
    survivalTip:
      'Caminhe com calma e aperte [E] para colher Ervas & Sementes de Orvalho. Foge rápido diante de corrida ou espirros.',
    silhouetteKind: 'rabbit',
    portraitColors: ['#211c17', '#8b7359', '#e5d4be'],
  },
  {
    id: 'fox',
    number: 17,
    category: 'nature',
    kind: 'fauna',
    name: 'Raposa-Vermelha',
    habitat: 'Mata dos Cogumelos',
    lore: 'Raposa ligeira cuja cauda alaranjada acumula faíscas quentes de resina seca.',
    survivalTitle: 'HÁBITAT & COLETA',
    survivalTip:
      'Aproxime-se devagar na Mata dos Cogumelos e use [E] para receber Essência de Brasa (Óleo Luminoso).',
    silhouetteKind: 'fox',
    portraitColors: ['#26140d', '#b84f24', '#f2bd79'],
  },
  {
    id: 'boar',
    number: 18,
    category: 'nature',
    kind: 'fauna',
    name: 'Javali-das-Raízes',
    habitat: 'Raízes da Clarabóia',
    lore: 'Animal forte de presas curtas que escava fungos escondidos entre raízes fundas.',
    survivalTitle: 'HÁBITAT & COLETA',
    survivalTip:
      'Encontrado nas Raízes da Clarabóia. Interaja com [E] para coletar Trufas & Raízes (Cogumelo Vidro).',
    silhouetteKind: 'boar',
    portraitColors: ['#211612', '#614232', '#b99374'],
  },
  {
    id: 'deer',
    number: 19,
    category: 'nature',
    kind: 'fauna',
    name: 'Cervo-da-Clareira',
    habitat: 'Campos Leste',
    lore: 'Cervo elegante cuja galhada preserva musgo úmido e orvalho da manhã.',
    survivalTitle: 'HÁBITAT & COLETA',
    survivalTip:
      'Nos Campos Leste, caminhe sem barulho e interaja com [E] para colher Musgo de Galhada (Flor de Orvalho).',
    silhouetteKind: 'deer',
    portraitColors: ['#211c12', '#82633c', '#d9be8b'],
  },
  {
    id: 'beetle',
    number: 20,
    category: 'nature',
    kind: 'fauna',
    name: 'Besouro-Rinoceronte',
    habitat: "Margem do Espelho d'Água",
    lore: 'Besouro de carapaça azulada que secreta gotas puras de óleo combustível.',
    survivalTitle: 'HÁBITAT & COLETA',
    survivalTip:
      "Na Margem do Espelho d'Água, use [E] para coletar Óleo Luminoso e recuperar óleo direto no lampião.",
    silhouetteKind: 'beetle',
    portraitColors: ['#101826', '#2b5280', '#7fd4e6'],
  },
  {
    id: 'squirrel',
    number: 21,
    category: 'nature',
    kind: 'fauna',
    name: 'Esquilo-da-Floresta',
    habitat: 'Pinhal do Salgueiro',
    lore: 'Pequeno escalador de cauda felpuda que guarda folhas e sementes nos troncos.',
    survivalTitle: 'HÁBITAT & COLETA',
    survivalTip:
      'No Pinhal do Salgueiro, aproxime-se antes que escale a árvore e aperte [E] para obter Folha de Cinza e sementes.',
    silhouetteKind: 'squirrel',
    portraitColors: ['#241710', '#8f5129', '#df9b62'],
  },
  {
    id: 'owl',
    number: 22,
    category: 'nature',
    kind: 'fauna',
    name: 'Coruja-do-Bosque',
    habitat: 'Copas de Raiz Oca do Salgueiro',
    lore: 'Ave silenciosa de grandes olhos dourados que vigia os bosques altos.',
    survivalTitle: 'HÁBITAT & COLETA',
    survivalTip:
      'Olhe perto dos troncos altos e galhos do Salgueiro; use [E] com calma para ganhar Penas Noturnas (Folha de Cinza).',
    silhouetteKind: 'owl',
    portraitColors: ['#1a171c', '#635345', '#e6c973'],
  },

  // ================= CIDADES (3) =================
  {
    id: 'town_mushroom_skylight',
    number: 23,
    category: 'towns',
    kind: 'town',
    name: 'Clarabóia dos Cogumelos',
    habitat: 'Vale Noroeste · Estrada dos Esporos',
    lockedHint: 'Vila noroeste iluminada por cogumelos gigantes e esporos ciano',
    lore: 'Casas-cogumelo de chapéus vibrantes banhadas por lampiões de esporos ciano e becos de madeira.',
    survivalTitle: 'ENCOMENDAS & POÇÕES',
    survivalTip:
      'Pede principalmente Elixir de Orvalho (Flor-de-Orvalho + Cogumelo Vidro). Vende Esporo Dourado, lanternas e alforjes.',
    silhouetteKind: 'town_mushroom',
    portraitColors: ['#131b26', '#28595b', '#62f5c0'],
  },
  {
    id: 'town_mirror_bridge',
    number: 24,
    category: 'towns',
    kind: 'town',
    name: "Ponte do Espelho d'Água",
    habitat: 'Vale Nordeste · Canal Reflexivo',
    lockedHint: 'Vila nordeste de sobrados de pedra ligados por pontes sobre canal escuro',
    lore: 'Sobrados de pedra e madeira erguidos às margens de um canal espelhado cruzado por pontes de tábuas.',
    survivalTitle: 'ENCOMENDAS & POÇÕES',
    survivalTip:
      'Costuma encomendar Tônico de Névoa (Cogumelo Vidro + Folha de Cinza). Fornece Lágrima do Espelho, caldeirões e lentes.',
    silhouetteKind: 'town_bridge',
    portraitColors: ['#0f1724', '#2c4166', '#99b8ff'],
  },
  {
    id: 'town_willow_root',
    number: 25,
    category: 'towns',
    kind: 'town',
    name: 'Raiz Oca do Salgueiro',
    habitat: 'Extremo Sul · Bosques Profundos',
    lockedHint: 'Vila ao sul escavada sob raízes gigantes e cortinas de cipós',
    lore: 'Cabanas entalhadas sob raízes monumentais de salgueiro, cortinas de cipós e luz âmbar nas vielas.',
    survivalTitle: 'ENCOMENDAS & POÇÕES',
    survivalTip:
      'Encomenda Essência de Cinzas (Flor-de-Orvalho + Folha de Cinza). Lar da Seiva de Salgueiro e da oficina da libélula.',
    silhouetteKind: 'town_willow',
    portraitColors: ['#1c1411', '#543825', '#ffb869'],
  },

  // ================= MORADORES (15) =================
  {
    id: 'res_elara',
    number: 26,
    category: 'residents',
    kind: 'resident',
    name: 'Boticária Elara',
    habitat: 'Clarabóia dos Cogumelos',
    lockedHint: 'Cliente da praça central de Clarabóia dos Cogumelos',
    lore: 'Herborista metódica que cultiva cogumelos de estimação na varanda e anota cada gota de chuva.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Recebe encomendas de Elixir de Orvalho na praça. Detesta frascos agitados e guarda moedas secas em latas de chá.',
    silhouetteKind: 'resident',
    portraitColors: ['#14201f', '#3a6e5b', '#7ef7d4'],
  },
  {
    id: 'res_milo',
    number: 27,
    category: 'residents',
    kind: 'resident',
    name: 'Esporólogo Milo',
    habitat: 'Clarabóia dos Cogumelos',
    lockedHint: 'Pesquisador visto na praça de Clarabóia dos Cogumelos',
    lore: 'Estuda o brilho dos esporos até tarde da noite e sempre carrega um caderno manchado de pó ciano.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Encomenda Elixir de Orvalho para preservar amostras raras. Costuma passear perto das casas-cogumelo ao cair da tarde.',
    silhouetteKind: 'resident',
    portraitColors: ['#151e29', '#31546b', '#68d8ff'],
  },
  {
    id: 'res_ivo',
    number: 28,
    category: 'residents',
    kind: 'resident',
    name: 'Guardião Ivo',
    habitat: 'Clarabóia dos Cogumelos',
    lockedHint: 'Vigia visto nos bancos da praça de Clarabóia dos Cogumelos',
    lore: 'Observador calmo que mantém os lampiões da vila acesos e conhece o canto de cada coruja do norte.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Cliente fiel de remédios leves após turnos noturnos. Sempre confere o selo de cera antes de agradecer o carteiro.',
    silhouetteKind: 'resident',
    portraitColors: ['#17211a', '#3c6148', '#9fe88d'],
  },
  {
    id: 'res_bolota',
    number: 29,
    category: 'residents',
    kind: 'resident',
    name: 'Mestre Bolota',
    habitat: 'Clarabóia dos Cogumelos (Ateliê)',
    lockedHint: 'Artesão atrás do balcão do Ateliê de Lanternas',
    lore: 'Ferreiro-vidreiro bem-humorado que calibra pavios com esporos dourados para afastar sombras na estrada.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Vende Lampião Aprimorado, Óleo, Barril e Esporo Dourado. Admira viajantes que nunca deixam a chama apagar.',
    silhouetteKind: 'resident',
    portraitColors: ['#21160f', '#6b4724', '#ffb34d'],
  },
  {
    id: 'res_trapo',
    number: 30,
    category: 'residents',
    kind: 'resident',
    name: 'Alfaiate Trapo',
    habitat: 'Clarabóia dos Cogumelos (Armazém)',
    lockedHint: 'Mercador atrás do balcão do Armazém de Bolsos',
    lore: 'Costura alforjes de libélula e capas forradas com musgo espesso enquanto cantarola músicas antigas.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Especialista em Alforjes da Libélula e Capas Reforçadas. Gosta de clientes organizados que viajam preparados.',
    silhouetteKind: 'resident',
    portraitColors: ['#12211c', '#2c6652', '#62f5c0'],
  },
  {
    id: 'res_orin',
    number: 31,
    category: 'residents',
    kind: 'resident',
    name: 'Faroleiro Orin',
    habitat: "Ponte do Espelho d'Água",
    lockedHint: "Cliente na praça central de Ponte do Espelho d'Água",
    lore: 'Vigía as lanternas das três pontes do canal e confia no reflexo da água para prever neblinas densas.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Solicita Tônico de Névoa para clarear a vista na madrugada. Reconhece a luz do seu lampião antes mesmo da ponte.',
    silhouetteKind: 'resident',
    portraitColors: ['#111829', '#344c78', '#99b8ff'],
  },
  {
    id: 'res_selene',
    number: 32,
    category: 'residents',
    kind: 'resident',
    name: 'Barqueira Selene',
    habitat: "Ponte do Espelho d'Água",
    lockedHint: "Moradora próxima ao canal de Ponte do Espelho d'Água",
    lore: 'Conduz pequenos botes silenciosos pelo canal sombrio e coleciona vidros polidos pela correnteza.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Encomenda Tônico de Névoa nas noites sem lua. Adora o brilho azulado dos frascos sobre a água escura.',
    silhouetteKind: 'resident',
    portraitColors: ['#131b2b', '#3f517a', '#a3c9ff'],
  },
  {
    id: 'res_bram',
    number: 33,
    category: 'residents',
    kind: 'resident',
    name: 'Vidraceiro Bram',
    habitat: "Ponte do Espelho d'Água",
    lockedHint: "Artesão visto junto às pontes de Espelho d'Água",
    lore: 'Passa horas soprando ampolas e espelhos finos nas oficinas dos sobrados à beira do canal.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Pede Tônico de Névoa para resfriar o fôlego perto das fornalhas. Valoriza lacres bem feitos em frascos frágeis.',
    silhouetteKind: 'resident',
    portraitColors: ['#171928', '#464d6e', '#c2d4ff'],
  },
  {
    id: 'res_rolha',
    number: 34,
    category: 'residents',
    kind: 'resident',
    name: 'Velha Rolha',
    habitat: "Ponte do Espelho d'Água (Loja)",
    lockedHint: 'Vendedora atrás do balcão da Loja de Frascos e Rolhas',
    lore: 'Alquimista veterana de ouvido afiado que martela caldeirões de cobre e guarda lágrimas do espelho.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Vende Caldeirão de Cobre, Lágrima do Espelho, Frasco de Som e Lacres de Breu. Aprecia entregas pontuais.',
    silhouetteKind: 'resident',
    portraitColors: ['#161c2e', '#3a4f82', '#99b8ff'],
  },
  {
    id: 'res_tinta',
    number: 35,
    category: 'residents',
    kind: 'resident',
    name: 'Cartógrafo Tinta',
    habitat: "Ponte do Espelho d'Água (Banca)",
    lockedHint: 'Cartógrafo atrás do balcão da Banca de Mapas',
    lore: 'Desenha rotas secretas entre a névoa da encruzilhada e ajusta lentes de precisão para fotógrafos do vale.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Vende Carta dos Atalhos e lentes Teleobjetiva e Grande-Angular. Adora ver o Bestiário cheio de boas fotos.',
    silhouetteKind: 'resident',
    portraitColors: ['#1d162c', '#584182', '#c29eff'],
  },
  {
    id: 'res_nori',
    number: 36,
    category: 'residents',
    kind: 'resident',
    name: 'Tecelã Nori',
    habitat: 'Raiz Oca do Salgueiro',
    lockedHint: 'Cliente na praça central de Raiz Oca do Salgueiro',
    lore: 'Trança cortinas de cipó seco que sussurram com o vento sul e conhece as trilhas sob as raízes.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Costuma encomendar Essência de Cinzas para tingir fibras noturnas. Gosta de encomendas entregues ainda mornas.',
    silhouetteKind: 'resident',
    portraitColors: ['#211512', '#663c2d', '#ffb869'],
  },
  {
    id: 'res_tarek',
    number: 37,
    category: 'residents',
    kind: 'resident',
    name: 'Escultor Tarek',
    habitat: 'Raiz Oca do Salgueiro',
    lockedHint: 'Morador visto próximo aos bancos de Raiz Oca do Salgueiro',
    lore: 'Entalha máscaras protetoras e placas de madeira diretamente nos troncos antigos sem ferir as árvores.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Pede Essência de Cinzas para selar vernizes de madeira. Gosta do cheiro de cinza fresca e resina de pinho.',
    silhouetteKind: 'resident',
    portraitColors: ['#241714', '#6e4738', '#e69d6c'],
  },
  {
    id: 'res_lira',
    number: 38,
    category: 'residents',
    kind: 'resident',
    name: 'Vigia Lira',
    habitat: 'Raiz Oca do Salgueiro',
    lockedHint: 'Vigia vista nas vielas de Raiz Oca do Salgueiro',
    lore: 'Escuta o farfalhar dos cipós altos para avisar quando o Enforcado desce das copas do sul.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Encomenda Essência de Cinzas para manter o alerta nas rondas noturnas. Recomenda apagar o lampião ao ouvir cipós.',
    silhouetteKind: 'resident',
    portraitColors: ['#1c1812', '#5c4b32', '#d9c479'],
  },
  {
    id: 'res_salvia',
    number: 39,
    category: 'residents',
    kind: 'resident',
    name: 'Vovó Sálvia',
    habitat: 'Raiz Oca do Salgueiro (Botica)',
    lockedHint: 'Boticária atrás do balcão da Botica de Viagem',
    lore: 'Curandeira acolhedora que prepara chás quentes, doces brilhantes e tônicos para corredores noturnos.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Vende Seiva de Salgueiro, Doces [T], Tônico [K], Chá Quente e Óleo. Sempre lembra os viajantes de usar capa.',
    silhouetteKind: 'resident',
    portraitColors: ['#26141d', '#75334f', '#ff82a9'],
  },
  {
    id: 'res_asa_verde',
    number: 40,
    category: 'residents',
    kind: 'resident',
    name: 'Mecânica Asa-Verde',
    habitat: 'Raiz Oca do Salgueiro (Oficina)',
    lockedHint: 'Mecânica atrás do balcão da Oficina da Libélula',
    lore: 'Engenhosa construtora de arneses de couro e cipó que conhece cada batida de asa das libélulas gigantes.',
    survivalTitle: 'PREFERÊNCIAS & ROTINA',
    survivalTip:
      'Vende melhorias do Arnês de Voo da libélula. Adora ver entregas cruzando o vale sob chuva pesada sem atraso.',
    silhouetteKind: 'resident',
    portraitColors: ['#10241b', '#276b4c', '#5df2a2'],
  },
];

export const TOWN_BESTIARY_ID_BY_TOWN: Record<TownId, TownBestiaryEntryId> = {
  mushroom_skylight: 'town_mushroom_skylight',
  mirror_bridge: 'town_mirror_bridge',
  willow_root: 'town_willow_root',
};

export const SHOPKEEPER_BESTIARY_ID_BY_SHOP: Record<ShopId, ResidentBestiaryEntryId> = {
  lantern_atelier: 'res_bolota',
  pocket_warehouse: 'res_trapo',
  flask_cork_shop: 'res_rolha',
  map_stall: 'res_tinta',
  travel_apothecary: 'res_salvia',
  dragonfly_workshop: 'res_asa_verde',
};

export const RECIPIENT_BESTIARY_ID_BY_NAME: Record<string, ResidentBestiaryEntryId> = {
  'Boticária Elara': 'res_elara',
  'Esporólogo Milo': 'res_milo',
  'Guardião Ivo': 'res_ivo',
  'Faroleiro Orin': 'res_orin',
  'Barqueira Selene': 'res_selene',
  'Vidraceiro Bram': 'res_bram',
  'Tecelã Nori': 'res_nori',
  'Escultor Tarek': 'res_tarek',
  'Vigia Lira': 'res_lira',
};

export const BESTIARY_ENTRY_BY_ID: Record<BestiaryEntryId, BestiaryEntryDef> =
  BESTIARY_ENTRIES.reduce(
    (acc, entry) => {
      acc[entry.id] = entry;
      return acc;
    },
    {} as Record<BestiaryEntryId, BestiaryEntryDef>
  );

export function isValidBestiaryEntryId(id: string): id is BestiaryEntryId {
  return Object.prototype.hasOwnProperty.call(BESTIARY_ENTRY_BY_ID, id);
}

// =========================================================================
// CAMERA LENS / ZOOM UPGRADE ARCHITECTURE (ready for future shop tiers)
// =========================================================================

export interface CameraLensUpgradeDef {
  level: number;
  name: string;
  minZoom: number;
  maxZoom: number;
  step: number;
}

export interface CameraWideAngleUpgradeDef {
  level: number;
  name: string;
  minZoom: number;
  step: number;
}

export interface CombinedCameraZoomBounds extends CameraLensUpgradeDef {
  wideAngleLevel: number;
  wideStep: number;
}

export const CAMERA_LENS_UPGRADES: CameraLensUpgradeDef[] = [
  { level: 0, name: 'Lente Padrão', minZoom: 1.0, maxZoom: 2.2, step: 0.3 },
  { level: 1, name: 'Teleobjetiva Nv. 1', minZoom: 1.0, maxZoom: 3.2, step: 0.4 },
  { level: 2, name: 'Teleobjetiva Nv. 2', minZoom: 1.0, maxZoom: 4.2, step: 0.5 },
  { level: 3, name: 'Teleobjetiva Nv. 3', minZoom: 1.0, maxZoom: 5.5, step: 0.5 },
];

export const CAMERA_WIDE_ANGLE_UPGRADES: CameraWideAngleUpgradeDef[] = [
  { level: 0, name: 'Padrão', minZoom: 1.0, step: 0.1 },
  { level: 1, name: 'Grande-Angular Nv. 1', minZoom: 0.9, step: 0.1 },
  { level: 2, name: 'Grande-Angular Nv. 2', minZoom: 0.8, step: 0.1 },
  { level: 3, name: 'Grande-Angular Nv. 3', minZoom: 0.7, step: 0.1 },
];

export function getCameraZoomBounds(
  lensLevel = 0,
  wideAngleLevel = 0
): CombinedCameraZoomBounds {
  const clampedTele = Math.max(
    0,
    Math.min(CAMERA_LENS_UPGRADES.length - 1, Math.round(lensLevel))
  );
  const clampedWide = Math.max(
    0,
    Math.min(CAMERA_WIDE_ANGLE_UPGRADES.length - 1, Math.round(wideAngleLevel))
  );
  const tele = CAMERA_LENS_UPGRADES[clampedTele];
  const wide = CAMERA_WIDE_ANGLE_UPGRADES[clampedWide];

  let name = tele.name;
  if (clampedWide > 0 && clampedTele === 0) {
    name = wide.name;
  } else if (clampedWide > 0 && clampedTele > 0) {
    name = `Grande-Ang. ${clampedWide} + Tele ${clampedTele}`;
  }

  return {
    level: tele.level,
    wideAngleLevel: wide.level,
    name,
    minZoom: wide.minZoom,
    maxZoom: tele.maxZoom,
    step: tele.step,
    wideStep: wide.step,
  };
}

export function getCameraFovForZoom(zoom: number, baseFovDeg = 70): number {
  const safeZoom = Math.max(0.55, Number.isFinite(zoom) ? zoom : 1.0);
  return Math.max(10, Math.min(115, baseFovDeg / safeZoom));
}

export function clampCameraZoom(
  zoom: number,
  lensLevel = 0,
  wideAngleLevel = 0
): number {
  const bounds = getCameraZoomBounds(lensLevel, wideAngleLevel);
  if (!Number.isFinite(zoom)) return 1.0;
  return Number(Math.max(bounds.minZoom, Math.min(bounds.maxZoom, zoom)).toFixed(2));
}

export function stepCameraZoom(
  currentZoom: number,
  deltaSteps: number,
  lensLevel = 0,
  wideAngleLevel = 0
): number {
  const bounds = getCameraZoomBounds(lensLevel, wideAngleLevel);
  let next = clampCameraZoom(currentZoom, lensLevel, wideAngleLevel);
  const count = Math.round(Math.abs(deltaSteps));
  const dir = Math.sign(deltaSteps);
  if (count === 0 || dir === 0) return next;

  for (let i = 0; i < count; i++) {
    if (dir > 0) {
      if (next < 0.999) {
        const candidate = Number((next + bounds.wideStep).toFixed(2));
        next = candidate >= 1.0 ? 1.0 : candidate;
      } else {
        next = clampCameraZoom(next + bounds.step, lensLevel, wideAngleLevel);
      }
    } else {
      if (next > 1.001) {
        const candidate = Number((next - bounds.step).toFixed(2));
        next = candidate <= 1.0 ? 1.0 : candidate;
      } else {
        next = clampCameraZoom(next - bounds.wideStep, lensLevel, wideAngleLevel);
      }
    }
  }
  return clampCameraZoom(next, lensLevel, wideAngleLevel);
}

// =========================================================================
// BESTIARY BOOK SPREAD MODEL & INDEX / PAGE STATE
// =========================================================================

export const BESTIARY_TOTAL_ENTRIES = BESTIARY_ENTRIES.length;
export const BESTIARY_TOTAL_SPREADS = BESTIARY_ENTRIES.length + 1; // Spread 0 = Index

export interface BestiaryCategoryIndexRow {
  category: BestiaryCategoryMeta;
  startSpread: number;
  endSpread: number;
  discoveredCount: number;
  totalCount: number;
  // Normalized [0..1] Y bounds on Spread 0 right page for direct UV clicking
  uvYMin: number;
  uvYMax: number;
}

export function getBestiaryCategoryIndexRows(
  discoveredIds: ReadonlyArray<string>
): BestiaryCategoryIndexRow[] {
  const set = new Set(discoveredIds);
  const rows: BestiaryCategoryIndexRow[] = [];
  const totalCats = Math.max(1, BESTIARY_CATEGORIES.length);
  const topStart = 0.22;
  const totalBand = 0.68;
  const step = totalBand / totalCats;
  const height = step * 0.9;
  let cursor = 1;
  BESTIARY_CATEGORIES.forEach((category, idx) => {
    const entries = BESTIARY_ENTRIES.filter((e) => e.category === category.id);
    const startSpread = cursor;
    const endSpread = cursor + entries.length - 1;
    cursor += entries.length;
    const discoveredCount = entries.filter((e) => set.has(e.id)).length;
    const uvYMin = Number((topStart + idx * step).toFixed(3));
    const uvYMax = Number((uvYMin + height).toFixed(3));
    rows.push({
      category,
      startSpread,
      endSpread,
      discoveredCount,
      totalCount: entries.length,
      uvYMin,
      uvYMax,
    });
  });
  return rows;
}

export function clampBestiarySpread(spread: number): number {
  if (!Number.isFinite(spread)) return 0;
  return Math.max(0, Math.min(BESTIARY_TOTAL_SPREADS - 1, Math.round(spread)));
}

export function getBestiaryEntryForSpread(spread: number): BestiaryEntryDef | null {
  const idx = clampBestiarySpread(spread) - 1;
  if (idx < 0 || idx >= BESTIARY_ENTRIES.length) return null;
  return BESTIARY_ENTRIES[idx];
}

export function getBestiarySpreadForEntry(id: BestiaryEntryId): number {
  const idx = BESTIARY_ENTRIES.findIndex((e) => e.id === id);
  return idx >= 0 ? idx + 1 : 0;
}

export function resolveIndexCategoryClick(
  uvYFromTop: number,
  discoveredIds: ReadonlyArray<string>
): number | null {
  const rows = getBestiaryCategoryIndexRows(discoveredIds);
  for (const row of rows) {
    if (uvYFromTop >= row.uvYMin && uvYFromTop <= row.uvYMax) {
      return row.startSpread;
    }
  }
  return null;
}

// =========================================================================
// DISCOVERY REGISTRATION & PHOTO CACHE
// =========================================================================

export const BESTIARY_PHOTOS_STORAGE_KEY = 'vespera_bestiary_photos_v1';

export interface BestiaryRegisterResult {
  nextIds: BestiaryEntryId[];
  newlyDiscoveredIds: BestiaryEntryId[];
  updatedPhotoIds: BestiaryEntryId[];
  alertMessage: string | null;
}

export function registerBestiaryPhotoSubjects(
  currentDiscoveredIds: ReadonlyArray<string>,
  capturedIds: ReadonlyArray<BestiaryEntryId>
): BestiaryRegisterResult {
  const nextSet = new Set<BestiaryEntryId>();
  for (const raw of currentDiscoveredIds) {
    if (isValidBestiaryEntryId(raw)) {
      nextSet.add(raw);
    }
  }

  const newlyDiscoveredIds: BestiaryEntryId[] = [];
  const updatedPhotoIds: BestiaryEntryId[] = [];
  for (const id of capturedIds) {
    if (!isValidBestiaryEntryId(id)) continue;
    updatedPhotoIds.push(id);
    if (!nextSet.has(id)) {
      nextSet.add(id);
      newlyDiscoveredIds.push(id);
    }
  }

  const nextIds = BESTIARY_ENTRIES.map((e) => e.id).filter((id) => nextSet.has(id));
  const alertMessage =
    updatedPhotoIds.length > 0 ? 'Foto adicionada ao Bestiário' : null;

  return {
    nextIds,
    newlyDiscoveredIds,
    updatedPhotoIds,
    alertMessage,
  };
}

export function loadBestiaryPhotosCache(): Partial<Record<BestiaryEntryId, string>> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(BESTIARY_PHOTOS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Partial<Record<BestiaryEntryId, string>> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (isValidBestiaryEntryId(k) && typeof v === 'string' && v.startsWith('data:image/')) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveBestiaryPhotosCache(
  photos: Partial<Record<BestiaryEntryId, string>>
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(BESTIARY_PHOTOS_STORAGE_KEY, JSON.stringify(photos));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export const SCENIC_POLAROID_STORAGE_KEY = 'vespera_scenic_photos_v1';
export const MAX_SCENIC_POLAROID_PHOTOS = 6;

export interface ScenicPolaroidPhoto {
  id: string;
  label: string;
  day: number;
  dataUrl: string;
  image?: CanvasImageSource | null;
}

export function loadScenicPolaroidsCache(): ScenicPolaroidPhoto[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(SCENIC_POLAROID_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out: ScenicPolaroidPhoto[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item === 'object' &&
        typeof (item as ScenicPolaroidPhoto).id === 'string' &&
        typeof (item as ScenicPolaroidPhoto).label === 'string' &&
        typeof (item as ScenicPolaroidPhoto).dataUrl === 'string' &&
        (item as ScenicPolaroidPhoto).dataUrl.startsWith('data:image/')
      ) {
        const p = item as ScenicPolaroidPhoto;
        out.push({
          id: p.id,
          label: p.label.slice(0, 26),
          day: Number.isFinite(p.day) ? Math.max(1, Math.round(p.day)) : 1,
          dataUrl: p.dataUrl,
        });
      }
    }
    return out.slice(-MAX_SCENIC_POLAROID_PHOTOS);
  } catch {
    return [];
  }
}

export function saveScenicPolaroidsCache(photos: ReadonlyArray<ScenicPolaroidPhoto>): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const serializable = photos
      .filter((p) => p.dataUrl && p.dataUrl.startsWith('data:image/'))
      .slice(-MAX_SCENIC_POLAROID_PHOTOS)
      .map((p) => ({
        id: p.id,
        label: p.label,
        day: p.day,
        dataUrl: p.dataUrl,
      }));
    window.localStorage.setItem(SCENIC_POLAROID_STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // ignore storage quota errors gracefully
  }
}

// =========================================================================
// CAMERA VIEWFINDER TARGET DETECTION (Pure Math)
// =========================================================================

export interface CameraSubjectCandidate {
  id: BestiaryEntryId;
  x: number;
  y: number;
  z: number;
  radius: number;
  priorityWeight?: number;
  maxDistanceOverride?: number;
}

export interface CameraShotTargetMatch {
  id: BestiaryEntryId;
  distance: number;
  centerAlignment: number; // 1.0 = dead center '+' reticle
  score: number;
}

export function evaluateCameraShotTargets(
  cameraPos: { x: number; y: number; z: number },
  cameraForward: { x: number; y: number; z: number },
  baseFovDeg: number,
  zoom: number,
  candidates: ReadonlyArray<CameraSubjectCandidate>
): {
  primaryTarget: CameraShotTargetMatch | null;
  allTargets: CameraShotTargetMatch[];
} {
  const fLen = Math.hypot(cameraForward.x, cameraForward.y, cameraForward.z) || 1;
  const fx = cameraForward.x / fLen;
  const fy = cameraForward.y / fLen;
  const fz = cameraForward.z / fLen;

  const safeZoom = Math.max(0.55, zoom);
  const effFovRad = ((baseFovDeg / safeZoom) * Math.PI) / 180;
  // Slightly generous angular envelope around viewfinder center + Polaroid crop square
  const halfAngleMax = Math.max(0.11, effFovRad * 0.56);
  const defaultMaxDistance = 38 * Math.sqrt(Math.max(1.0, safeZoom));

  const matches: CameraShotTargetMatch[] = [];

  for (const cand of candidates) {
    const dx = cand.x - cameraPos.x;
    const dy = cand.y - cameraPos.y;
    const dz = cand.z - cameraPos.z;
    const dist = Math.hypot(dx, dy, dz);
    const maxDistance =
      cand.maxDistanceOverride !== undefined
        ? cand.maxDistanceOverride * Math.sqrt(Math.max(1.0, safeZoom))
        : defaultMaxDistance;
    if (dist < 0.35 || dist > maxDistance) continue;

    const invD = 1 / dist;
    const dot = Math.max(-1, Math.min(1, (dx * fx + dy * fy + dz * fz) * invD));
    const angularSizeBonus = Math.atan2(cand.radius, dist) * 0.85;
    const angle = Math.acos(dot);

    if (angle <= halfAngleMax + angularSizeBonus) {
      const centerAlignment = Math.max(0, 1 - angle / (halfAngleMax + angularSizeBonus));
      const distFactor = Math.max(0.15, 1 - dist / (maxDistance * 1.1));
      const weight = cand.priorityWeight ?? 1;
      const score = (centerAlignment * 2.4 + distFactor) * weight;
      matches.push({
        id: cand.id,
        distance: dist,
        centerAlignment,
        score,
      });
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return {
    primaryTarget: matches[0] ?? null,
    allTargets: matches,
  };
}

/**
 * Resolves which Bestiary entries a Polaroid photo should unlock/update without letting
 * close-up NPC/creature shots overwrite town entries or wide town shots mistarget distant townsfolk.
 */
export function selectBestiaryCaptureTargets(shotEval: {
  primaryTarget: CameraShotTargetMatch | null;
  allTargets: CameraShotTargetMatch[];
}): BestiaryEntryId[] {
  if (!shotEval.primaryTarget || shotEval.allTargets.length === 0) {
    return [];
  }
  const primaryEntry = BESTIARY_ENTRY_BY_ID[shotEval.primaryTarget.id];
  const specificIds = Array.from(
    new Set(
      shotEval.allTargets
        .filter((t) => BESTIARY_ENTRY_BY_ID[t.id]?.kind !== 'town')
        .map((t) => t.id)
    )
  );

  if (primaryEntry?.kind === 'town') {
    const closeFocusedSpecific = shotEval.allTargets.find(
      (t) =>
        BESTIARY_ENTRY_BY_ID[t.id]?.kind !== 'town' &&
        t.distance <= 12 &&
        t.centerAlignment >= 0.62
    );
    if (closeFocusedSpecific) {
      return [closeFocusedSpecific.id];
    }
    return [shotEval.primaryTarget.id];
  }

  return specificIds.length > 0 ? specificIds : [shotEval.primaryTarget.id];
}

// =========================================================================
// SILHOUETTES, FALLBACK PORTRAITS & PROCEDURAL PIXEL CANVAS ART
// =========================================================================

function drawSilhouetteShape(
  ctx: CanvasRenderingContext2D,
  kind: BestiaryEntryDef['silhouetteKind'],
  cx: number,
  cy: number,
  scale: number,
  fillStyle: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = fillStyle;

  switch (kind) {
    case 'tall_arms':
      ctx.fillRect(-9, -46, 18, 20);
      ctx.fillRect(-14, -24, 28, 34);
      ctx.fillRect(-26, -22, 10, 56);
      ctx.fillRect(16, -22, 10, 56);
      ctx.fillRect(-12, 10, 9, 38);
      ctx.fillRect(3, 10, 9, 38);
      break;
    case 'statue':
      ctx.fillRect(-18, 28, 36, 18);
      ctx.fillRect(-13, -18, 26, 46);
      ctx.fillRect(-10, -40, 20, 20);
      ctx.fillRect(-22, -16, 9, 28);
      ctx.fillRect(13, -16, 9, 28);
      break;
    case 'crawler_low':
      ctx.fillRect(-24, -4, 48, 20);
      ctx.fillRect(14, -14, 18, 16);
      ctx.fillRect(-30, 8, 10, 22);
      ctx.fillRect(-8, 12, 10, 22);
      ctx.fillRect(14, 10, 10, 22);
      break;
    case 'horned_runner':
      ctx.fillRect(-16, -12, 34, 24);
      ctx.fillRect(-22, -32, 16, 18);
      ctx.fillRect(-26, -48, 6, 18);
      ctx.fillRect(-10, -48, 6, 18);
      ctx.fillRect(-16, 12, 8, 34);
      ctx.fillRect(10, 12, 8, 34);
      break;
    case 'mushroom_beast':
      ctx.fillRect(-30, -24, 60, 22);
      ctx.fillRect(-20, -38, 40, 14);
      ctx.fillRect(-12, -2, 24, 26);
      ctx.fillRect(-24, 18, 10, 20);
      ctx.fillRect(14, 18, 10, 20);
      break;
    case 'drowned':
      ctx.fillRect(-11, -38, 22, 22);
      ctx.fillRect(-15, -14, 30, 36);
      ctx.fillRect(-25, -12, 9, 34);
      ctx.fillRect(16, -12, 9, 34);
      ctx.fillRect(-28, 24, 56, 14);
      break;
    case 'hanging':
      ctx.fillRect(-3, -54, 6, 30);
      ctx.fillRect(-11, -24, 22, 20);
      ctx.fillRect(-14, -4, 28, 30);
      ctx.fillRect(-20, -2, 6, 34);
      ctx.fillRect(14, -2, 6, 34);
      ctx.fillRect(-10, 26, 7, 18);
      ctx.fillRect(3, 26, 7, 18);
      break;
    case 'pale_stalker':
      ctx.fillRect(-12, -44, 24, 26);
      ctx.fillRect(-15, -16, 30, 38);
      ctx.fillRect(-24, -14, 8, 40);
      ctx.fillRect(16, -14, 8, 40);
      ctx.fillRect(-11, 22, 8, 26);
      ctx.fillRect(3, 22, 8, 26);
      break;
    case 'winged_fairy':
      ctx.fillRect(-6, -16, 12, 28);
      ctx.fillRect(-7, -28, 14, 12);
      ctx.fillRect(-32, -28, 24, 20);
      ctx.fillRect(8, -28, 24, 20);
      ctx.fillRect(-24, -4, 16, 14);
      ctx.fillRect(8, -4, 16, 14);
      break;
    case 'hooded_thief':
      ctx.fillRect(-14, -40, 26, 22);
      ctx.fillRect(-18, -16, 34, 36);
      ctx.fillRect(10, -24, 18, 26); // stolen sack on back
      ctx.fillRect(-14, 20, 9, 24);
      ctx.fillRect(4, 20, 9, 24);
      break;
    case 'shadow_figure':
      ctx.fillRect(-9, -44, 18, 20);
      ctx.fillRect(-14, -22, 28, 46);
      ctx.fillRect(-16, 24, 32, 22);
      break;
    case 'gnome':
      ctx.fillRect(-6, -42, 12, 16);
      ctx.fillRect(-12, -26, 24, 12);
      ctx.fillRect(-14, -12, 28, 30);
      ctx.fillRect(-12, 18, 9, 18);
      ctx.fillRect(3, 18, 9, 18);
      break;
    case 'tall_eyes':
      ctx.fillRect(-12, -48, 24, 22);
      ctx.fillRect(-10, -24, 20, 48);
      ctx.fillRect(-10, 24, 7, 24);
      ctx.fillRect(3, 24, 7, 24);
      break;
    case 'smooth_head':
      ctx.fillRect(-10, -44, 20, 24);
      ctx.fillRect(-16, -18, 32, 42);
      ctx.fillRect(-11, 24, 8, 24);
      ctx.fillRect(3, 24, 8, 24);
      break;
    case 'frog':
      ctx.fillRect(-22, -6, 44, 24);
      ctx.fillRect(-16, -20, 12, 14);
      ctx.fillRect(4, -20, 12, 14);
      ctx.fillRect(-28, 12, 14, 16);
      ctx.fillRect(14, 12, 14, 16);
      break;
    case 'rabbit':
      ctx.fillRect(-14, -4, 30, 26);
      ctx.fillRect(-18, -22, 18, 18);
      ctx.fillRect(-16, -46, 6, 24);
      ctx.fillRect(-6, -46, 6, 24);
      ctx.fillRect(14, 8, 10, 12);
      break;
    case 'fox':
      ctx.fillRect(-18, -6, 36, 20);
      ctx.fillRect(-26, -22, 16, 16);
      ctx.fillRect(-26, -34, 6, 12);
      ctx.fillRect(-14, -34, 6, 12);
      ctx.fillRect(16, -12, 20, 16); // bushy tail
      ctx.fillRect(-14, 14, 7, 20);
      ctx.fillRect(7, 14, 7, 20);
      break;
    case 'boar':
      ctx.fillRect(-26, -12, 50, 28);
      ctx.fillRect(-34, -4, 14, 18);
      ctx.fillRect(-36, 8, 8, 6); // tusk
      ctx.fillRect(-20, 16, 8, 16);
      ctx.fillRect(12, 16, 8, 16);
      break;
    case 'deer':
      ctx.fillRect(-18, -6, 38, 20);
      ctx.fillRect(-24, -26, 14, 22);
      ctx.fillRect(-28, -46, 5, 20);
      ctx.fillRect(-16, -46, 5, 20);
      ctx.fillRect(-32, -46, 10, 4);
      ctx.fillRect(-14, -46, 10, 4);
      ctx.fillRect(-14, 14, 6, 28);
      ctx.fillRect(10, 14, 6, 28);
      break;
    case 'beetle':
      ctx.fillRect(-20, -16, 40, 34);
      ctx.fillRect(-10, -28, 20, 12);
      ctx.fillRect(-4, -44, 8, 18);
      ctx.fillRect(-28, -8, 8, 6);
      ctx.fillRect(20, -8, 8, 6);
      ctx.fillRect(-28, 8, 8, 6);
      ctx.fillRect(20, 8, 8, 6);
      break;
    case 'squirrel':
      ctx.fillRect(-12, -8, 24, 26);
      ctx.fillRect(-14, -24, 16, 16);
      ctx.fillRect(8, -30, 22, 34); // curled tail
      ctx.fillRect(-10, 18, 10, 12);
      break;
    case 'owl':
      ctx.fillRect(-16, -20, 32, 42);
      ctx.fillRect(-18, -32, 8, 12);
      ctx.fillRect(10, -32, 8, 12);
      ctx.fillRect(-8, 22, 6, 10);
      ctx.fillRect(2, 22, 6, 10);
      break;
    case 'town_mushroom':
      // Giant mushroom cottage + tall side spire + wooden sign
      ctx.fillRect(-34, 24, 68, 12);
      ctx.fillRect(-20, -6, 22, 30);
      ctx.fillRect(-34, -22, 50, 16);
      ctx.fillRect(-24, -36, 30, 14);
      ctx.fillRect(12, 2, 16, 22);
      ctx.fillRect(6, -12, 28, 14);
      ctx.fillRect(-36, 6, 6, 18);
      break;
    case 'town_bridge':
      // Two-story sobrado + bridge deck + canal reflection
      ctx.fillRect(-38, 18, 76, 8);
      ctx.fillRect(-30, -18, 28, 36);
      ctx.fillRect(-34, -32, 36, 14);
      ctx.fillRect(-22, -44, 12, 12);
      ctx.fillRect(8, -10, 24, 28);
      ctx.fillRect(4, -22, 32, 12);
      ctx.fillRect(-10, 26, 20, 12);
      break;
    case 'town_willow':
      // Cottage nestled beneath overarching willow roots & hanging vines
      ctx.fillRect(-36, 24, 72, 12);
      ctx.fillRect(-18, -4, 36, 28);
      ctx.fillRect(-24, -18, 48, 14);
      ctx.fillRect(-36, -34, 12, 58);
      ctx.fillRect(24, -34, 12, 58);
      ctx.fillRect(-30, -44, 60, 12);
      ctx.fillRect(-10, -32, 6, 20);
      ctx.fillRect(8, -32, 6, 22);
      break;
    case 'resident':
      // Cloaked town villager wearing a brimmed conical hat
      ctx.fillRect(-6, -46, 12, 16);
      ctx.fillRect(-18, -30, 36, 6);
      ctx.fillRect(-10, -24, 20, 18);
      ctx.fillRect(-15, -4, 30, 38);
      ctx.fillRect(-20, 12, 40, 22);
      ctx.fillRect(-12, 34, 8, 10);
      ctx.fillRect(4, 34, 8, 10);
      break;
  }

  ctx.restore();
}

/**
 * Generates an atmospheric PS1-style portrait DataURL fallback when an entry was loaded
 * from cloud progress without a cached local photograph.
 */
export function buildFallbackBestiaryPortraitDataUrl(entry: BestiaryEntryDef): string {
  if (typeof document === 'undefined') return '';
  const w = 112;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;

  const [bg, mid, hi] = entry.portraitColors;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Atmospheric framing in foggy depth
  ctx.fillStyle = mid;
  ctx.fillRect(6, 0, 10, h);
  ctx.fillRect(92, 0, 12, h);
  ctx.fillRect(0, 74, w, 22);

  // Subtle flash vignette
  ctx.fillStyle = 'rgba(255,244,216,0.10)';
  ctx.fillRect(18, 12, w - 36, h - 24);

  // Subject silhouette + signature eye/window accent
  drawSilhouetteShape(ctx, entry.silhouetteKind, w * 0.5, h * 0.54, 0.72, '#070709');
  ctx.fillStyle = hi;
  if (entry.kind === 'town') {
    ctx.fillRect(Math.round(w * 0.36), Math.round(h * 0.48), 5, 6);
    ctx.fillRect(Math.round(w * 0.58), Math.round(h * 0.48), 5, 6);
  } else if (entry.kind === 'resident' || entry.category === 'nature') {
    ctx.fillRect(Math.round(w * 0.45), Math.round(h * 0.44), 3, 3);
  } else {
    ctx.fillRect(Math.round(w * 0.44), Math.round(h * 0.34), 4, 4);
    ctx.fillRect(Math.round(w * 0.52), Math.round(h * 0.34), 4, 4);
  }

  return canvas.toDataURL('image/png');
}

export function renderPolaroidDevelopCanvas(
  canvas: HTMLCanvasElement,
  sourceImage: CanvasImageSource | null,
  revealProgress: number
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.imageSmoothingEnabled = false;

  // Classic aged Polaroid white frame
  ctx.fillStyle = '#ece6d8';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#b9ad95';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  const px = 12;
  const py = 12;
  const pw = w - 24;
  const ph = h - 46;

  // Dark undeveloped chemical bed
  ctx.fillStyle = '#15201e';
  ctx.fillRect(px, py, pw, ph);

  const t = Math.max(0, Math.min(1, revealProgress));
  if (sourceImage && t > 0.04) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, Math.pow(t, 0.85));
    ctx.drawImage(sourceImage, px, py, pw, ph);
    ctx.restore();
  }

  // Chemical haze fading out as development finishes
  if (t < 0.99) {
    const hazeAlpha = Math.max(0, (1 - t) * 0.92);
    ctx.fillStyle = `rgba(24, 38, 36, ${hazeAlpha.toFixed(3)})`;
    ctx.fillRect(px, py, pw, ph);
  }

  ctx.strokeStyle = '#2d261d';
  ctx.lineWidth = 2;
  ctx.strokeRect(px, py, pw, ph);

  // Subtle handwritten ink line once developed
  if (t > 0.72) {
    ctx.fillStyle = `rgba(45, 34, 24, ${Math.min(1, (t - 0.72) / 0.28).toFixed(2)})`;
    ctx.font = `700 14px ${BESTIARY_PIXEL_FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.fillText('REGISTRADO', w / 2, h - 13);
  }
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export const BESTIARY_PAGE_CANVAS_WIDTH = 1024;
export const BESTIARY_PAGE_CANVAS_HEIGHT = 1280;
export const BESTIARY_PIXEL_FONT_FAMILY = '"Silkscreen", "Press Start 2P", monospace';

let bestiaryFontReadyPromise: Promise<boolean> | null = null;

/**
 * Awaits Google Fonts (`Silkscreen` 400/700 and `Press Start 2P`) before rendering
 * 3D Bestiary canvas pages so bitmap/pixel strokes match the HUD font cleanly.
 */
export function ensureBestiaryPixelFontLoaded(): Promise<boolean> {
  if (typeof document === 'undefined' || !('fonts' in document) || !document.fonts) {
    return Promise.resolve(false);
  }
  if (bestiaryFontReadyPromise) {
    return bestiaryFontReadyPromise;
  }
  const fontSet = document.fonts;
  const loadFonts = Promise.allSettled([
    fontSet.ready,
    fontSet.load('400 36px "Silkscreen"'),
    fontSet.load('700 36px "Silkscreen"'),
    fontSet.load('400 32px "Press Start 2P"'),
  ])
    .then(() => {
      try {
        return (
          fontSet.check('400 36px "Silkscreen"') ||
          fontSet.check('700 36px "Silkscreen"') ||
          fontSet.check('400 32px "Press Start 2P"')
        );
      } catch {
        return true;
      }
    })
    .catch(() => false);

  const timeoutGuard = new Promise<boolean>((resolve) => {
    setTimeout(() => resolve(false), 3000);
  });

  bestiaryFontReadyPromise = Promise.race([loadFonts, timeoutGuard]);
  return bestiaryFontReadyPromise;
}

function applyCrispLetterSpacing(ctx: CanvasRenderingContext2D, px: string) {
  const anyCtx = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ('letterSpacing' in anyCtx) {
    anyCtx.letterSpacing = px;
  }
}

export function drawBestiaryCoverCanvas(canvas: HTMLCanvasElement) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  applyCrispLetterSpacing(ctx, '1.5px');

  // Rustic dark-brown leather cover
  ctx.fillStyle = '#3b2213';
  ctx.fillRect(0, 0, w, h);

  // Aged leather borders & corner brass rivets
  ctx.strokeStyle = '#1f1008';
  ctx.lineWidth = 28;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  ctx.strokeStyle = '#b48d44';
  ctx.lineWidth = 10;
  ctx.strokeRect(58, 58, w - 116, h - 116);

  // Brass corner plates
  ctx.fillStyle = '#c8a052';
  [
    [34, 34],
    [w - 100, 34],
    [34, h - 100],
    [w - 100, h - 100],
  ].forEach(([rx, ry]) => {
    ctx.fillRect(rx, ry, 66, 66);
    ctx.fillStyle = '#5c4119';
    ctx.fillRect(rx + 20, ry + 20, 26, 26);
    ctx.fillStyle = '#c8a052';
  });

  // Central stitched emblem (camera lens + leaf/eye motif)
  ctx.fillStyle = '#27150a';
  ctx.fillRect(212, 290, 600, 390);
  ctx.strokeStyle = '#c8a052';
  ctx.lineWidth = 8;
  ctx.strokeRect(212, 290, 600, 390);

  // Emblem icon (open eye + Polaroid shutter ring)
  ctx.strokeStyle = '#f2d288';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(w / 2, 485, 108, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f2d288';
  ctx.beginPath();
  ctx.arc(w / 2, 485, 34, 0, Math.PI * 2);
  ctx.fill();

  // Title typography using Google Font Silkscreen
  ctx.fillStyle = '#fff1d1';
  ctx.textAlign = 'center';
  ctx.font = `700 84px ${BESTIARY_PIXEL_FONT_FAMILY}`;
  ctx.fillText('BESTIÁRIO', w / 2, 830);
  ctx.font = `400 44px ${BESTIARY_PIXEL_FONT_FAMILY}`;
  ctx.fillStyle = '#ebd08e';
  ctx.fillText('DIÁRIO DE CAMPO', w / 2, 922);

  ctx.font = `700 36px ${BESTIARY_PIXEL_FONT_FAMILY}`;
  ctx.fillStyle = '#fff2d6';
  ctx.fillText('[Z] ou [Clique] Abrir', w / 2, 1110);
}

export function createBestiaryCoverTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = BESTIARY_PAGE_CANVAS_WIDTH;
  canvas.height = BESTIARY_PAGE_CANVAS_HEIGHT;
  drawBestiaryCoverCanvas(canvas);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface DrawBestiarySpreadOptions {
  drawText?: boolean;
}

export function drawBestiarySpreadPages(
  leftCanvas: HTMLCanvasElement,
  rightCanvas: HTMLCanvasElement,
  spread: number,
  discoveredIds: ReadonlyArray<string>,
  photoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>>,
  options: DrawBestiarySpreadOptions = {}
) {
  const drawText = options.drawText ?? true;
  const w = leftCanvas.width;
  const h = leftCanvas.height;
  const sx = w / BESTIARY_PAGE_CANVAS_WIDTH;
  const sy = h / BESTIARY_PAGE_CANVAS_HEIGHT;
  const s = Math.min(sx, sy);
  const px = (val: number) => Math.round(val * sx);
  const py = (val: number) => Math.round(val * sy);
  const ps = (val: number) => Math.max(12, Math.round(val * s));
  const pixelFont = (weight: 400 | 700, size: number) =>
    `${weight} ${ps(size)}px ${BESTIARY_PIXEL_FONT_FAMILY}`;

  const lCtx = leftCanvas.getContext('2d')!;
  const rCtx = rightCanvas.getContext('2d')!;
  lCtx.imageSmoothingEnabled = false;
  rCtx.imageSmoothingEnabled = false;
  applyCrispLetterSpacing(lCtx, `${Math.max(1, Math.round(1.0 * s))}px`);
  applyCrispLetterSpacing(rCtx, `${Math.max(1, Math.round(1.0 * s))}px`);

  const INK_SOLID = '#110803';
  const INK_SUB = '#2a180b';
  const PAPER_CREAM = '#f6edd7';
  const PAPER_CARD = '#eadbb8';
  const PAPER_BAND = '#e7d7b2';

  const paintPaperBase = (ctx: CanvasRenderingContext2D, isLeft: boolean) => {
    ctx.fillStyle = PAPER_CREAM;
    ctx.fillRect(0, 0, w, h);

    // Subtle aged paper bands & spine shading
    ctx.fillStyle = PAPER_BAND;
    ctx.fillRect(0, 0, w, py(26));
    ctx.fillRect(0, h - py(26), w, py(26));
    const spineShadeW = px(68);
    if (isLeft) {
      const grad = ctx.createLinearGradient(w - spineShadeW, 0, w, 0);
      grad.addColorStop(0, 'rgba(72,48,24,0)');
      grad.addColorStop(1, 'rgba(66,42,18,0.2)');
      ctx.fillStyle = grad;
      ctx.fillRect(w - spineShadeW, 0, spineShadeW, h);
    } else {
      const grad = ctx.createLinearGradient(0, 0, spineShadeW, 0);
      grad.addColorStop(0, 'rgba(66,42,18,0.2)');
      grad.addColorStop(1, 'rgba(72,48,24,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, spineShadeW, h);
    }

    // Crisp ruled margin border
    ctx.strokeStyle = '#8b6d43';
    ctx.lineWidth = Math.max(2, ps(5));
    ctx.strokeRect(px(32), py(32), w - px(64), h - py(64));
  };

  paintPaperBase(lCtx, true);
  paintPaperBase(rCtx, false);

  const safeSpread = clampBestiarySpread(spread);
  const discoveredSet = new Set(discoveredIds);

  // =========================================================================
  // SPREAD 0: ÍNDICE DE CATEGORIAS
  // =========================================================================
  if (safeSpread === 0) {
    if (!drawText) {
      return;
    }

    const totalFound = BESTIARY_ENTRIES.filter((e) => discoveredSet.has(e.id)).length;

    // LEFT PAGE: Cover frontispiece & tally
    lCtx.fillStyle = INK_SOLID;
    lCtx.textAlign = 'center';
    lCtx.font = pixelFont(700, 74);
    lCtx.fillText('BESTIÁRIO', w / 2, py(172));
    lCtx.font = pixelFont(400, 32);
    lCtx.fillStyle = INK_SUB;
    lCtx.fillText('DIÁRIO DA FLORESTA', w / 2, py(238));

    lCtx.strokeStyle = '#3b2412';
    lCtx.lineWidth = Math.max(2, ps(6));
    lCtx.beginPath();
    lCtx.moveTo(px(88), py(282));
    lCtx.lineTo(w - px(88), py(282));
    lCtx.stroke();

    lCtx.fillStyle = INK_SOLID;
    lCtx.font = pixelFont(700, 86);
    lCtx.fillText(`${totalFound} / ${BESTIARY_TOTAL_ENTRIES}`, w / 2, py(476));
    lCtx.font = pixelFont(700, 34);
    lCtx.fillStyle = INK_SUB;
    lCtx.fillText('REGISTROS CATALOGADOS', w / 2, py(562));

    // Quick manual notes
    lCtx.textAlign = 'left';
    lCtx.font = pixelFont(400, 31);
    lCtx.fillStyle = INK_SOLID;
    const notes = [
      '• [X] Saca a Câmera Polaroid.',
      '• Fotografe seres, vilas e moradores.',
      '• [Z] Abre ou guarda o livro.',
    ];
    let noteY = py(724);
    notes.forEach((line) => {
      const wrapped = wrapLines(lCtx, line, w - px(132));
      wrapped.forEach((wln) => {
        lCtx.fillText(wln, px(66), noteY);
        noteY += py(56);
      });
      noteY += py(26);
    });

    // RIGHT PAGE: Category Index
    const rows = getBestiaryCategoryIndexRows(discoveredIds);
    rCtx.fillStyle = INK_SOLID;
    rCtx.textAlign = 'center';
    rCtx.font = pixelFont(700, 66);
    rCtx.fillText('ÍNDICE', w / 2, py(142));
    rCtx.font = pixelFont(400, 30);
    rCtx.fillStyle = INK_SUB;
    rCtx.fillText('SELECIONE UMA CATEGORIA', w / 2, py(208));

    rows.forEach((row) => {
      const boxY = Math.round(row.uvYMin * h);
      const boxH = Math.round((row.uvYMax - row.uvYMin) * h);
      const boxX = px(60);
      const boxW = w - px(120);
      rCtx.fillStyle = PAPER_CARD;
      rCtx.fillRect(boxX, boxY, boxW, boxH);
      rCtx.strokeStyle = row.category.accentHex;
      rCtx.lineWidth = Math.max(2, ps(7));
      rCtx.strokeRect(boxX, boxY, boxW, boxH);

      rCtx.fillStyle = row.category.accentHex;
      rCtx.fillRect(boxX, boxY, px(24), boxH);

      rCtx.textAlign = 'left';
      rCtx.fillStyle = INK_SOLID;
      rCtx.font = pixelFont(700, 34);
      rCtx.fillText(row.category.title.toUpperCase(), px(104), boxY + py(56));

      rCtx.font = pixelFont(700, 30);
      rCtx.fillStyle = INK_SUB;
      rCtx.fillText(
        `${row.discoveredCount}/${row.totalCount} fotos · Pág. ${row.startSpread + 1}-${row.endSpread + 1}`,
        px(104),
        boxY + py(110)
      );

      rCtx.font = pixelFont(400, 26);
      rCtx.fillStyle = '#1e1007';
      const subLines = wrapLines(rCtx, row.category.subtitle, w - px(188));
      subLines.slice(0, 2).forEach((ln, li) => {
        rCtx.fillText(ln, px(104), boxY + py(160) + li * py(38));
      });
    });

    rCtx.textAlign = 'center';
    rCtx.font = pixelFont(700, 26);
    rCtx.fillStyle = INK_SOLID;
    rCtx.fillText('LMB: Folhear · RMB: Voltar · [Z] Fechar', w / 2, h - py(62));
    return;
  }

  // =========================================================================
  // SPREADS 1..22: CREATURE ENTRY SPREAD
  // =========================================================================
  const entry = getBestiaryEntryForSpread(safeSpread);
  if (!entry) return;
  const discovered = discoveredSet.has(entry.id);
  const catMeta =
    BESTIARY_CATEGORIES.find((c) => c.id === entry.category) ?? BESTIARY_CATEGORIES[0];

  // ---------------- LEFT PAGE: POLAROID PHOTO + MASKING TAPE OR SILHOUETTE ----------------
  if (drawText) {
    lCtx.textAlign = 'left';
    lCtx.font = pixelFont(700, 38);
    lCtx.fillStyle = catMeta.accentHex;
    lCtx.fillText(catMeta.shortTitle.toUpperCase(), px(64), py(108));

    lCtx.textAlign = 'right';
    lCtx.fillStyle = INK_SOLID;
    lCtx.font = pixelFont(700, 40);
    lCtx.fillText(`#${String(entry.number).padStart(2, '0')}`, w - px(64), py(108));
  }

  // Polaroid card backdrop tilted slightly (-2 deg)
  lCtx.save();
  lCtx.translate(w * 0.5, h * 0.51);
  lCtx.rotate(-0.03);
  const cardW = px(700);
  const cardH = py(820);
  const cx0 = -cardW / 2;
  const cy0 = -cardH / 2;

  // Drop shadow on page
  lCtx.fillStyle = 'rgba(26, 15, 6, 0.34)';
  lCtx.fillRect(cx0 + px(16), cy0 + py(20), cardW, cardH);

  // Polaroid frame paper
  lCtx.fillStyle = discovered ? '#f9f5eb' : '#d8c7a3';
  lCtx.fillRect(cx0, cy0, cardW, cardH);
  lCtx.strokeStyle = discovered ? '#a89b82' : '#6c583c';
  lCtx.lineWidth = Math.max(2, ps(7));
  lCtx.strokeRect(cx0, cy0, cardW, cardH);

  // Inner photo well
  const photoX = cx0 + px(44);
  const photoY = cy0 + py(44);
  const photoW = cardW - px(88);
  const photoH = py(590);

  if (discovered) {
    lCtx.fillStyle = '#121514';
    lCtx.fillRect(photoX, photoY, photoW, photoH);
    const img = photoImages[entry.id];
    if (img) {
      lCtx.drawImage(img, photoX, photoY, photoW, photoH);
    } else {
      const [bg, mid, hi] = entry.portraitColors;
      lCtx.fillStyle = bg;
      lCtx.fillRect(photoX, photoY, photoW, photoH);
      lCtx.fillStyle = mid;
      lCtx.fillRect(photoX + px(34), photoY, px(52), photoH);
      lCtx.fillRect(photoX + photoW - px(86), photoY, px(52), photoH);
      drawSilhouetteShape(
        lCtx,
        entry.silhouetteKind,
        photoX + photoW / 2,
        photoY + photoH * 0.54,
        3.8 * s,
        '#08080a'
      );
      lCtx.fillStyle = hi;
      lCtx.fillRect(photoX + photoW * 0.43, photoY + photoH * 0.34, px(16), py(16));
      lCtx.fillRect(photoX + photoW * 0.54, photoY + photoH * 0.34, px(16), py(16));
    }
    lCtx.strokeStyle = '#241c13';
    lCtx.lineWidth = Math.max(2, ps(6));
    lCtx.strokeRect(photoX, photoY, photoW, photoH);

    if (drawText) {
      lCtx.fillStyle = INK_SOLID;
      lCtx.textAlign = 'center';
      lCtx.font = pixelFont(700, 34);
      lCtx.fillText(entry.name.slice(0, 22), 0, cy0 + cardH - py(56));
    }
  } else {
    // Undiscovered: solid black silhouette inside framed parchment spot
    lCtx.fillStyle = '#cfb991';
    lCtx.fillRect(photoX, photoY, photoW, photoH);
    lCtx.strokeStyle = '#5c492f';
    lCtx.lineWidth = Math.max(2, ps(6));
    lCtx.strokeRect(photoX, photoY, photoW, photoH);

    drawSilhouetteShape(
      lCtx,
      entry.silhouetteKind,
      photoX + photoW / 2,
      photoY + photoH * 0.53,
      4.2 * s,
      '#090808'
    );

    if (drawText) {
      lCtx.fillStyle = INK_SOLID;
      lCtx.textAlign = 'center';
      lCtx.font = pixelFont(700, 50);
      lCtx.fillText('???', 0, cy0 + cardH - py(56));
    }
  }

  // Masking tape strips holding the Polaroid onto the journal page
  const drawTape = (tx: number, ty: number, angle: number) => {
    lCtx.save();
    lCtx.translate(tx, ty);
    lCtx.rotate(angle);
    lCtx.fillStyle = 'rgba(219, 199, 146, 0.9)';
    lCtx.fillRect(-px(76), -py(28), px(152), py(56));
    lCtx.strokeStyle = 'rgba(110, 88, 52, 0.6)';
    lCtx.lineWidth = Math.max(2, ps(4));
    lCtx.strokeRect(-px(76), -py(28), px(152), py(56));
    lCtx.restore();
  };
  drawTape(cx0 + px(74), cy0 + py(8), -0.58);
  drawTape(cx0 + cardW - px(74), cy0 + py(8), 0.56);

  lCtx.restore();

  if (!drawText) {
    return;
  }

  // Bottom page number (left)
  lCtx.fillStyle = INK_SUB;
  lCtx.textAlign = 'left';
  lCtx.font = pixelFont(700, 38);
  lCtx.fillText(`Pág. ${safeSpread * 2}`, px(64), h - py(62));

  // ---------------- RIGHT PAGE: NAME, LORE & SURVIVAL GUIDE OR ??? ----------------
  rCtx.textAlign = 'right';
  rCtx.font = pixelFont(700, 34);
  rCtx.fillStyle = INK_SUB;
  rCtx.fillText('ÍNDICE [RMB]', w - px(62), py(108));

  if (!discovered) {
    rCtx.textAlign = 'left';
    rCtx.fillStyle = INK_SOLID;
    rCtx.font = pixelFont(700, 74);
    rCtx.fillText('???', px(64), py(232));

    rCtx.strokeStyle = '#5c4123';
    rCtx.lineWidth = Math.max(2, ps(6));
    rCtx.beginPath();
    rCtx.moveTo(px(64), py(274));
    rCtx.lineTo(w - px(64), py(274));
    rCtx.stroke();

    rCtx.font = pixelFont(700, 38);
    rCtx.fillStyle = INK_SUB;
    const unknownHeading =
      entry.kind === 'town'
        ? 'CIDADE DESCONHECIDA'
        : entry.kind === 'resident'
        ? 'MORADOR DESCONHECIDO'
        : 'ESPÉCIE DESCONHECIDA';
    rCtx.fillText(unknownHeading, px(64), py(362));

    rCtx.font = pixelFont(400, 36);
    rCtx.fillStyle = INK_SOLID;
    const mysteryText =
      entry.kind === 'town'
        ? 'Use a Câmera Polaroid [X] diante desta cidade para registrar sua foto, atmosfera e encomendas.'
        : entry.kind === 'resident'
        ? 'Use a Câmera Polaroid [X] para fotografar este morador na cidade e revelar sua ficha.'
        : 'Use a Câmera Polaroid [X] na floresta para fotografar este ser e revelar suas notas de campo.';
    const mysteryLines = wrapLines(rCtx, mysteryText, w - px(136));
    mysteryLines.forEach((ln, idx) => {
      rCtx.fillText(ln, px(64), py(458) + idx * py(58));
    });

    rCtx.fillStyle = PAPER_CARD;
    rCtx.fillRect(px(64), py(820), w - px(128), py(230));
    rCtx.strokeStyle = '#5c4123';
    rCtx.lineWidth = Math.max(2, ps(6));
    rCtx.strokeRect(px(64), py(820), w - px(128), py(230));
    rCtx.textAlign = 'center';
    rCtx.font = pixelFont(700, 56);
    rCtx.fillStyle = INK_SOLID;
    rCtx.fillText('? ? ? ? ?', w / 2, py(954));
  } else {
    // Category stamped label
    rCtx.textAlign = 'left';
    rCtx.fillStyle = catMeta.accentHex;
    rCtx.fillRect(px(60), py(70), px(310), py(58));
    rCtx.fillStyle = '#ffffff';
    rCtx.font = pixelFont(700, 32);
    rCtx.fillText(catMeta.shortTitle.toUpperCase(), px(80), py(112));

    // Entry Name
    rCtx.fillStyle = INK_SOLID;
    rCtx.font = pixelFont(700, 46);
    const nameLines = wrapLines(rCtx, entry.name, w - px(124));
    nameLines.slice(0, 2).forEach((ln, idx) => {
      rCtx.fillText(ln, px(60), py(198) + idx * py(60));
    });

    const afterNameY = py(198) + Math.max(1, nameLines.slice(0, 2).length) * py(60);

    // Habitat / Region / Town sub-header (larger & crisp)
    rCtx.font = pixelFont(700, 32);
    rCtx.fillStyle = INK_SUB;
    const habitatPrefix =
      entry.kind === 'town' ? 'Região' : entry.kind === 'resident' ? 'Cidade' : 'Local';
    const habitatLines = wrapLines(rCtx, `${habitatPrefix}: ${entry.habitat}`, w - px(124));
    habitatLines.slice(0, 2).forEach((ln, idx) => {
      rCtx.fillText(ln, px(60), afterNameY + py(14) + idx * py(44));
    });
    const afterHabitatY =
      afterNameY + py(14) + Math.max(1, habitatLines.slice(0, 2).length) * py(44);

    // Divider
    rCtx.strokeStyle = '#5c4123';
    rCtx.lineWidth = Math.max(2, ps(6));
    rCtx.beginPath();
    rCtx.moveTo(px(60), afterHabitatY + py(10));
    rCtx.lineTo(w - px(60), afterHabitatY + py(10));
    rCtx.stroke();

    // Lore paragraph (larger Silkscreen regular + generous lineHeight)
    rCtx.font = pixelFont(400, 34);
    rCtx.fillStyle = INK_SOLID;
    const loreLines = wrapLines(rCtx, entry.lore, w - px(124));
    const loreLineHeight = py(52);
    const loreStartY = afterHabitatY + py(68);
    const drawnLoreLines = loreLines.slice(0, 4);
    drawnLoreLines.forEach((ln, idx) => {
      rCtx.fillText(ln, px(60), loreStartY + idx * loreLineHeight);
    });
    const afterLoreY = loreStartY + Math.max(1, drawnLoreLines.length) * loreLineHeight;

    // Survival / Collection Advice Box (flows naturally below lore with comfortable padding)
    const boxY = Math.max(py(650), afterLoreY + py(20));
    const maxBoxBottom = h - py(118);
    const boxH = Math.max(py(360), maxBoxBottom - boxY);
    rCtx.fillStyle = PAPER_CARD;
    rCtx.fillRect(px(56), boxY, w - px(112), boxH);
    rCtx.strokeStyle = catMeta.accentHex;
    rCtx.lineWidth = Math.max(2, ps(7));
    rCtx.strokeRect(px(56), boxY, w - px(112), boxH);

    rCtx.fillStyle = catMeta.accentHex;
    rCtx.font = pixelFont(700, 36);
    rCtx.fillText(entry.survivalTitle, px(82), boxY + py(58));

    rCtx.fillStyle = INK_SOLID;
    rCtx.font = pixelFont(400, 34);
    const tipLineHeight = py(52);
    const tipStartY = boxY + py(122);
    const maxTipLines = Math.max(3, Math.floor((boxY + boxH - tipStartY - py(16)) / tipLineHeight) + 1);
    const tipLines = wrapLines(rCtx, entry.survivalTip, w - px(164));
    tipLines.slice(0, maxTipLines).forEach((ln, idx) => {
      rCtx.fillText(ln, px(82), tipStartY + idx * tipLineHeight);
    });
  }

  rCtx.fillStyle = INK_SUB;
  rCtx.textAlign = 'right';
  rCtx.font = pixelFont(700, 38);
  rCtx.fillText(`Pág. ${safeSpread * 2 + 1}`, w - px(64), h - py(62));
}

// =========================================================================
// CABIN PHOTO GALLERY BOARD (Mural de Fotos Polaroid na Parede da Cabana)
// =========================================================================

export const PHOTO_GALLERY_CANVAS_WIDTH = 1024;
export const PHOTO_GALLERY_CANVAS_HEIGHT = 704;
export const PHOTO_GALLERY_COLS = 8;
export const PHOTO_GALLERY_ROWS = 6;
export const PHOTO_GALLERY_MAX_SLOTS = PHOTO_GALLERY_COLS * PHOTO_GALLERY_ROWS; // 48 Polaroids

export interface PhotoGalleryPinEntry {
  kind: 'bestiary' | 'scenic';
  id: string;
  caption: string;
  badge: string;
  accentHex: string;
  pinColorHex: string;
  image: CanvasImageSource | null;
  entry?: BestiaryEntryDef;
}

export interface PhotoGallerySlotLayout {
  index: number;
  row: number;
  col: number;
  centerX: number;
  centerY: number;
  cardW: number;
  cardH: number;
  tiltRad: number;
  pinY: number;
}

export function buildPhotoGalleryPinEntries(
  discoveredIds: ReadonlyArray<string>,
  photoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>>,
  scenicPhotos: ReadonlyArray<ScenicPolaroidPhoto> = []
): PhotoGalleryPinEntry[] {
  const discoveredSet = new Set(discoveredIds);
  const pins: PhotoGalleryPinEntry[] = [];
  const pinPalette = ['#b8322c', '#d19b32', '#3f7655', '#4b6b94'];

  for (const entry of BESTIARY_ENTRIES) {
    if (!discoveredSet.has(entry.id)) continue;
    const catMeta =
      BESTIARY_CATEGORIES.find((c) => c.id === entry.category) ?? BESTIARY_CATEGORIES[0];
    pins.push({
      kind: 'bestiary',
      id: entry.id,
      caption: entry.name,
      badge: `#${String(entry.number).padStart(2, '0')}`,
      accentHex: catMeta.accentHex,
      pinColorHex: pinPalette[(entry.number - 1) % pinPalette.length],
      image: photoImages[entry.id] ?? null,
      entry,
    });
  }

  const remainingSlots = Math.max(0, PHOTO_GALLERY_MAX_SLOTS - pins.length);
  const scenicSlice = scenicPhotos.slice(-remainingSlots);
  scenicSlice.forEach((scenic, idx) => {
    pins.push({
      kind: 'scenic',
      id: scenic.id,
      caption: scenic.label,
      badge: `D${scenic.day}`,
      accentHex: '#3d6b4b',
      pinColorHex: pinPalette[(pins.length + idx) % pinPalette.length],
      image: scenic.image ?? null,
    });
  });

  return pins.slice(0, PHOTO_GALLERY_MAX_SLOTS);
}

export function computePhotoGallerySlotLayouts(
  width = PHOTO_GALLERY_CANVAS_WIDTH,
  height = PHOTO_GALLERY_CANVAS_HEIGHT
): PhotoGallerySlotLayout[] {
  const cols = PHOTO_GALLERY_COLS;
  const rows = PHOTO_GALLERY_ROWS;
  const padX = Math.round(width * 0.045);
  const headerBottom = Math.round(height * 0.135);
  const padBottom = Math.round(height * 0.038);
  const usableW = width - padX * 2;
  const usableH = height - headerBottom - padBottom;
  const cellW = usableW / cols;
  const cellH = usableH / rows;
  const cardW = Math.round(Math.min(cellW * 0.84, cellH * 0.78));
  const cardH = Math.round(cardW * 1.15);

  const tilts = [-0.055, 0.042, -0.028, 0.058, -0.044, 0.032];
  const slots: PhotoGallerySlotLayout[] = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const index = row * cols + col;
      const centerX = Math.round(padX + (col + 0.5) * cellW);
      const jitterY = ((index * 7) % 3) * 3 - 3;
      const centerY = Math.round(headerBottom + (row + 0.52) * cellH + jitterY);
      const tiltRad = tilts[(index + row * 2) % tilts.length];
      slots.push({
        index,
        row,
        col,
        centerX,
        centerY,
        cardW,
        cardH,
        tiltRad,
        pinY: Math.round(centerY - cardH * 0.44),
      });
    }
  }
  return slots;
}

export function drawCabinPhotoGalleryCanvas(
  canvas: HTMLCanvasElement,
  discoveredIds: ReadonlyArray<string>,
  photoImages: Partial<Record<BestiaryEntryId, CanvasImageSource>>,
  scenicPhotos: ReadonlyArray<ScenicPolaroidPhoto> = []
): { totalPinned: number; creatureCount: number; scenicCount: number } {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  const pins = buildPhotoGalleryPinEntries(discoveredIds, photoImages, scenicPhotos);
  const creatureCount = pins.filter((p) => p.kind === 'bestiary').length;
  const scenicCount = pins.filter((p) => p.kind === 'scenic').length;

  if (!ctx) {
    return { totalPinned: pins.length, creatureCount, scenicCount };
  }

  ctx.imageSmoothingEnabled = false;
  applyCrispLetterSpacing(ctx, '1px');

  const sx = w / PHOTO_GALLERY_CANVAS_WIDTH;
  const sy = h / PHOTO_GALLERY_CANVAS_HEIGHT;
  const s = Math.min(sx, sy);

  // 1. Warm speckled corkboard base
  ctx.fillStyle = '#9e7448';
  ctx.fillRect(0, 0, w, h);

  // Inner cork board recess & subtle pixel cork grain
  ctx.fillStyle = '#b48757';
  ctx.fillRect(Math.round(14 * sx), Math.round(14 * sy), w - Math.round(28 * sx), h - Math.round(28 * sy));

  for (let gy = 18; gy < PHOTO_GALLERY_CANVAS_HEIGHT - 18; gy += 12) {
    for (let gx = 18; gx < PHOTO_GALLERY_CANVAS_WIDTH - 18; gx += 14) {
      const hash = ((gx * 37 + gy * 73) % 19) / 19;
      ctx.fillStyle = hash > 0.62 ? '#c49664' : hash < 0.28 ? '#8f653b' : '#a97b4c';
      ctx.fillRect(Math.round(gx * sx), Math.round(gy * sy), Math.max(2, Math.round(4 * s)), Math.max(2, Math.round(4 * s)));
    }
  }

  // Dark inner bevel shadow around cork
  ctx.strokeStyle = '#5c3c20';
  ctx.lineWidth = Math.max(3, Math.round(8 * s));
  ctx.strokeRect(Math.round(10 * sx), Math.round(10 * sy), w - Math.round(20 * sx), h - Math.round(20 * sy));

  // 2. Top wooden/parchment header plaque strip
  const hdrX = Math.round(42 * sx);
  const hdrY = Math.round(22 * sy);
  const hdrW = w - Math.round(84 * sx);
  const hdrH = Math.round(58 * sy);
  ctx.fillStyle = '#3c2516';
  ctx.fillRect(hdrX + Math.round(4 * sx), hdrY + Math.round(4 * sy), hdrW, hdrH);
  ctx.fillStyle = '#efe2c3';
  ctx.fillRect(hdrX, hdrY, hdrW, hdrH);
  ctx.strokeStyle = '#735432';
  ctx.lineWidth = Math.max(2, Math.round(4 * s));
  ctx.strokeRect(hdrX, hdrY, hdrW, hdrH);

  // Brass header tacks
  ctx.fillStyle = '#c89b44';
  ctx.fillRect(hdrX + Math.round(12 * sx), hdrY + Math.round(12 * sy), Math.round(8 * s), Math.round(8 * s));
  ctx.fillRect(hdrX + hdrW - Math.round(20 * sx), hdrY + Math.round(12 * sy), Math.round(8 * s), Math.round(8 * s));

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1b0f07';
  ctx.font = `700 ${Math.max(14, Math.round(26 * s))}px ${BESTIARY_PIXEL_FONT_FAMILY}`;
  ctx.fillText('MURAL DE FOTOS', hdrX + Math.round(36 * sx), hdrY + Math.round(38 * sy));

  ctx.textAlign = 'right';
  ctx.fillStyle = '#57361d';
  ctx.font = `700 ${Math.max(12, Math.round(20 * s))}px ${BESTIARY_PIXEL_FONT_FAMILY}`;
  const countLabel =
    scenicCount > 0
      ? `${creatureCount}/${BESTIARY_TOTAL_ENTRIES} REGISTROS · +${scenicCount} FOTOS`
      : `${creatureCount}/${BESTIARY_TOTAL_ENTRIES} REGISTRADAS`;
  ctx.fillText(countLabel, hdrX + hdrW - Math.round(34 * sx), hdrY + Math.round(36 * sy));

  // 3. Horizontal twine strings across all 4 cork rows
  const slots = computePhotoGallerySlotLayouts(w, h);
  for (let row = 0; row < PHOTO_GALLERY_ROWS; row++) {
    const firstSlot = slots[row * PHOTO_GALLERY_COLS];
    const rowTopY = firstSlot.pinY + Math.round(4 * sy);
    ctx.strokeStyle = 'rgba(72, 46, 24, 0.45)';
    ctx.lineWidth = Math.max(2, Math.round(4 * s));
    ctx.beginPath();
    ctx.moveTo(Math.round(30 * sx), rowTopY + Math.round(3 * sy));
    ctx.quadraticCurveTo(w / 2, rowTopY + Math.round(14 * sy), w - Math.round(30 * sx), rowTopY + Math.round(3 * sy));
    ctx.stroke();

    ctx.strokeStyle = '#dfd0ad';
    ctx.lineWidth = Math.max(1, Math.round(2.5 * s));
    ctx.beginPath();
    ctx.moveTo(Math.round(30 * sx), rowTopY);
    ctx.quadraticCurveTo(w / 2, rowTopY + Math.round(11 * sy), w - Math.round(30 * sx), rowTopY);
    ctx.stroke();

    // Brass anchor tacks at twine ends
    for (const ax of [Math.round(28 * sx), w - Math.round(28 * sx)]) {
      ctx.fillStyle = '#472c18';
      ctx.beginPath();
      ctx.arc(ax, rowTopY + Math.round(1 * sy), Math.max(3, 6 * s), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d6ab56';
      ctx.beginPath();
      ctx.arc(ax - 1, rowTopY, Math.max(2, 4.5 * s), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Empty-board note card if no photos developed yet, plus empty faint cork pin dots
  if (pins.length === 0) {
    const noteW = Math.round(470 * sx);
    const noteH = Math.round(190 * sy);
    const nx = Math.round((w - noteW) / 2);
    const ny = Math.round(h * 0.36);

    ctx.save();
    ctx.translate(nx + noteW / 2, ny + noteH / 2);
    ctx.rotate(-0.025);
    ctx.fillStyle = 'rgba(38, 22, 10, 0.34)';
    ctx.fillRect(-noteW / 2 + Math.round(8 * s), -noteH / 2 + Math.round(10 * s), noteW, noteH);
    ctx.fillStyle = '#f5e9cb';
    ctx.fillRect(-noteW / 2, -noteH / 2, noteW, noteH);
    ctx.strokeStyle = '#8b6f47';
    ctx.lineWidth = Math.max(2, Math.round(4 * s));
    ctx.strokeRect(-noteW / 2, -noteH / 2, noteW, noteH);

    // Top red pin holding reminder note
    ctx.fillStyle = '#b52e27';
    ctx.beginPath();
    ctx.arc(0, -noteH / 2 + Math.round(14 * s), Math.max(4, 9 * s), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd1c9';
    ctx.beginPath();
    ctx.arc(-Math.round(2 * s), -noteH / 2 + Math.round(12 * s), Math.max(1.5, 3 * s), 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#24140a';
    ctx.font = `700 ${Math.max(12, Math.round(22 * s))}px ${BESTIARY_PIXEL_FONT_FAMILY}`;
    ctx.fillText('NENHUMA FOTO FIXADA', 0, -Math.round(22 * s));

    ctx.fillStyle = '#472c18';
    ctx.font = `400 ${Math.max(10, Math.round(17 * s))}px ${BESTIARY_PIXEL_FONT_FAMILY}`;
    ctx.fillText('Fotografe com a Câmera [X]', 0, Math.round(22 * s));
    ctx.fillText('para exibir suas Polaroids aqui!', 0, Math.round(52 * s));
    ctx.restore();

    return { totalPinned: 0, creatureCount: 0, scenicCount: 0 };
  }

  // 5. Render each developed Polaroid pinned onto the corkboard
  for (let i = 0; i < pins.length && i < slots.length; i++) {
    const pin = pins[i];
    const slot = slots[i];

    ctx.save();
    ctx.translate(slot.centerX, slot.centerY);
    ctx.rotate(slot.tiltRad);

    const cw = slot.cardW;
    const ch = slot.cardH;
    const x0 = -cw / 2;
    const y0 = -ch / 2;

    // Cork drop shadow
    ctx.fillStyle = 'rgba(30, 17, 7, 0.38)';
    ctx.fillRect(x0 + Math.round(5 * s), y0 + Math.round(7 * s), cw, ch);

    // Crisp off-white aged Polaroid stock
    ctx.fillStyle = '#f8f2e4';
    ctx.fillRect(x0, y0, cw, ch);
    ctx.strokeStyle = '#9c8a6c';
    ctx.lineWidth = Math.max(1, Math.round(2.5 * s));
    ctx.strokeRect(x0, y0, cw, ch);

    // Inner photo well
    const pad = Math.round(8 * s);
    const photoW = cw - pad * 2;
    const photoH = Math.round(ch - pad * 2 - 24 * s);
    const px0 = x0 + pad;
    const py0 = y0 + pad + Math.round(2 * s);

    ctx.fillStyle = '#121614';
    ctx.fillRect(px0, py0, photoW, photoH);

    if (pin.image) {
      ctx.drawImage(pin.image, px0, py0, photoW, photoH);
    } else if (pin.entry) {
      const [bg, mid, hi] = pin.entry.portraitColors;
      ctx.fillStyle = bg;
      ctx.fillRect(px0, py0, photoW, photoH);
      ctx.fillStyle = mid;
      ctx.fillRect(px0 + Math.round(8 * s), py0, Math.round(12 * s), photoH);
      ctx.fillRect(px0 + photoW - Math.round(20 * s), py0, Math.round(12 * s), photoH);
      drawSilhouetteShape(
        ctx,
        pin.entry.silhouetteKind,
        px0 + photoW / 2,
        py0 + photoH * 0.54,
        0.78 * s,
        '#070709'
      );
      ctx.fillStyle = hi;
      ctx.fillRect(px0 + photoW * 0.42, py0 + photoH * 0.34, Math.max(2, Math.round(4 * s)), Math.max(2, Math.round(4 * s)));
      ctx.fillRect(px0 + photoW * 0.54, py0 + photoH * 0.34, Math.max(2, Math.round(4 * s)), Math.max(2, Math.round(4 * s)));
    }

    ctx.strokeStyle = '#292017';
    ctx.lineWidth = Math.max(1, Math.round(2 * s));
    ctx.strokeRect(px0, py0, photoW, photoH);

    // Tiny category/type accent stamp dot + concise caption below photo
    ctx.fillStyle = pin.accentHex;
    ctx.fillRect(px0, ch / 2 - Math.round(16 * s), Math.round(8 * s), Math.round(8 * s));

    ctx.textAlign = 'left';
    ctx.fillStyle = '#180d05';
    ctx.font = `700 ${Math.max(8, Math.round(10.5 * s))}px ${BESTIARY_PIXEL_FONT_FAMILY}`;
    const shortName = pin.caption.length > 13 ? `${pin.caption.slice(0, 12)}…` : pin.caption;
    ctx.fillText(shortName, px0 + Math.round(12 * s), ch / 2 - Math.round(8 * s));

    // Top-center colored pushpin tack
    const pinYLocal = y0 + Math.round(4 * s);
    ctx.fillStyle = 'rgba(20, 10, 4, 0.42)';
    ctx.beginPath();
    ctx.arc(Math.round(2 * s), pinYLocal + Math.round(3 * s), Math.max(3, 6.5 * s), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pin.pinColorHex;
    ctx.beginPath();
    ctx.arc(0, pinYLocal, Math.max(3, 6.5 * s), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 245, 224, 0.72)';
    ctx.beginPath();
    ctx.arc(-Math.round(1.5 * s), pinYLocal - Math.round(1.5 * s), Math.max(1, 2.2 * s), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  return {
    totalPinned: pins.length,
    creatureCount,
    scenicCount,
  };
}

