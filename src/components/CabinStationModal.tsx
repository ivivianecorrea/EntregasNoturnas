import React, { useEffect, useRef, useState } from 'react';
import {
  INGREDIENT_NAMES,
  PLANT_IDS,
  POTION_RECIPES,
} from '../game/alchemy';
import {
  computeSingleScrollState,
  LIST_SCROLL_CLOSE_MS,
  LIST_SCROLL_OPEN_MS,
  type ParchmentAnimPhase,
} from '../game/parchmentAnim';
import { computeDeliveryReward } from '../game/townCatalog';
import type {
  DeliveryOrder,
  HudSnapshot,
  PlantIngredientId,
} from '../game/types';
import { ParchmentScrollFrame } from './ParchmentScrollFrame';

interface CabinStationModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSelectOrder: (orderId: string) => { ok: boolean; message: string } | void;
  onAbandonOrder: (orderId?: string) => void;
  onPlantSeed: (seedId: PlantIngredientId) => void;
}

interface SingleScrollAnimState {
  phase: ParchmentAnimPhase;
  progress: number;
  contentVisible: boolean;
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
  const backdropPointerDownRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastViewedOrderRef = useRef<DeliveryOrder | null>(null);

  const isPlaying = hud.mode === 'playing';
  const isOrderBoardOpen =
    isPlaying && hud.activeStation === 'order_board' && hud.activeOrderBoardOrderId !== null;
  const isPlantBedOpen = isPlaying && hud.activeStation === 'plant_bed';

  const currentInspectedOrder = hud.activeOrderBoardOrderId
    ? hud.deliveries.find((d) => d.id === hud.activeOrderBoardOrderId) ?? null
    : null;
  if (isOrderBoardOpen && currentInspectedOrder) {
    lastViewedOrderRef.current = currentInspectedOrder;
  }

  const scrollAnimRef = useRef<SingleScrollAnimState>({
    phase: 'closed',
    progress: 0,
    contentVisible: false,
  });
  const [scrollAnim, setScrollAnim] = useState<SingleScrollAnimState>(() => scrollAnimRef.current);

  const commitScrollAnim = (next: SingleScrollAnimState) => {
    scrollAnimRef.current = next;
    setScrollAnim(next);
  };

  useEffect(() => {
    if (hud.activeStation !== 'order_board') {
      setConfirmAbandon(false);
      setBoardWarning(null);
    }
  }, [hud.activeStation]);

  useEffect(() => {
    setConfirmAbandon(false);
  }, [hud.activeContractOrderIds, hud.activeOrderBoardOrderId]);

  useEffect(() => {
    const stopRaf = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    if (!isPlaying || isPlantBedOpen) {
      stopRaf();
      if (scrollAnimRef.current.phase !== 'closed') {
        commitScrollAnim({ phase: 'closed', progress: 0, contentVisible: false });
      }
      lastViewedOrderRef.current = null;
      return stopRaf;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isOrderBoardOpen) {
      const cur = scrollAnimRef.current;
      if ((cur.phase === 'opening' && rafRef.current !== null) || cur.phase === 'open') {
        return stopRaf;
      }
      if (reducedMotion) {
        stopRaf();
        commitScrollAnim({ phase: 'open', progress: 1, contentVisible: true });
        return stopRaf;
      }

      stopRaf();
      const startProgress = cur.phase === 'closing' ? cur.progress : 0;
      const startTime = performance.now();
      const initial = computeSingleScrollState(
        'opening',
        0,
        LIST_SCROLL_OPEN_MS,
        LIST_SCROLL_CLOSE_MS,
        startProgress
      );
      commitScrollAnim(initial);

      const tick = (now: number) => {
        const next = computeSingleScrollState(
          'opening',
          now - startTime,
          LIST_SCROLL_OPEN_MS,
          LIST_SCROLL_CLOSE_MS,
          startProgress
        );
        commitScrollAnim(next);
        if (next.phase === 'opening') {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(tick);
      return stopRaf;
    }

    // Closing single parchment scroll: hide text immediately and roll shut cleanly
    const cur = scrollAnimRef.current;
    if (cur.phase === 'closed' || (cur.phase === 'closing' && rafRef.current !== null)) {
      return stopRaf;
    }
    if (reducedMotion) {
      stopRaf();
      commitScrollAnim({ phase: 'closed', progress: 0, contentVisible: false });
      lastViewedOrderRef.current = null;
      return stopRaf;
    }

    stopRaf();
    const startProgress = cur.progress;
    const startTime = performance.now();
    commitScrollAnim({
      phase: 'closing',
      progress: startProgress,
      contentVisible: false,
    });

    const tick = (now: number) => {
      const next = computeSingleScrollState(
        'closing',
        now - startTime,
        LIST_SCROLL_OPEN_MS,
        LIST_SCROLL_CLOSE_MS,
        startProgress
      );
      commitScrollAnim(next);
      if (next.phase === 'closing') {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        lastViewedOrderRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return stopRaf;
  }, [isOrderBoardOpen, isPlantBedOpen, isPlaying]);

  if (!isPlaying) return null;

  const isTouch = hud.activeControlMode === 'touch';

  // 1. LEITURA INDIVIDUAL DE PERGAMINHO DO MURAL 3D (sem menu intermediário)
  const displayOrder = currentInspectedOrder ?? lastViewedOrderRef.current;
  if ((isOrderBoardOpen || scrollAnim.phase !== 'closed') && displayOrder) {
    const isClosing = scrollAnim.phase === 'closing';
    const activeIds =
      hud.activeContractOrderIds && hud.activeContractOrderIds.length > 0
        ? hud.activeContractOrderIds
        : hud.activeContractOrderId
        ? [hud.activeContractOrderId]
        : [];
    const maxContracts = hud.upgrades.dragonflyDualCargo ? 2 : 1;
    const isSelected = activeIds.includes(displayOrder.id) && !displayOrder.delivered;
    const reward = computeDeliveryReward(displayOrder, hud.upgrades);
    const carriedForThisOrder =
      hud.carriedParcels?.find((p) => p.orderId === displayOrder.id) ?? null;
    const packedCount = hud.packedBoxes[displayOrder.townId];
    const looseCount = hud.craftedPotions[displayOrder.potionId];
    const [ingA, ingB] = POTION_RECIPES[displayOrder.potionId];

    const handlePickOrder = () => {
      if (isClosing) return;
      const res = onSelectOrder(displayOrder.id);
      if (res && !res.ok) {
        setBoardWarning(res.message);
      } else {
        setBoardWarning(null);
      }
    };

    return (
      <div
        className={`fixed inset-0 z-30 flex items-center justify-center p-4 transition-colors duration-250 ${
          isClosing ? 'pointer-events-none bg-transparent' : 'bg-black/45'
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
          aria-labelledby="order-scroll-title"
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[400px]"
        >
          <ParchmentScrollFrame
            pxWidth={180}
            pinVariant="wax_seal"
            highlight={isSelected ? 'selected' : 'none'}
            openProgress={scrollAnim.progress}
            contentVisible={scrollAnim.contentVisible}
            className="flex w-full flex-col"
            contentClassName="font-pixel flex flex-col justify-between px-[14%] pb-14 pt-16 text-center text-[#1f1208] [text-shadow:none]"
          >
            <div>
              <div className="border-b border-[#4a2b14]/45 pb-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#1f1208]">
                  Pedido #{displayOrder.orderNumber}
                  {isSelected ? ' · Contrato Ativo' : ''}
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-[#4a2b14]">
                  Carga: {activeIds.length}/{maxContracts}{' '}
                  {hud.upgrades.dragonflyDualCargo ? '(Traseira da Libélula)' : ''}
                </div>
                <h2
                  id="order-scroll-title"
                  className={`mt-1 text-xl font-bold leading-snug text-[#1f1208] ${
                    displayOrder.delivered ? 'line-through' : ''
                  }`}
                >
                  {displayOrder.townName}
                </h2>
                {displayOrder.houseLabel && (
                  <div className="mt-0.5 text-xs font-bold text-[#4a2b14]">
                    Ponto: {displayOrder.houseLabel}
                  </div>
                )}
                <div className="mt-0.5 text-sm text-[#1f1208]">
                  Cliente: {displayOrder.recipient}
                </div>
              </div>

              <div className="mt-3.5 space-y-2.5 text-[#1f1208]">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-[#1f1208]/80">
                    Poção Solicitada
                  </div>
                  <div
                    className={`text-lg font-bold ${
                      displayOrder.delivered ? 'line-through' : ''
                    }`}
                  >
                    {displayOrder.potionName}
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
                  <div className="text-xs text-[#1f1208]">({displayOrder.tag})</div>
                </div>
              </div>

              {boardWarning && (
                <div
                  role="alert"
                  className="mt-3 border border-[#5e1c14] bg-[#d68c74]/55 px-2.5 py-1.5 text-xs font-bold text-[#1f1208]"
                >
                  {boardWarning}
                </div>
              )}
            </div>

            <div className="mt-4 border-t border-[#4a2b14]/45 pt-3 text-sm font-bold text-[#1f1208]">
              {(carriedForThisOrder || (!hud.carriedParcels?.length && packedCount > 0) || looseCount > 0) &&
                !displayOrder.delivered && (
                <div className="mb-2 text-xs font-bold text-[#1f1208]">
                  {carriedForThisOrder
                    ? `Caixa lacrada (${carriedForThisOrder.slot === 'rack' ? 'Traseira' : 'Em Mãos'})`
                    : !hud.carriedParcels?.length && packedCount > 0
                    ? `Caixa lacrada (${packedCount}x)`
                    : `Poção pronta (${looseCount}x)`}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2">
                {displayOrder.delivered ? (
                  <span className="inline-block border border-[#1f1208]/50 bg-[#1f1208]/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208]">
                    [Entregue]
                  </span>
                ) : isSelected ? (
                  !confirmAbandon ? (
                    <button
                      type="button"
                      onClick={() => setConfirmAbandon(true)}
                      className="cursor-pointer border border-[#5e1c14] bg-[#d68c74] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:border-[#3b0f0a] hover:bg-[#e09d87]"
                    >
                      Desistir do Pedido
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onAbandonOrder(displayOrder.id);
                          setConfirmAbandon(false);
                          setBoardWarning(null);
                        }}
                        className="cursor-pointer border border-[#5e1c14] bg-[#d68c74] px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:bg-[#e09d87]"
                      >
                        Confirmar Desistência
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAbandon(false)}
                        className="cursor-pointer border border-[#1f1208]/70 bg-[#d8b878]/85 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:bg-[#e3b95c]"
                      >
                        Manter
                      </button>
                    </>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={handlePickOrder}
                    className="cursor-pointer border border-[#1f1208]/80 bg-[#d8b878]/85 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:border-[#1f1208] hover:bg-[#e3b95c]"
                  >
                    Aceitar Pedido
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  disabled={isClosing}
                  className="cursor-pointer border border-[#1f1208]/60 bg-[#e6d1a4]/85 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#1f1208] hover:bg-[#f0dfb9]"
                >
                  {isTouch ? 'Fechar' : 'Fechar [ESC]'}
                </button>
              </div>
            </div>
          </ParchmentScrollFrame>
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
