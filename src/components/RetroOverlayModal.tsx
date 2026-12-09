import React, { useEffect, useRef } from 'react';
import { getPackedBoxLabel, POTION_NAMES, TOWN_A, TOWN_B, TOWN_C } from '../game/alchemy';
import {
  CABIN_POS,
  NARROW_BRIDGES,
  PIER_POS,
  ROUTE_CROSSROADS,
  TOWN_ROUTES,
  TRUNK_PATH,
} from '../game/routes';
import { computeDeliveryReward } from '../game/townCatalog';
import type { HudSnapshot, PotionId, TownId } from '../game/types';
import { WaxSeal } from './WaxSeal';

interface RetroOverlayModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSwitchOverlay: (overlay: 'list' | 'map') => void;
  onToggleCarryBox: () => void;
}

const MAP_WIDTH = 460;
const MAP_HEIGHT = 360;

const TOWN_DISPLAY_NAMES: Record<TownId, string> = {
  mushroom_skylight: 'Clarabóia dos Cogumelos',
  mirror_bridge: "Ponte do Espelho d'Água",
  willow_root: 'Raiz Oca do Salgueiro',
};

const toMapCoords = (wx: number, wz: number) => ({
  px: Math.round(MAP_WIDTH * 0.5 + wx * 0.4),
  py: Math.round(38 + wz * 0.53),
});

export const RetroOverlayModal: React.FC<RetroOverlayModalProps> = ({
  hud,
  onClose,
  onSwitchOverlay,
  onToggleCarryBox,
}) => {
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (hud.activeOverlay !== 'map') return;
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#dec696';
    ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

    // Subtle aged paper dither texture
    ctx.fillStyle = '#cfb37c';
    for (let y = 0; y < MAP_HEIGHT; y += 6) {
      for (let x = y % 12 === 0 ? 0 : 3; x < MAP_WIDTH; x += 6) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // Burnt sepia map edge border
    ctx.strokeStyle = '#5c3c1e';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, MAP_WIDTH - 6, MAP_HEIGHT - 6);

    const cab = toMapCoords(CABIN_POS.x, CABIN_POS.z);
    const pier = toMapCoords(PIER_POS.x, PIER_POS.z);
    const tA = toMapCoords(TOWN_A.x, TOWN_A.z);
    const tB = toMapCoords(TOWN_B.x, TOWN_B.z);
    const tC = toMapCoords(TOWN_C.x, TOWN_C.z);

    // Mist crossroads rings
    for (const cr of ROUTE_CROSSROADS) {
      const cpt = toMapCoords(cr.x, cr.z);
      ctx.fillStyle = 'rgba(72, 92, 138, 0.25)';
      ctx.beginPath();
      ctx.arc(cpt.px, cpt.py, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    // Main forest roads
    ctx.strokeStyle = '#6b4d2f';
    ctx.lineWidth = 4;
    ctx.lineCap = 'square';
    const drawPoly = (pts: Array<{ x: number; z: number }>) => {
      if (pts.length === 0) return;
      ctx.beginPath();
      const p0 = toMapCoords(pts[0].x, pts[0].z);
      ctx.moveTo(p0.px, p0.py);
      for (let i = 1; i < pts.length; i++) {
        const pi = toMapCoords(pts[i].x, pts[i].z);
        ctx.lineTo(pi.px, pi.py);
      }
      ctx.stroke();
    };
    drawPoly(TRUNK_PATH);
    drawPoly(TOWN_ROUTES.mushroom_skylight);
    drawPoly(TOWN_ROUTES.mirror_bridge);
    drawPoly(TOWN_ROUTES.willow_root);

    // Open wooden bridges
    ctx.fillStyle = '#472a14';
    for (const b of NARROW_BRIDGES) {
      const bp = toMapCoords(b.x, b.z);
      ctx.fillRect(bp.px - 4, bp.py - 3, 8, 6);
    }

    // Safe shortcuts if purchased from Banca de Mapas
    if (hud.upgrades.mapShortcutsUnlocked) {
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#186e51';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pier.px, pier.py);
      ctx.lineTo(tA.px, tA.py);
      ctx.moveTo(pier.px, pier.py);
      ctx.lineTo(tB.px, tB.py);
      ctx.moveTo(tA.px, tA.py);
      ctx.lineTo(tC.px, tC.py);
      ctx.lineTo(tB.px, tB.py);
      ctx.stroke();
      ctx.restore();
    }

    // Cabin + Pier markers (no text drawn inside low-res canvas)
    ctx.fillStyle = '#8f3018';
    ctx.fillRect(cab.px - 6, cab.py - 6, 12, 12);
    ctx.strokeStyle = '#2b1b0e';
    ctx.lineWidth = 2;
    ctx.strokeRect(cab.px - 6, cab.py - 6, 12, 12);

    ctx.fillStyle = '#265c6e';
    ctx.fillRect(pier.px - 4, pier.py - 4, 8, 8);

    // 3 Town Markers (red wax if active contract, royal indigo ink otherwise — zero completed markers)
    for (const d of hud.deliveries) {
      const pt = toMapCoords(d.x, d.z);
      const isContract = hud.activeContractOrderId === d.id && !d.delivered;
      ctx.fillStyle = isContract ? '#a6261d' : '#4a2b69';
      ctx.fillRect(pt.px - 7, pt.py - 7, 14, 14);
      ctx.strokeStyle = '#2b1b0e';
      ctx.lineWidth = 2;
      ctx.strokeRect(pt.px - 7, pt.py - 7, 14, 14);
    }

    // Player position & directional arrow
    const pl = toMapCoords(hud.playerX, hud.playerZ);
    const px = Math.max(12, Math.min(MAP_WIDTH - 12, pl.px));
    const py = Math.max(12, Math.min(MAP_HEIGHT - 12, pl.py));
    const dirX = -Math.sin(hud.playerYaw);
    const dirY = -Math.cos(hud.playerYaw);
    const angle = Math.atan2(dirY, dirX);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.fillStyle = '#d96914';
    ctx.strokeStyle = '#2b1b0e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [
    hud.activeOverlay,
    hud.activeContractOrderId,
    hud.deliveries,
    hud.playerX,
    hud.playerZ,
    hud.playerYaw,
    hud.upgrades.mapShortcutsUnlocked,
  ]);

  if (hud.activeOverlay === 'none') return null;

  const totalLoosePotions = (Object.values(hud.craftedPotions) as number[]).reduce(
    (a, b) => a + b,
    0
  );
  const totalPackedBoxes = (Object.values(hud.packedBoxes) as number[]).reduce(
    (a, b) => a + b,
    0
  );
  const activeOrder = hud.activeContractOrderId
    ? hud.deliveries.find((d) => d.id === hud.activeContractOrderId && !d.delivered) ?? null
    : null;
  const openOrders = hud.deliveries.filter((d) => !d.delivered);

  // 1. LISTA DE ENTREGAS (CARTA / PERGAMINHO MANUSCRITO · APENAS CONTRATO ATIVO OU VAZIO)
  if (hud.activeOverlay === 'list') {
    const reward = activeOrder ? computeDeliveryReward(activeOrder, hud.upgrades) : null;
    const activeLoose = activeOrder ? hud.craftedPotions[activeOrder.potionId] : 0;
    const activePacked = activeOrder ? hud.packedBoxes[activeOrder.townId] : 0;

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d0704]/80 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="retro-list-title"
          className="wood-frame w-full max-w-xl p-2.5"
        >
          <div className="parchment-sheet p-6 sm:p-7">
            <WaxSeal className="absolute -right-3 -top-3 h-10 w-10" />
            <WaxSeal className="absolute -bottom-3 -left-3 h-8 w-8 opacity-90" />

            <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 parchment-divider pb-3">
              <div>
                <h2 id="retro-list-title" className="font-display text-2xl font-extrabold text-[#2b1b0e]">
                  Carta de Entrega
                </h2>
                <p className="font-hand mt-1 text-base text-[#52351b]">
                  Dia {hud.day} · Poções soltas na bolsa: {totalLoosePotions}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSwitchOverlay('map')}
                  className="btn-leather cursor-pointer px-3.5 py-1.5 text-sm font-bold"
                >
                  [3] Mapa
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-wood cursor-pointer px-3.5 py-1.5 text-sm font-bold"
                >
                  Fechar [2 / Esc]
                </button>
              </div>
            </div>

            {activeOrder && reward ? (
              <div className="parchment-note mt-5 p-5 text-[#2b1b0e]">
                <div className="font-hand text-sm italic text-[#5e3d1e]">
                  Carta lacrada pelo Mural da Cabana · Contrato Nº {activeOrder.orderNumber}
                </div>

                <h3 className="font-display mt-1.5 text-2xl font-extrabold text-[#2b1b0e]">
                  Destino: {activeOrder.townName}
                </h3>

                <div className="font-hand mt-4 space-y-2.5 text-lg leading-relaxed text-[#2b1b0e]">
                  <div>
                    <span className="font-bold text-[#52351b]">Destinatário:</span>{' '}
                    <span className="font-bold">{activeOrder.recipient}</span>
                  </div>
                  <div>
                    <span className="font-bold text-[#52351b]">Poção Pedida:</span>{' '}
                    <span className="font-bold text-[#6e1c14]">{activeOrder.potionName}</span>{' '}
                    <span className="text-base text-[#4f341b]">({activeOrder.recipeLabel})</span>
                  </div>
                  <div>
                    <span className="font-bold text-[#52351b]">Pagamento:</span>{' '}
                    <span className="font-mono-tabular font-bold text-[#6e380d]">
                      {reward.coins} moedas de casca · {activeOrder.tag}
                    </span>
                  </div>
                </div>

                <div className="mt-4 border-t-2 parchment-divider pt-3 text-base font-bold text-[#2b1b0e]">
                  {activePacked > 0
                    ? `Pronta para entrega: ${getPackedBoxLabel(activeOrder.townName)} (${activePacked}x)`
                    : activeLoose > 0
                    ? `Poção preparada (${activeLoose}x) — embale na Bancada da cabana`
                    : 'Situação: misture os ingredientes no Caldeirão da cabana'}
                </div>
              </div>
            ) : (
              <div className="parchment-note mt-5 p-6 text-center text-[#2b1b0e]">
                <p className="font-hand text-lg leading-relaxed text-[#3d2613]">
                  Nenhuma entrega ativa no pergaminho no momento.
                </p>
                <p className="font-hand mt-2 text-base text-[#5c3d22]">
                  {openOrders.length > 0
                    ? 'Consulte o Mural de Pedidos na cabana para aceitar seu próximo contrato.'
                    : 'Todos os pedidos disponíveis deste turno já foram despachados. Descanse na cabana.'}
                </p>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 parchment-divider pt-3 text-sm font-bold text-[#2b1b0e]">
              <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono-tabular">
                {(['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'] as PotionId[]).map((pid) => (
                  <span key={pid} className="text-[#1d542e]">
                    {POTION_NAMES[pid]}: {hud.craftedPotions[pid]}
                  </span>
                ))}
              </div>
              {totalPackedBoxes > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleCarryBox();
                    onClose();
                  }}
                  className="btn-wax cursor-pointer px-4 py-2 text-sm font-bold"
                >
                  {hud.isCarryingBox ? '[5] Guardar Caixa' : '[5] Segurar Caixa 3D'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. MAPA DA FLORESTA (TEXTO HTML NÍTIDO EM ALTA RESOLUÇÃO SOBRE O MAPA DE PERGAMINHO)
  const cabPx = toMapCoords(CABIN_POS.x, CABIN_POS.z);
  const townPins = [
    {
      id: 'mushroom_skylight' as TownId,
      name: TOWN_DISPLAY_NAMES.mushroom_skylight,
      pt: toMapCoords(TOWN_A.x, TOWN_A.z),
      alignX: 'left' as const,
      placeAbove: true,
    },
    {
      id: 'mirror_bridge' as TownId,
      name: TOWN_DISPLAY_NAMES.mirror_bridge,
      pt: toMapCoords(TOWN_B.x, TOWN_B.z),
      alignX: 'right' as const,
      placeAbove: true,
    },
    {
      id: 'willow_root' as TownId,
      name: TOWN_DISPLAY_NAMES.willow_root,
      pt: toMapCoords(TOWN_C.x, TOWN_C.z),
      alignX: 'center' as const,
      placeAbove: false,
    },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d0704]/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="retro-map-title"
        className="wood-frame w-full max-w-4xl p-2.5"
      >
        <div className="parchment-sheet p-5 sm:p-6">
          <WaxSeal className="absolute -right-3 -top-3" />

          <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 parchment-divider pb-3">
            <div>
              <h2 id="retro-map-title" className="font-display text-2xl font-extrabold text-[#2b1b0e]">
                Mapa da Floresta
              </h2>
              <p className="font-mono-tabular mt-1 text-sm font-bold text-[#52351b]">
                Posição ({hud.playerX}, {hud.playerZ}) · {hud.phase} {hud.clockText}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSwitchOverlay('list')}
                className="btn-leather cursor-pointer px-3.5 py-1.5 text-sm font-bold"
              >
                [2] Lista
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn-wood cursor-pointer px-3.5 py-1.5 text-sm font-bold"
              >
                Fechar [3 / Esc]
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-col items-center gap-4 md:flex-row md:items-start">
            {/* Crisp HTML/CSS Label Layer sitting natively over the Parchment Map Canvas */}
            <div className="relative w-full max-w-[460px] shrink-0 border-2 border-[#593a1e] shadow-md">
              <canvas
                ref={mapCanvasRef}
                width={MAP_WIDTH}
                height={MAP_HEIGHT}
                className="block h-auto w-full"
              />

              <div className="pointer-events-none absolute inset-0">
                <div
                  style={{
                    left: `${(cabPx.px / MAP_WIDTH) * 100}%`,
                    top: `${((cabPx.py - 26) / MAP_HEIGHT) * 100}%`,
                  }}
                  className="-translate-x-1/2 whitespace-nowrap border border-[#593a1e] bg-[#f4e5c3]/95 px-2 py-0.5 text-xs font-bold text-[#2b1b0e] shadow-sm"
                >
                  Cabana
                </div>

                {townPins.map((pin) => {
                  const isContract = activeOrder?.townId === pin.id;
                  const topPct = pin.placeAbove
                    ? ((pin.py - 32) / MAP_HEIGHT) * 100
                    : ((pin.py + 12) / MAP_HEIGHT) * 100;
                  const leftStyle =
                    pin.alignX === 'left'
                      ? { left: '3%' }
                      : pin.alignX === 'right'
                      ? { right: '3%' }
                      : { left: `${(pin.pt.px / MAP_WIDTH) * 100}%`, transform: 'translateX(-50%)' };

                  return (
                    <div
                      key={pin.id}
                      style={{ top: `${topPct}%`, ...leftStyle }}
                      className={`absolute whitespace-nowrap border px-2 py-0.5 text-[13px] font-bold shadow-sm ${
                        isContract
                          ? 'border-[#8c271e] bg-[#f8ddd5]/95 text-[#69130c]'
                          : 'border-[#593a1e] bg-[#f4e5c3]/95 text-[#2b1b0e]'
                      }`}
                    >
                      {pin.name}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex w-full flex-1 flex-col gap-3 text-sm">
              <div className="parchment-note p-3.5">
                <div className="font-display text-sm font-extrabold uppercase tracking-wider text-[#5e3819]">
                  Legenda
                </div>
                <ul className="mt-2 space-y-1.5 font-bold text-[#2b1b0e]">
                  <li className="flex items-center gap-2">
                    <span className="inline-block h-3.5 w-3.5 border border-[#2b1b0e] bg-[#d96914]" />
                    <span>Você (seta indica direção)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="inline-block h-3.5 w-3.5 border border-[#2b1b0e] bg-[#8f3018]" />
                    <span>Cabana &amp; Cais da Libélula</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="inline-block h-3.5 w-3.5 border border-[#2b1b0e] bg-[#a6261d]" />
                    <span>Destino do Contrato Ativo</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="inline-block h-3.5 w-3.5 border border-[#2b1b0e] bg-[#4a2b69]" />
                    <span>Cidade do Vale</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="inline-block h-3.5 w-3.5 bg-[#472a14]" />
                    <span>Ponte de Madeira Aberta</span>
                  </li>
                  {hud.upgrades.mapShortcutsUnlocked && (
                    <li className="flex items-center gap-2">
                      <span className="inline-block h-1.5 w-4 bg-[#186e51]" />
                      <span className="text-[#14573e]">Atalhos Seguros Desbloqueados</span>
                    </li>
                  )}
                </ul>
              </div>

              <div className="parchment-note p-3.5">
                <div className="font-display text-sm font-extrabold uppercase tracking-wider text-[#5e3819]">
                  Contrato Atual &amp; Rotas
                </div>
                <div className="mt-2 space-y-2">
                  {openOrders.length === 0 ? (
                    <div className="font-hand text-base text-[#3d2613]">
                      Nenhuma rota pendente neste turno.
                    </div>
                  ) : (
                    openOrders.map((d) => {
                      const isContract = activeOrder?.id === d.id;
                      return (
                        <div
                          key={d.id}
                          className="flex items-center justify-between gap-2 text-sm font-bold"
                        >
                          <span className={isContract ? 'text-[#781f17]' : 'text-[#2b1b0e]'}>
                            #{d.orderNumber} {d.townName}
                          </span>
                          <span className="text-[#6e380d]">
                            {hud.packedBoxes[d.townId] > 0
                              ? 'Caixa Pronta'
                              : isContract
                              ? 'Contrato Ativo'
                              : 'No Mural'}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
