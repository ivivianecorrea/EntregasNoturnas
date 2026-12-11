import React, { useEffect, useRef, useState } from 'react';
import { getPackedBoxLabel, POTION_NAMES } from '../game/alchemy';
import {
  computeSingleScrollState,
  LIST_SCROLL_CLOSE_MS,
  LIST_SCROLL_OPEN_MS,
  type ParchmentAnimPhase,
} from '../game/parchmentAnim';
import { isNightPeriod } from '../game/timeCycle';
import { computeDeliveryReward } from '../game/townCatalog';
import type { HudSnapshot, PotionId } from '../game/types';
import { ParchmentScrollFrame } from './ParchmentScrollFrame';
import { TornPaperMap } from './TornPaperMap';

interface RetroOverlayModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onToggleCarryBox: () => void;
}

interface ListScrollAnimState {
  phase: ParchmentAnimPhase;
  progress: number;
  contentVisible: boolean;
}

export const RetroOverlayModal: React.FC<RetroOverlayModalProps> = ({
  hud,
  onClose,
  onToggleCarryBox,
}) => {
  const backdropPointerDownRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const animRef = useRef<ListScrollAnimState>({
    phase: 'closed',
    progress: 0,
    contentVisible: false,
  });

  const isPlaying = hud.mode === 'playing';
  const isListOpen = isPlaying && hud.activeOverlay === 'list';
  const isMapOpen = isPlaying && hud.activeOverlay === 'map';

  const [scrollAnim, setScrollAnim] = useState<ListScrollAnimState>({
    phase: 'closed',
    progress: 0,
    contentVisible: false,
  });

  const commitAnim = (next: ListScrollAnimState) => {
    animRef.current = next;
    setScrollAnim(next);
  };

  useEffect(() => {
    const stopRaf = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    if (isMapOpen || !isPlaying) {
      stopRaf();
      if (animRef.current.phase !== 'closed') {
        commitAnim({ phase: 'closed', progress: 0, contentVisible: false });
      }
      return stopRaf;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isListOpen) {
      const cur = animRef.current;
      if ((cur.phase === 'opening' && rafRef.current !== null) || cur.phase === 'open') {
        return stopRaf;
      }
      if (reducedMotion) {
        stopRaf();
        commitAnim({ phase: 'open', progress: 1, contentVisible: true });
        return stopRaf;
      }

      stopRaf();
      const startProgress = cur.phase === 'closing' ? cur.progress : 0;
      const startTime = performance.now();
      commitAnim({ phase: 'opening', progress: startProgress, contentVisible: false });

      const tick = (now: number) => {
        const next = computeSingleScrollState(
          'opening',
          now - startTime,
          LIST_SCROLL_OPEN_MS,
          LIST_SCROLL_CLOSE_MS,
          startProgress
        );
        commitAnim(next);
        if (next.phase === 'opening') {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(tick);
      return stopRaf;
    }

    // Closing: immediately hide internal text and animate rolls converging to center
    const cur = animRef.current;
    if (cur.phase === 'closed' || (cur.phase === 'closing' && rafRef.current !== null)) {
      return stopRaf;
    }
    if (reducedMotion) {
      stopRaf();
      commitAnim({ phase: 'closed', progress: 0, contentVisible: false });
      return stopRaf;
    }

    stopRaf();
    const startProgress = cur.progress;
    const startTime = performance.now();
    commitAnim({ phase: 'closing', progress: startProgress, contentVisible: false });

    const tick = (now: number) => {
      const next = computeSingleScrollState(
        'closing',
        now - startTime,
        LIST_SCROLL_OPEN_MS,
        LIST_SCROLL_CLOSE_MS,
        startProgress
      );
      commitAnim(next);
      if (next.phase === 'closing') {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return stopRaf;
  }, [isListOpen, isMapOpen, isPlaying]);

  if (!isPlaying) return null;

  // 2. MAPA DA FLORESTA — Folha solta de papel rasgado à mão, envelhecido e amassado
  if (isMapOpen) {
    return <TornPaperMap hud={hud} onClose={onClose} />;
  }

  if (scrollAnim.phase === 'closed') return null;

  const isTouch = hud.activeControlMode === 'touch';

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
  const completedOrders = hud.deliveries.filter((d) => d.delivered);

  const isNight = isNightPeriod(hud.hourFloat);
  const reward = activeOrder ? computeDeliveryReward(activeOrder, hud.upgrades) : null;
  const activeLoose = activeOrder ? hud.craftedPotions[activeOrder.potionId] : 0;
  const activePacked = activeOrder ? hud.packedBoxes[activeOrder.townId] : 0;
  const isClosing = scrollAnim.phase === 'closing';

  // 1. LISTA DE ENTREGAS — Pergaminho vertical em pixel art com animação de desenrolar/enrolar
  return (
    <div
      className={`fixed inset-0 z-30 flex items-start justify-center overflow-y-auto touch-pan-y p-4 sm:items-center transition-colors duration-200 ${
        isClosing
          ? 'pointer-events-none bg-black/15'
          : 'cursor-pointer bg-black/45'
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
        className="my-auto w-full max-w-2xl cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        <ParchmentScrollFrame
          role="dialog"
          ariaLabelledBy="retro-list-title"
          openProgress={scrollAnim.progress}
          contentVisible={scrollAnim.contentVisible}
          className="mx-auto w-full"
          contentClassName="px-[13%] pb-12 pt-12 text-center text-[#1f1208] sm:px-[14%] sm:pb-16 sm:pt-16"
        >
          <div className="border-b-2 border-[#4a2b14]/45 pb-3">
            <h2
              id="retro-list-title"
              className="font-map-title text-2xl font-bold text-[#1f1208] sm:text-3xl"
            >
              Carta de Entregas
            </h2>
            <p className="font-map-hand mt-1 text-base text-[#1f1208]">
              Dia {hud.day} · Poções soltas na bolsa: {totalLoosePotions}
            </p>
          </div>

          {/* Parte superior útil do pergaminho: apenas o pedido ativo atual ou vazio */}
          {activeOrder && reward ? (
            <div className="font-map-hand mt-3.5 border border-[#5c3a1d]/60 bg-[#f6ead0]/45 p-5 text-center text-[#1f1208]">
              <div className="font-map-title text-sm font-bold uppercase tracking-wider text-[#1f1208]">
                Contrato Ativo · Nº {activeOrder.orderNumber} · {reward.coins} moedas
              </div>

              <h3 className="font-map-title mt-2 text-2xl font-bold text-[#1f1208]">
                Destino: {activeOrder.townName}
              </h3>

              <div className="mt-3 space-y-1.5 text-lg leading-relaxed text-[#1f1208]">
                <div>
                  <span className="font-bold">Destinatário:</span> {activeOrder.recipient}
                </div>
                <div>
                  <span className="font-bold">Poção Pedida:</span> {activeOrder.potionName}{' '}
                  <span className="italic">({activeOrder.recipeLabel})</span>
                </div>
                <div className="text-base italic">({activeOrder.tag})</div>
              </div>

              <div className="mt-4 border-t border-[#5c3a1d]/40 pt-3 text-base font-bold text-[#1f1208]">
                {!isNight
                  ? 'Aguardando o anoitecer para concluir a entrega nas cidades.'
                  : activePacked > 0
                  ? `Encomenda lacrada: ${getPackedBoxLabel(activeOrder.townName)} (${activePacked}x)`
                  : activeLoose > 0
                  ? `Poção preparada (${activeLoose}x) — embale na Bancada da cabana`
                  : 'Prepare os ingredientes no Caldeirão da cabana'}
              </div>
            </div>
          ) : (
            <div className="font-map-hand mt-3.5 border border-[#5c3a1d]/50 bg-[#f6ead0]/35 p-6 text-center text-[#1f1208]">
              <p className="font-map-title text-lg font-bold text-[#1f1208]">
                Nenhum pedido selecionado no momento.
              </p>
              <p className="mt-2 text-base text-[#1f1208]">
                {!isNight
                  ? 'Nenhum pedido disponível durante o dia. Volte ao anoitecer.'
                  : openOrders.length > 0
                  ? 'Consulte o Mural de Pedidos na cabana para aceitar um contrato.'
                  : 'Todas as entregas deste dia foram carimbadas. Descanse na cabana.'}
              </p>
            </div>
          )}

          {/* Seção inferior: Pedidos Concluídos riscados em tinta e com carimbo */}
          {completedOrders.length > 0 && (
            <div className="mt-5 border-t-2 border-[#4a2b14]/45 pt-4 text-center">
              <h3 className="font-map-title text-base font-bold uppercase tracking-wider text-[#1f1208]">
                Pedidos Concluídos ({completedOrders.length})
              </h3>
              <div className="mt-3 space-y-2.5">
                {completedOrders.map((done) => (
                  <div
                    key={done.id}
                    className="completed-delivery-slide font-map-hand flex flex-col items-center justify-center gap-1.5 border border-[#5c3a1d]/55 bg-[#e6cf9d]/40 px-4 py-3 text-center text-[#1f1208]"
                  >
                    <div className="text-lg font-bold line-through decoration-[#1f1208] decoration-2">
                      Contrato Nº {done.orderNumber} · {done.townName}
                    </div>
                    <div className="text-base line-through decoration-[#1f1208] decoration-2">
                      {done.potionName} — {done.recipient}
                    </div>
                    <span className="font-map-title mt-0.5 inline-block -rotate-2 border-2 border-[#1f1208] bg-[#1f1208]/10 px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wider text-[#1f1208]">
                      Entregue
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="font-map-hand mt-5 flex flex-col items-center justify-center gap-3 border-t-2 border-[#4a2b14]/45 pt-3 text-base font-bold text-[#1f1208]">
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
              {(['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'] as PotionId[]).map((pid) => (
                <span key={pid}>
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
                className="font-map-title cursor-pointer border-2 border-[#1f1208] bg-[#d8b878] px-4 py-2 text-sm font-bold text-[#1f1208] hover:bg-[#caa25b]"
              >
                {hud.isCarryingBox
                  ? isTouch
                    ? 'Guardar Caixa'
                    : '[5] Guardar Caixa'
                  : isTouch
                  ? 'Segurar Caixa'
                  : '[5] Segurar Caixa'}
              </button>
            )}
          </div>
        </ParchmentScrollFrame>
      </div>
    </div>
  );
};
