import React from 'react';

export type ShopSpriteId =
  | 'lantern_capacity'
  | 'atelier_oil_refill'
  | 'mirror_oil_refill'
  | 'willow_oil_refill'
  | 'bag_expansion'
  | 'reinforced_cloak'
  | 'copper_cauldron'
  | 'rare_esporo_dourado'
  | 'rare_lagrima_espelho'
  | 'rare_seiva_salgueiro'
  | 'extra_oil_pouch'
  | 'sound_flask'
  | 'sturdy_seal'
  | 'shortcut_chart'
  | 'fairy_sweets'
  | 'sprint_tonic'
  | 'wing_tuning'
  | 'sealed_crate'
  | 'bark_coin';

interface PixelShopItemIconProps {
  id: string;
  size?: number;
  className?: string;
}

type SpriteSpec = {
  palette: Record<string, string>;
  rows: string[];
};

const SHOP_SPRITES: Record<ShopSpriteId, SpriteSpec> = {
  lantern_capacity: {
    palette: {
      K: '#140c06',
      B: '#8c6223',
      Y: '#ffd966',
      G: '#b8e6f5',
      O: '#ff9d2e',
      W: '#fff4bd',
    },
    rows: [
      '................',
      '......KKKK......',
      '.....KBBBBK.....',
      '....KBKKKKBK....',
      '...KKBBBBBBKK...',
      '..KGGWWOOWWGGK..',
      '..KGOOWWWWOOGK..',
      '..KGOOWWWWOOGK..',
      '..KGOOOOOOOOGK..',
      '..KBBGGGGGGGBK..',
      '..KBBBBBBBBBBK..',
      '...KBBBBBBBBK...',
      '...KBBBBBBBBK...',
      '....KKKKKKKK....',
      '................',
      '................',
    ],
  },
  atelier_oil_refill: {
    palette: {
      K: '#160d07',
      C: '#8c5a2b',
      G: '#cfe8f2',
      W: '#ffffff',
      A: '#d97a16',
      O: '#ffb347',
      Y: '#fff08a',
    },
    rows: [
      '................',
      '......KKKK......',
      '......KCCK......',
      '.....KKCCKK.....',
      '.....KGGGGK.....',
      '......KGGK......',
      '....KKGGGGKK....',
      '...KGGWWWWGGK...',
      '..KGOYYYYYYOGK..',
      '..KGOYYOOYYOGK..',
      '..KAOYOOOOYOAK..',
      '..KAAOOOOOOAAK..',
      '..KAAOOOOOOAAK..',
      '...KKAAAAAAKK...',
      '....KKKKKKKK....',
      '................',
    ],
  },
  bag_expansion: {
    palette: {
      K: '#170d06',
      D: '#593317',
      L: '#8c552b',
      H: '#b57643',
      Y: '#ffd159',
    },
    rows: [
      '................',
      '.....KKKKKK.....',
      '....KLLLLLLK....',
      '...KLKKKKKKLK...',
      '..KKDDDDDDDDKK..',
      '.KLLLLLLLLLLLLK.',
      '.KLHHHHHHHHHHLK.',
      '.KLHHHYYYYHHHLK.',
      '.KDDDDYYYYDDDDK.',
      '.KLLLLLLLLLLLLK.',
      '.KLLLLDDDDLLLLK.',
      '.KDDDDDDDDDDDDK.',
      '..KDDDDDDDDDDK..',
      '...KKKKKKKKKK...',
      '................',
      '................',
    ],
  },
  extra_oil_pouch: {
    palette: {
      K: '#170d06',
      D: '#593317',
      L: '#8c552b',
      Y: '#ffbe42',
      W: '#fff0a6',
      G: '#cfe8f2',
    },
    rows: [
      '................',
      '................',
      '...KK......KK...',
      '..KGGK....KGGK..',
      '.KKYYKK..KKYYKK.',
      '.KYYWWK..KYYWWK.',
      'KLLLLLLKKLLLLLLK',
      'KLDDDDLLLLDDDDLK',
      'KLLLLLLLLLLLLLLK',
      'KDDDDDDDDDDDDDDK',
      '.KKKKKKKKKKKKKK.',
      '....KYY..YYK....',
      '....KWW..WWK....',
      '....KKKKKKKK....',
      '................',
      '................',
    ],
  },
  sound_flask: {
    palette: {
      K: '#111626',
      C: '#8c5a2b',
      B: '#4f86d9',
      L: '#9ecbff',
      W: '#eff7ff',
    },
    rows: [
      '................',
      '......KKKK......',
      '......KCCK......',
      '.....KLLLLK.....',
      '....KKBBBBKK....',
      '..KK..KBBK..KK..',
      '.K..KLLWWLLK..K.',
      'K..KLLWWWWLLK..K',
      'K..KBBBBBBBBK..K',
      '.K..KBBBBBBK..K.',
      '..KK.KBBBBK.KK..',
      '......KKKK......',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  sturdy_seal: {
    palette: {
      K: '#170d06',
      W: '#b57e42',
      L: '#d19b5c',
      S: '#8c8c99',
      R: '#b5241c',
      H: '#e65549',
    },
    rows: [
      '................',
      '..KKKKKKKKKKKK..',
      '.KSSLLLLLLLLSSK.',
      '.KSLWWWWWWWWLSK.',
      '.KWWWWWWWWWWWWK.',
      '.KWWWWKRRKWWWWK.',
      '.KWWWKRRRRKWWWK.',
      '.KWWWKHRRRKWWWK.',
      '.KWWWKRRRRKWWWK.',
      '.KWWWWKRRKWWWWK.',
      '.KWWWWWWWWWWWWK.',
      '.KSLWWWWWWWWLSK.',
      '.KSSWWWWWWWWSSK.',
      '..KKKKKKKKKKKK..',
      '................',
      '................',
    ],
  },
  shortcut_chart: {
    palette: {
      K: '#1f1208',
      P: '#edd8a8',
      H: '#f7ebd0',
      S: '#c7a468',
      G: '#26734d',
      R: '#a81e18',
    },
    rows: [
      '................',
      '..KKKKKKKKKKKK..',
      '.KHHHHHHHHHHHHK.',
      '.KHPPPPPPPPPPPK.',
      '.KPPGGPPPPPRRPK.',
      '.KPPPPGPPPPRPPK.',
      '.KPPPPGGPPRRPPK.',
      '.KPPPPPPGGPPPPK.',
      '.KPPPSSPPPPPPPK.',
      '.KPPPPSSSPPPSSK.',
      '.KPPPPPSSPPSSPK.',
      '.KPPPPPPPPPPSSK.',
      '.KSSSSSSSSSSSSK.',
      '..KKKKKKKKKKKK..',
      '................',
      '................',
    ],
  },
  fairy_sweets: {
    palette: {
      K: '#240f1c',
      P: '#ff70a6',
      L: '#ffb8d4',
      Y: '#ffe478',
      W: '#ffffff',
    },
    rows: [
      '................',
      '.......KK.......',
      '......KYYK......',
      '..KK..KWWK..KK..',
      '.KPPKKPPPPKKPPK.',
      '.KPLLLLLLLLLLPK.',
      '..KPLLLWWLLLPK..',
      '...KPPPPPPPPK...',
      '..KPPPLLLLPPSK..',
      '.KPPKPPPPPPKPPK.',
      '..KK..KYYK..KK..',
      '......KYYK......',
      '.......KK.......',
      '................',
      '................',
      '................',
    ],
  },
  sprint_tonic: {
    palette: {
      K: '#240d0e',
      C: '#8c5a2b',
      G: '#f2dede',
      R: '#d93636',
      H: '#ff8073',
      W: '#ffffff',
    },
    rows: [
      '................',
      '......KKKK......',
      '......KCCK......',
      '.....KGGGGK.....',
      '......KGGK......',
      '..KK.KGGGGK.KK..',
      '.KWWKKHWWWHKKWK.',
      'KWWWWHHHHHHWWWWK',
      '.KKKRRRRRRRRKKK.',
      '..KRRRRRRRRRRK..',
      '..KRRRRRRRRRRK..',
      '...KRRRRRRRRK...',
      '....KKKKKKKK....',
      '................',
      '................',
      '................',
    ],
  },
  wing_tuning: {
    palette: {
      K: '#122119',
      C: '#8c5a2b',
      G: '#5fd490',
      L: '#b8ffd6',
      W: '#ffffff',
      Y: '#ffd659',
    },
    rows: [
      '................',
      '..KK........KK..',
      '.KLLK......KLLK.',
      '.KLWWK.KK.KWWLK.',
      '..KGGKKCCKKGGK..',
      '...KGGKYYKGGK...',
      '..KKGGGGGGGGKK..',
      '..KYYYYYYYYYYK..',
      '..KYWWWWWWWWYK..',
      '..KYYYYYYYYYYK..',
      '..KYYYYYYYYYYK..',
      '...KKKKKKKKKK...',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  sealed_crate: {
    palette: {
      K: '#1a0e06',
      W: '#b57e42',
      L: '#d19b5c',
      D: '#7d5022',
      T: '#e6d3a7',
      R: '#a81e18',
      H: '#e65549',
    },
    rows: [
      '................',
      '.KKKKKKKKKKKKKK.',
      '.KLLLLTTTTLLLLK.',
      '.KLWWWTTTTWWWLK.',
      '.KWWWWTTTTWWWWK.',
      '.KTTTTKRRKTTTTK.',
      '.KTTTKHRRRKTTTK.',
      '.KTTTKRRRRKTTTK.',
      '.KTTTTKRRKTTTTK.',
      '.KWWWWTTTTWWWWK.',
      '.KDDDDTTTTDDDDK.',
      '.KDDDDTTTTDDDDK.',
      '.KKKKKKKKKKKKKK.',
      '................',
      '................',
      '................',
    ],
  },
  bark_coin: {
    palette: {
      K: '#1f1208',
      D: '#8c5e18',
      G: '#dba234',
      Y: '#ffd966',
      W: '#fff4bd',
    },
    rows: [
      '................',
      '.....KKKKKK.....',
      '...KKYYYYYYKK...',
      '..KYYWWGGGGYYK..',
      '.KYWWGGGGGGDDYK.',
      '.KYWGGGKKGGGDDK.',
      '.KYGGGGKKGGGGDK.',
      '.KYGGGGKKGGGGDK.',
      '.KYGGGGKKGGGGDK.',
      '.KYGGGGGGGGDDDK.',
      '..KGGDDDDDDGGK..',
      '...KKDDDDDDKK...',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
    ],
  },
  reinforced_cloak: {
    palette: {
      K: '#121a12',
      D: '#24472c',
      G: '#3d7849',
      L: '#6cb577',
      B: '#8c5a2b',
      Y: '#ffd659',
    },
    rows: [
      '................',
      '.....KKKKKK.....',
      '....KGGGGGGK....',
      '...KGGLLLLGGK...',
      '...KGDDDDDDGK...',
      '..KKGGBBBBGKK...',
      '..KGGGBYYBGGGK..',
      '.KGGGGDDDDGGGGK.',
      '.KGGLLGGGGLLGGK.',
      '.KGGGGDDDDGGGGK.',
      '.KGDDDDDDDDDDGK.',
      '..KDDDDDDDDDDK..',
      '..KDDDKKKKDDDK..',
      '...KK......KK...',
      '................',
      '................',
    ],
  },
  copper_cauldron: {
    palette: {
      K: '#1c0f08',
      D: '#783416',
      C: '#ba5a28',
      H: '#eba052',
      G: '#4cf09b',
      W: '#c9ffe2',
    },
    rows: [
      '................',
      '......KWK.KG....',
      '....KKGGGGGGKK..',
      '...KGGGGWWGGGGK.',
      '..KKCCCCCCCCCCKK',
      '.KHHCCCCCCCCCCCK',
      '.KHHCCCCCCCCCDDK',
      '.KCCCCCCCCCCDDDK',
      '.KCCCCCCCCCDDDDK',
      '..KCCCHHCCCDDDK.',
      '..KDDDDDDDDDDDK.',
      '...KKDDDDDDDKK..',
      '....KDK...KDK...',
      '....KKK...KKK...',
      '................',
      '................',
    ],
  },
  rare_esporo_dourado: {
    palette: {
      K: '#241805',
      O: '#c97b18',
      G: '#f2b830',
      Y: '#ffe875',
      W: '#fffbe0',
    },
    rows: [
      '................',
      '.....KKKKKK.....',
      '...KKYYYYYYKK...',
      '..KYWWYYYYGGYK..',
      '.KYWWYYYYGGGGYK.',
      '.KGGGGGGGGGGGGK.',
      '.KOOOGGYGGGGOGK.',
      '..KKOOOOOOOOOK..',
      '....KKYYYYKK....',
      '....KYW..WYK....',
      '.....KGGGGK.....',
      '....KGOOOOGK....',
      '....KOGGGOGK....',
      '.....KKKKKK.....',
      '................',
      '................',
    ],
  },
  rare_lagrima_espelho: {
    palette: {
      K: '#0d1b2e',
      D: '#2a5f9e',
      B: '#5daeff',
      L: '#a6e0ff',
      W: '#f0fbff',
    },
    rows: [
      '................',
      '.......KK.......',
      '......KLLK......',
      '.....KLWWLK.....',
      '.....KLWWBK.....',
      '....KLLWBBBK....',
      '...KBLLBBBBBK...',
      '..KBBBBBBBBBDK..',
      '..KBBLLBBBBDDK..',
      '..KBBLLBBBDDDK..',
      '..KDBBBBBDDDDK..',
      '...KDDDDDDDDK...',
      '....KKDDDDKK....',
      '......KKKK......',
      '................',
      '................',
    ],
  },
  rare_seiva_salgueiro: {
    palette: {
      K: '#211008',
      D: '#7a2f14',
      A: '#bf5324',
      O: '#e88b3c',
      Y: '#ffd080',
    },
    rows: [
      '................',
      '......KKKK......',
      '.....KAAAAK.....',
      '....KAOYYOAK....',
      '....KAAOOAAK....',
      '...KDDAAAADDK...',
      '..KDDAAOOAADDK..',
      '..KDAOOYYOOADK..',
      '..KDAAOOOOAADK..',
      '..KDDDAAAADDDK..',
      '...KDDDDDDDDK...',
      '....KKDDDDKK....',
      '......KKKK......',
      '................',
      '................',
      '................',
    ],
  },
  mirror_oil_refill: {
    palette: {
      K: '#160d07',
      C: '#8c5a2b',
      G: '#cfe8f2',
      W: '#ffffff',
      A: '#d97a16',
      O: '#ffb347',
      Y: '#fff08a',
    },
    rows: [
      '................',
      '......KKKK......',
      '......KCCK......',
      '.....KKCCKK.....',
      '.....KGGGGK.....',
      '......KGGK......',
      '....KKGGGGKK....',
      '...KGGWWWWGGK...',
      '..KGOYYYYYYOGK..',
      '..KGOYYOOYYOGK..',
      '..KAOYOOOOYOAK..',
      '..KAAOOOOOOAAK..',
      '..KAAOOOOOOAAK..',
      '...KKAAAAAAKK...',
      '....KKKKKKKK....',
      '................',
    ],
  },
  willow_oil_refill: {
    palette: {
      K: '#160d07',
      C: '#8c5a2b',
      G: '#cfe8f2',
      W: '#ffffff',
      A: '#d97a16',
      O: '#ffb347',
      Y: '#fff08a',
    },
    rows: [
      '................',
      '......KKKK......',
      '......KCCK......',
      '.....KKCCKK.....',
      '.....KGGGGK.....',
      '......KGGK......',
      '....KKGGGGKK....',
      '...KGGWWWWGGK...',
      '..KGOYYYYYYOGK..',
      '..KGOYYOOYYOGK..',
      '..KAOYOOOOYOAK..',
      '..KAAOOOOOOAAK..',
      '..KAAOOOOOOAAK..',
      '...KKAAAAAAKK...',
      '....KKKKKKKK....',
      '................',
    ],
  },
};

export const PixelShopItemIcon: React.FC<PixelShopItemIconProps> = ({
  id,
  size = 32,
  className = '',
}) => {
  const sprite =
    SHOP_SPRITES[id as ShopSpriteId] ?? SHOP_SPRITES.atelier_oil_refill;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`shrink-0 [image-rendering:pixelated] ${className}`}
    >
      {sprite.rows.map((row, y) =>
        Array.from(row).map((ch, x) => {
          const fill = sprite.palette[ch];
          if (!fill) return null;
          return <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />;
        })
      )}
    </svg>
  );
};
