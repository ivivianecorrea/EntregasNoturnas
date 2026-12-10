import React, { useEffect, useState } from 'react';
import {
  getPackedBoxLabel,
  INGREDIENT_NAMES,
  PLANT_IDS,
  POTION_NAMES,
  POTION_RECIPES,
} from '../game/alchemy';
import { isNightPeriod } from '../game/timeCycle';
import { computeDeliveryReward } from '../game/townCatalog';
import type {
  HudSnapshot,
  PlantIngredientId,
} from '../game/types';
import { ParchmentScrollFrame } from './ParchmentScrollFrame';
import { PixelPotionIcon } from './PixelPotionIcon';

interface CabinStationModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSelectOrder: (orderId: string) => { ok: boolean; message: string } | void;
  onAbandonOrder: () => void;
  onPlantSeed: (seedId: PlantIngredientId) => void;
}

export const CabinStationModal: React.FC<CabinStationModalProps> = ({
  hud,
  onClose,
  onSelectOrder,
  onAbandonOrder,
  onPlantSeed,
}) => {
  const [boardWarning, setBoardWarning] = useState<string | null>(null);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [hoveredOrderId, setHoveredOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (hud.activeStation !== 'order_board') {
      setConfirmAbandon(false);
      setBoardWarning(null);
    }
  }, [hud.activeStation]);

  useEffect(() => {
    setConfirmAbandon(false);
  }, [hud.activeContractOrderId]);

  if (hud.activeStation === 'none') return null;

  const isTouch = hud.activeControlMode === 'touch';

  const totalPackedBoxes = (Object.values(hud.packedBoxes) as number[]).reduce(
    (a, b) => a + b,
    0
  );
  const openOrders = hud.deliveries.filter((d) => !d.delivered);
  const activeContract = hud.activeContractOrderId
    ? openOrders.find((d) => d.id === hud.activeContractOrderId) ?? null
    : null;

  // 1. MURAL DE PEDIDOS — Quadro de madeira escura com destaque do contrato ativo, botão [DESISTIR DO PEDIDO] e pedidos noturnos
  if (hud.activeStation === 'order_board') {
    const isNight = isNightPeriod(hud.hourFloat);
    const handlePickOrder = (orderId: string) => {
      const res = onSelectOrder(orderId);
      if (res && !res.ok) {
        setBoardWarning(res.message);
      } else {
        setBoardWarning(null);
      }
    };

    const activeReward = activeContract
      ? computeDeliveryReward(activeContract, hud.upgrades)
      : null;
    const activePackedCount = activeContract ? hud.packedBoxes[activeContract.townId] : 0;
    const activeLooseCount = activeContract ? hud.craftedPotions[activeContract.potionId] : 0;

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mural-title"
          className="ps1-wood-panel font-pixel max-h-[94vh] w-full max-w-5xl overflow-y-auto touch-pan-y p-6 sm:p-7"
        >
          <div className="ps1-wood-divider flex flex-wrap items-start justify-between gap-4 border-b-2 pb-3">
            <div className="flex-1 text-center sm:text-left">
              <h2
                id="mural-title"
                className="text-2xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000] sm:text-3xl"
              >
                MURAL DE PEDIDOS
              </h2>
              <p className="mt-1 text-base text-white [text-shadow:2px_2px_0px_#000000]">
                Dia {hud.day} · {hud.phase} ·{' '}
                {isNight ? 'Escolha 1 contrato por viagem' : 'Entregas disponíveis apenas à noite'}
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#ffd966] [text-shadow:2px_2px_0px_#000000]">
                Caixas Entregues: {hud.completedDeliveriesCount}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="ps1-wood-btn shrink-0 cursor-pointer whitespace-nowrap px-4 py-2 text-base font-bold"
            >
              {isTouch ? 'Fechar' : 'Fechar [E / Esc]'}
            </button>
          </div>

          {boardWarning && (
            <div
              role="alert"
              className="ps1-wood-box mt-4 border-white px-4 py-3 text-base font-bold text-white"
            >
              &gt; {boardWarning}
            </div>
          )}

          {activeContract && activeReward && (
            <div className="ps1-wood-box mt-4 flex flex-wrap items-center justify-between gap-4 border-2 !border-[#ffd966] p-4 shadow-[inset_0_0_0_2px_#7a5118]">
              <div className="min-w-0 flex-1 text-left">
                <div className="text-xs font-bold uppercase tracking-wider text-[#ffd966] [text-shadow:2px_2px_0px_#000000]">
                  Contrato Ativo em Destaque · Pedido #{activeContract.orderNumber}
                </div>
                <div className="mt-1 text-lg font-bold text-white [text-shadow:2px_2px_0px_#000000]">
                  {activeContract.townName} — {activeContract.potionName}
                </div>
                <div className="mt-0.5 text-sm text-white [text-shadow:2px_2px_0px_#000000]">
                  Destinatário: {activeContract.recipient} · {activeReward.coins} moedas de casca (
                  {activeContract.tag})
                </div>
                <div className="mt-1.5 text-sm font-bold text-white [text-shadow:2px_2px_0px_#000000]">
                  {!isNight
                    ? 'Aguardando o anoitecer para poder concluir a entrega nas cidades.'
                    : activePackedCount > 0
                    ? `Caixa lacrada (${activePackedCount}x) — entregue em ${activeContract.townName}!`
                    : activeLooseCount > 0
                    ? `Poção pronta (${activeLooseCount}x) — embale na Bancada da cabana.`
                    : 'Prepare os 2 ingredientes no Caldeirão e embale na Bancada.'}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {!confirmAbandon ? (
                  <button
                    type="button"
                    onClick={() => setConfirmAbandon(true)}
                    className="ps1-wood-btn font-pixel cursor-pointer whitespace-nowrap px-4 py-2 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
                  >
                    [DESISTIR DO PEDIDO]
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-white [text-shadow:2px_2px_0px_#000000]">
                      Confirmar desistência?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onAbandonOrder();
                        setConfirmAbandon(false);
                        setBoardWarning(null);
                      }}
                      className="ps1-wood-btn-selected font-pixel cursor-pointer whitespace-nowrap px-3.5 py-2 text-sm font-bold text-white [text-shadow:2px_2px_0px_#000000]"
                    >
                      [CONFIRMAR]
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAbandon(false)}
                      className="ps1-wood-btn font-pixel cursor-pointer whitespace-nowrap px-3.5 py-2 text-sm font-bold text-white [text-shadow:2px_2px_0px_#000000]"
                    >
                      [MANTER]
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {!isNight ? (
            <div className="ps1-wood-box mt-5 p-6 text-center text-white [text-shadow:2px_2px_0px_#000000]">
              <div className="text-lg font-bold">
                Nenhum pedido disponível durante o dia. Volte ao anoitecer.
              </div>
              <p className="mt-2 text-sm text-white/90">
                {activeContract
                  ? 'Seu contrato atual segue ativo e aguarda o anoitecer para entrega. Use o dia para coletar ingredientes ou descansar na cama.'
                  : 'Use o dia para coletar ingredientes na floresta, cuidar dos canteiros e preparar suprimentos. Descanse na cama para avançar ao anoitecer.'}
              </p>
            </div>
          ) : openOrders.length === 0 ? (
            <div className="ps1-wood-box mt-5 p-6 text-center text-lg font-bold text-white">
              Todos os pedidos deste turno foram entregues. Descanse na cama até amanhã.
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 items-stretch gap-4 md:grid-cols-3">
              {hud.deliveries.map((order) => {
                const isSelected = activeContract?.id === order.id;
                const isHovered = hoveredOrderId === order.id && !order.delivered;
                const reward = computeDeliveryReward(order, hud.upgrades);
                const packedCount = hud.packedBoxes[order.townId];
                const looseCount = hud.craftedPotions[order.potionId];
                const [ingA, ingB] = POTION_RECIPES[order.potionId];

                return (
                  <button
                    key={order.id}
                    type="button"
                    disabled={order.delivered}
                    onClick={() => handlePickOrder(order.id)}
                    onMouseEnter={() => setHoveredOrderId(order.id)}
                    onMouseLeave={() => setHoveredOrderId((prev) => (prev === order.id ? null : prev))}
                    onFocus={() => setHoveredOrderId(order.id)}
                    onBlur={() => setHoveredOrderId((prev) => (prev === order.id ? null : prev))}
                    className={`group flex h-full w-full flex-col bg-transparent p-0 text-center focus:outline-none ${
                      order.delivered ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                    }`}
                  >
                    <ParchmentScrollFrame
                      pxWidth={150}
                      pinVariant="wax_seal"
                      highlight={isSelected ? 'selected' : isHovered ? 'hover' : 'none'}
                      className="flex h-full w-full flex-1 flex-col"
                      contentClassName="font-pixel flex h-full flex-1 flex-col justify-between px-[14%] pb-12 pt-14 text-center text-[#1f1208] [text-shadow:none]"
                    >
                      <div>
                        <div className="border-b border-[#4a2b14]/45 pb-2">
                          <div className="text-xs font-bold uppercase tracking-wider text-[#1f1208]">
                            Pedido #{order.orderNumber}
                            {isSelected ? ' · Ativo' : ''}
                          </div>
                          <h3
                            className={`mt-1 text-lg font-bold leading-snug text-[#1f1208] ${
                              order.delivered ? 'line-through' : ''
                            }`}
                          >
                            {order.townName}
                          </h3>
                          <div className="mt-0.5 text-sm text-[#1f1208]">
                            Para: {order.recipient}
                          </div>
                        </div>

                        <div className="mt-3 space-y-2 text-[#1f1208]">
                          <div>
                            <div className="text-xs font-bold uppercase tracking-wide text-[#1f1208]/80">
                              Poção Pedida
                            </div>
                            <div
                              className={`text-base font-bold ${
                                order.delivered ? 'line-through' : ''
                              }`}
                            >
                              {order.potionName}
                            </div>
                          </div>

                          <div>
                            <div className="text-xs font-bold uppercase tracking-wide text-[#1f1208]/80">
                              Ingredientes
                            </div>
                            <div className="mt-0.5 text-sm leading-snug text-[#1f1208]">
                              1x {INGREDIENT_NAMES[ingA]}
                              <br />
                              1x {INGREDIENT_NAMES[ingB]}
                            </div>
                          </div>

                          <div>
                            <div className="text-xs font-bold uppercase tracking-wide text-[#1f1208]/80">
                              Recompensa
                            </div>
                            <div className="text-base font-bold text-[#1f1208]">
                              {reward.coins} moedas de casca
                            </div>
                            <div className="text-xs text-[#1f1208]">({order.tag})</div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 border-t border-[#4a2b14]/45 pt-2.5 text-sm font-bold text-[#1f1208]">
                        {(packedCount > 0 || looseCount > 0) && !order.delivered && (
                          <div className="mb-1 text-xs font-bold text-[#1f1208]">
                            {packedCount > 0
                              ? `Caixa lacrada (${packedCount}x)`
                              : `Poção pronta (${looseCount}x)`}
                          </div>
                        )}
                        <div
                          className={`inline-block border px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#1f1208] ${
                            order.delivered
                              ? 'border-[#1f1208]/50 bg-[#1f1208]/10'
                              : isSelected
                              ? 'border-[#1f1208] bg-[#e3b95c] underline decoration-2 underline-offset-4'
                              : 'border-[#1f1208]/70 bg-[#d8b878]/70 group-hover:border-[#1f1208] group-hover:bg-[#e3b95c]'
                          }`}
                        >
                          {order.delivered
                            ? '[Entregue]'
                            : isSelected
                            ? '> Contrato Ativo'
                            : 'Aceitar Contrato'}
                        </div>
                      </div>
                    </ParchmentScrollFrame>
                  </button>
                );
              })}
            </div>
          )}

          <p className="ps1-wood-divider mt-5 border-t-2 pt-3 text-center text-base text-white [text-shadow:2px_2px_0px_#000000]">
            {isNight
              ? 'Aceite 1 pedido por vez, misture no Caldeirão 3D com um Frasco Vazio e lacre na Caixa da Bancada.'
              : 'As entregas noturnas abrem no Mural ao anoitecer — descanse na cama quando estiver pronto.'}
          </p>
        </div>
      </div>
    );
  }

  // 2. PLANTIO NO CANTEIRO
  if (hud.activeStation === 'plant_bed') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="plant-bed-title"
          className="ps1-wood-panel w-full max-w-md p-6 sm:p-7"
        >
          <div className="flex items-start justify-between gap-4 border-b-2 ps1-wood-divider pb-3">
            <div>
              <h2 id="plant-bed-title" className="text-2xl font-bold text-white">
                Plantar no Canteiro
              </h2>
              <p className="mt-1 text-base text-white">
                Escolha uma muda e depois regue com o Regador da porta.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="ps1-wood-btn shrink-0 cursor-pointer whitespace-nowrap px-4 py-2 text-base font-bold"
            >
              Fechar
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {PLANT_IDS.map((pid) => {
              const count = hud.seeds[pid];
              return (
                <button
                  key={pid}
                  type="button"
                  disabled={count <= 0}
                  onClick={() => onPlantSeed(pid)}
                  className="ps1-wood-btn flex cursor-pointer items-center justify-between p-4 text-left"
                >
                  <div>
                    <div className="text-lg font-bold text-white">
                      {count > 0 ? '> ' : ''}Muda de {INGREDIENT_NAMES[pid]}
                    </div>
                    <div className="text-base text-white">
                      2 dias se regar (3 dias sem regar)
                    </div>
                  </div>
                  <span className="text-lg font-bold text-white">x{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
