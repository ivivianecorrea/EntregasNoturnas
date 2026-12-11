import React, { useEffect, useRef, useState } from 'react';
import {
  INGREDIENT_NAMES,
  PLANT_IDS,
  POTION_RECIPES,
} from '../game/alchemy';
import {
  BOARD_SCROLL_CLOSE_MS,
  BOARD_SCROLL_COUNT,
  BOARD_SCROLL_OPEN_MS,
  BOARD_SCROLL_STAGGER_MS,
  computeCascadeScrollsState,
  type CascadeScrollItemState,
  type ParchmentAnimPhase,
} from '../game/parchmentAnim';
import { isNightPeriod } from '../game/timeCycle';
import { computeDeliveryReward } from '../game/townCatalog';
import type {
  HudSnapshot,
  PlantIngredientId,
} from '../game/types';
import { ParchmentScrollFrame } from './ParchmentScrollFrame';

interface CabinStationModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSelectOrder: (orderId: string) => { ok: boolean; message: string } | void;
  onAbandonOrder: () => void;
  onPlantSeed: (seedId: PlantIngredientId) => void;
}

interface BoardScrollsAnimState {
  phase: ParchmentAnimPhase;
  items: CascadeScrollItemState[];
  hadScrolls: boolean;
}

function makeClosedItems(count: number): CascadeScrollItemState[] {
  return Array.from({ length: count }, () => ({ progress: 0, contentVisible: false }));
}

function makeOpenItems(count: number): CascadeScrollItemState[] {
  return Array.from({ length: count }, () => ({ progress: 1, contentVisible: true }));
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
  const backdropPointerDownRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  const isPlaying = hud.mode === 'playing';
  const isOrderBoardOpen = isPlaying && hud.activeStation === 'order_board';
  const isPlantBedOpen = isPlaying && hud.activeStation === 'plant_bed';
  const isNight = isNightPeriod(hud.hourFloat);
  const openOrders = hud.deliveries.filter((d) => !d.delivered);
  const hasOrderBoardScrolls = isNight && openOrders.length > 0;
  const scrollCount = Math.max(BOARD_SCROLL_COUNT, hud.deliveries.length);

  const boardAnimRef = useRef<BoardScrollsAnimState>({
    phase: 'closed',
    items: makeClosedItems(scrollCount),
    hadScrolls: false,
  });

  const [boardAnim, setBoardAnim] = useState<BoardScrollsAnimState>(() => boardAnimRef.current);

  const commitBoardAnim = (next: BoardScrollsAnimState) => {
    boardAnimRef.current = next;
    setBoardAnim(next);
  };

  useEffect(() => {
    if (hud.activeStation !== 'order_board') {
      setConfirmAbandon(false);
      setBoardWarning(null);
      setHoveredOrderId(null);
    }
  }, [hud.activeStation]);

  useEffect(() => {
    setConfirmAbandon(false);
  }, [hud.activeContractOrderId]);

  useEffect(() => {
    const stopRaf = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    if (!isPlaying || isPlantBedOpen) {
      stopRaf();
      if (boardAnimRef.current.phase !== 'closed') {
        commitBoardAnim({
          phase: 'closed',
          items: makeClosedItems(scrollCount),
          hadScrolls: false,
        });
      }
      return stopRaf;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isOrderBoardOpen) {
      const cur = boardAnimRef.current;
      if (cur.phase === 'opening' && rafRef.current !== null) {
        return stopRaf;
      }
      if (cur.phase === 'open') {
        return stopRaf;
      }

      if (!hasOrderBoardScrolls) {
        stopRaf();
        commitBoardAnim({
          phase: 'open',
          items: makeOpenItems(scrollCount),
          hadScrolls: false,
        });
        return stopRaf;
      }

      if (reducedMotion) {
        stopRaf();
        commitBoardAnim({
          phase: 'open',
          items: makeOpenItems(scrollCount),
          hadScrolls: true,
        });
        return stopRaf;
      }

      stopRaf();
      const startProgresses =
        cur.phase === 'closing'
          ? cur.items.map((it) => it.progress)
          : Array.from({ length: scrollCount }, () => 0);
      const startTime = performance.now();
      const initialCascade = computeCascadeScrollsState(
        'opening',
        0,
        scrollCount,
        BOARD_SCROLL_OPEN_MS,
        BOARD_SCROLL_STAGGER_MS,
        BOARD_SCROLL_CLOSE_MS,
        startProgresses
      );
      commitBoardAnim({
        phase: initialCascade.phase,
        items: initialCascade.items,
        hadScrolls: true,
      });

      const tick = (now: number) => {
        const next = computeCascadeScrollsState(
          'opening',
          now - startTime,
          scrollCount,
          BOARD_SCROLL_OPEN_MS,
          BOARD_SCROLL_STAGGER_MS,
          BOARD_SCROLL_CLOSE_MS,
          startProgresses
        );
        commitBoardAnim({
          phase: next.phase,
          items: next.items,
          hadScrolls: true,
        });
        if (next.phase === 'opening') {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(tick);
      return stopRaf;
    }

    // Closing Mural de Pedidos: immediately hide all internal texts and roll all 3 scrolls shut
    const cur = boardAnimRef.current;
    if (cur.phase === 'closed' || (cur.phase === 'closing' && rafRef.current !== null)) {
      return stopRaf;
    }
    if (!cur.hadScrolls || reducedMotion) {
      stopRaf();
      commitBoardAnim({
        phase: 'closed',
        items: makeClosedItems(scrollCount),
        hadScrolls: false,
      });
      return stopRaf;
    }

    stopRaf();
    const startProgresses = cur.items.map((it) => it.progress);
    const startTime = performance.now();
    commitBoardAnim({
      phase: 'closing',
      items: startProgresses.map((p) => ({ progress: p, contentVisible: false })),
      hadScrolls: true,
    });

    const tick = (now: number) => {
      const next = computeCascadeScrollsState(
        'closing',
        now - startTime,
        scrollCount,
        BOARD_SCROLL_OPEN_MS,
        BOARD_SCROLL_STAGGER_MS,
        BOARD_SCROLL_CLOSE_MS,
        startProgresses
      );
      commitBoardAnim({
        phase: next.phase,
        items: next.items,
        hadScrolls: next.phase !== 'closed',
      });
      if (next.phase === 'closing') {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return stopRaf;
  }, [hasOrderBoardScrolls, isOrderBoardOpen, isPlantBedOpen, isPlaying, scrollCount]);

  if (!isPlaying) return null;

  const isTouch = hud.activeControlMode === 'touch';

  const activeContract = hud.activeContractOrderId
    ? openOrders.find((d) => d.id === hud.activeContractOrderId) ?? null
    : null;

  // 1. MURAL DE PEDIDOS — Quadro de madeira escura com 3 pergaminhos com abertura/fechamento em rolo
  if (isOrderBoardOpen || boardAnim.phase !== 'closed') {
    const isClosing = boardAnim.phase === 'closing';
    const handlePickOrder = (orderId: string) => {
      if (isClosing) return;
      const res = onSelectOrder(orderId);
      if (res && !res.ok) {
        setBoardWarning(res.message);
      } else {
        setBoardWarning(null);
      }
    };

    return (
      <div
        className={`fixed inset-0 z-30 flex items-center justify-center p-4 transition-colors duration-200 ${
          isClosing ? 'pointer-events-none bg-black/35' : 'bg-black/75'
        }`}
        onPointerDown={(e) => {
          if (isClosing) return;
          backdropPointerDownRef.current = e.target === e.currentTarget;
        }}
        onClick={(e) => {
          if (isClosing) return;
          if (e.target === e.currentTarget && backdropPointerDownRef.current) {
            onClose();
          }
          backdropPointerDownRef.current = false;
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mural-title"
          onClick={(e) => e.stopPropagation()}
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
              disabled={isClosing}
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

          {!isNight && !isClosing ? (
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
          ) : openOrders.length === 0 && !isClosing ? (
            <div className="ps1-wood-box mt-5 p-6 text-center text-lg font-bold text-white">
              Todos os pedidos deste turno foram entregues. Descanse na cama até amanhã.
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 items-stretch gap-4 md:grid-cols-3">
              {hud.deliveries.map((order, idx) => {
                const itemAnim = boardAnim.items[idx] ?? {
                  progress: 1,
                  contentVisible: true,
                };
                const isSelected = activeContract?.id === order.id;
                const isHovered =
                  !isClosing &&
                  itemAnim.contentVisible &&
                  hoveredOrderId === order.id &&
                  !order.delivered;
                const reward = computeDeliveryReward(order, hud.upgrades);
                const packedCount = hud.packedBoxes[order.townId];
                const looseCount = hud.craftedPotions[order.potionId];
                const [ingA, ingB] = POTION_RECIPES[order.potionId];

                return (
                  <div
                    key={order.id}
                    onClick={
                      !isClosing && itemAnim.contentVisible && !isSelected && !order.delivered
                        ? () => handlePickOrder(order.id)
                        : undefined
                    }
                    onMouseEnter={() => {
                      if (!isClosing && itemAnim.contentVisible) setHoveredOrderId(order.id);
                    }}
                    onMouseLeave={() =>
                      setHoveredOrderId((prev) => (prev === order.id ? null : prev))
                    }
                    className={`group flex h-full w-full flex-col bg-transparent p-0 text-center ${
                      order.delivered
                        ? 'cursor-not-allowed opacity-70'
                        : isSelected || !itemAnim.contentVisible || isClosing
                        ? ''
                        : 'cursor-pointer'
                    }`}
                  >
                    <ParchmentScrollFrame
                      pxWidth={150}
                      pinVariant="wax_seal"
                      highlight={isSelected ? 'selected' : isHovered ? 'hover' : 'none'}
                      openProgress={itemAnim.progress}
                      contentVisible={itemAnim.contentVisible}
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
                        {order.delivered ? (
                          <span className="inline-block border border-[#1f1208]/50 bg-[#1f1208]/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#1f1208]">
                            [Entregue]
                          </span>
                        ) : isSelected ? (
                          !confirmAbandon ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmAbandon(true);
                              }}
                              className="inline-block cursor-pointer border border-[#5e1c14] bg-[#d68c74] px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:border-[#3b0f0a] hover:bg-[#e09d87]"
                            >
                              Desistir do Pedido
                            </button>
                          ) : (
                            <div className="flex flex-wrap items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onAbandonOrder();
                                  setConfirmAbandon(false);
                                  setBoardWarning(null);
                                }}
                                className="cursor-pointer border border-[#5e1c14] bg-[#d68c74] px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:bg-[#e09d87]"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmAbandon(false);
                                }}
                                className="cursor-pointer border border-[#1f1208]/70 bg-[#d8b878]/85 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:bg-[#e3b95c]"
                              >
                                Manter
                              </button>
                            </div>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePickOrder(order.id);
                            }}
                            className="inline-block cursor-pointer border border-[#1f1208]/70 bg-[#d8b878]/70 px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#1f1208] group-hover:border-[#1f1208] group-hover:bg-[#e3b95c] hover:border-[#1f1208] hover:bg-[#e3b95c]"
                          >
                            Aceitar Contrato
                          </button>
                        )}
                      </div>
                    </ParchmentScrollFrame>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. PLANTIO NO CANTEIRO
  if (isPlantBedOpen) {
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
