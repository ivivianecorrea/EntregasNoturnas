import React, { useEffect, useState } from 'react';
import {
  getPackedBoxLabel,
  INGREDIENT_LIST,
  INGREDIENT_NAMES,
  PLANT_IDS,
  POTION_NAMES,
  POTION_RECIPES,
  previewCraft,
} from '../game/alchemy';
import { isNightPeriod } from '../game/timeCycle';
import {
  computeDeliveryReward,
  getCauldronBrewDurationMs,
  getCauldronExtraBottleChance,
} from '../game/townCatalog';
import type {
  HudSnapshot,
  IngredientId,
  PlantIngredientId,
  PotionId,
} from '../game/types';
import { ParchmentScrollFrame } from './ParchmentScrollFrame';
import { PixelCauldronView } from './PixelCauldronView';
import { PixelIngredientIcon } from './PixelIngredientIcon';
import { PixelPackingBoxView } from './PixelPackingBoxView';
import { PixelPotionIcon } from './PixelPotionIcon';
import { TornPaperNote } from './TornPaperNote';

interface CabinStationModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSelectOrder: (orderId: string) => { ok: boolean; message: string } | void;
  onAbandonOrder: () => void;
  onCraft: (a: IngredientId, b: IngredientId) => void;
  onPackOrder: (orderId: string) => void;
  onPlantSeed: (seedId: PlantIngredientId) => void;
  onStorePotion: (potionId: PotionId) => void;
  onTakePotion: (potionId: PotionId) => void;
}

export const CabinStationModal: React.FC<CabinStationModalProps> = ({
  hud,
  onClose,
  onSelectOrder,
  onAbandonOrder,
  onCraft,
  onPackOrder,
  onPlantSeed,
  onStorePotion,
  onTakePotion,
}) => {
  const [slotA, setSlotA] = useState<IngredientId | null>(null);
  const [slotB, setSlotB] = useState<IngredientId | null>(null);
  const [boardWarning, setBoardWarning] = useState<string | null>(null);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [hoveredOrderId, setHoveredOrderId] = useState<string | null>(null);
  const [placedPotion, setPlacedPotion] = useState<PotionId | null>(null);
  const [isBrewing, setIsBrewing] = useState(false);
  const [brewProgress, setBrewProgress] = useState(0);

  useEffect(() => {
    if (hud.activeStation !== 'packing_station') {
      setPlacedPotion(null);
    }
    if (hud.activeStation !== 'order_board') {
      setConfirmAbandon(false);
      setBoardWarning(null);
    }
    if (hud.activeStation !== 'cauldron') {
      setIsBrewing(false);
      setBrewProgress(0);
    }
  }, [hud.activeStation]);

  useEffect(() => {
    setConfirmAbandon(false);
  }, [hud.activeContractOrderId]);

  useEffect(() => {
    if (!isBrewing || !slotA || !slotB) return;
    const durationMs = getCauldronBrewDurationMs(hud.upgrades);
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const pct = Math.min(1, elapsed / durationMs);
      setBrewProgress(pct);
      if (pct >= 1) {
        onCraft(slotA, slotB);
        setSlotA(null);
        setSlotB(null);
        setIsBrewing(false);
        setBrewProgress(0);
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isBrewing, slotA, slotB, hud.upgrades, onCraft]);

  if (hud.activeStation === 'none') return null;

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
          className="ps1-wood-panel font-pixel max-h-[94vh] w-full max-w-5xl overflow-y-auto p-6 sm:p-7"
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
              Fechar [E / Esc]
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
              ? 'Aceite 1 pedido por vez, misture a poção no Caldeirão e embale na Bancada.'
              : 'As entregas noturnas abrem no Mural ao anoitecer — descanse na cama quando estiver pronto.'}
          </p>
        </div>
      </div>
    );
  }

  // 2. ESTAÇÃO DE EMBALAGEM — Bancada 3 colunas (Poções Prontas | Caixa Interativa | Etiqueta em Papel Rasgado)
  if (hud.activeStation === 'packing_station') {
    const isBoxSealed = totalPackedBoxes > 0;
    const activeBoxLabel = activeContract ? getPackedBoxLabel(activeContract.townName) : null;
    const canSealBox =
      !isBoxSealed &&
      activeContract !== null &&
      placedPotion === activeContract.potionId &&
      hud.craftedPotions[activeContract.potionId] > 0;
    const totalLoose = (Object.values(hud.craftedPotions) as number[]).reduce((a, b) => a + b, 0);

    const handleSealBox = () => {
      if (!activeContract || !canSealBox) return;
      onPackOrder(activeContract.id);
      setPlacedPotion(null);
    };

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="packing-title"
          className="ps1-wood-panel font-pixel max-h-[94vh] w-full max-w-6xl overflow-y-auto p-6 sm:p-7"
        >
          <div className="ps1-wood-divider flex flex-wrap items-start justify-between gap-4 border-b-2 pb-3">
            <div>
              <h2
                id="packing-title"
                className="text-2xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000] sm:text-3xl"
              >
                ESTAÇÃO DE EMBALAGEM
              </h2>
              <p className="mt-1 text-base text-white [text-shadow:2px_2px_0px_#000000]">
                Coloque a poção na caixa com palha, lacre com barbante e sele com cera.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="ps1-wood-btn shrink-0 cursor-pointer whitespace-nowrap px-4 py-2 text-base font-bold"
            >
              Fechar [E / Esc]
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.02fr_1.1fr_0.88fr]">
            {/* ESQUERDA: Poções prontas em slots simples de madeira */}
            <div className="ps1-wood-box p-4">
              <div className="ps1-wood-divider mb-3 flex items-center justify-between border-b-2 pb-2 text-base font-bold text-white">
                <span>Poções Prontas</span>
                <span>{totalLoose} na bolsa</span>
              </div>

              <div className="flex flex-col gap-2.5">
                {(['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'] as PotionId[]).map(
                  (pid) => {
                    const count = hud.craftedPotions[pid];
                    const isInsideBox = !isBoxSealed && placedPotion === pid;
                    const canPick = !isBoxSealed && count > 0;

                    return (
                      <button
                        key={pid}
                        type="button"
                        disabled={!canPick}
                        onClick={() => setPlacedPotion((prev) => (prev === pid ? null : pid))}
                        className={`flex w-full items-center gap-3 p-3 text-left ${
                          isInsideBox ? 'ps1-wood-btn-selected' : 'ps1-wood-btn'
                        } ${canPick ? 'cursor-pointer' : ''}`}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#120904] bg-[#160c05] shadow-[inset_1px_1px_0_0_#4a2d18]">
                          <PixelPotionIcon id={pid} size={24} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 text-base font-bold text-white">
                            <span className="truncate">
                              {isInsideBox ? '> ' : ''}
                              {POTION_NAMES[pid]}
                            </span>
                            <span className="shrink-0">x{count}</span>
                          </div>
                          <div className="text-sm text-white/90">
                            {isInsideBox
                              ? 'Acomodada na caixa'
                              : count > 0
                              ? 'Clique para pôr na caixa'
                              : 'Prepare no Caldeirão'}
                          </div>
                        </div>
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* CENTRO: Caixa aberta com palha / caixa lacrada com barbante e selo vermelho */}
            <div className="ps1-wood-box flex flex-col items-center justify-between p-4 text-center">
              <div className="w-full">
                <div className="text-base font-bold uppercase tracking-wide text-white">
                  {isBoxSealed ? 'Encomenda Lacrada' : 'Caixa de Entrega'}
                </div>
                <div className="mt-0.5 text-sm text-white/90">
                  {isBoxSealed
                    ? 'Pronta para entrega · pressione [5] fora do menu para segurar'
                    : 'Clique no frasco acomodado se quiser retirá-lo'}
                </div>
              </div>

              <div className="my-2">
                <PixelPackingBoxView
                  placedPotion={placedPotion}
                  isSealed={isBoxSealed}
                  onRemovePotion={() => setPlacedPotion(null)}
                />
              </div>

              <div className="w-full border-t-2 ps1-wood-divider pt-3">
                <div className="min-h-[2.75rem] text-sm font-bold text-white">
                  {isBoxSealed ? (
                    <span>
                      {activeBoxLabel ?? 'Encomenda'} fechada com barbante e selo de cera!
                    </span>
                  ) : !activeContract ? (
                    <span>Escolha primeiro 1 contrato ativo no Mural de Pedidos.</span>
                  ) : !placedPotion ? (
                    <span>Coloque {activeContract.potionName} dentro da caixa.</span>
                  ) : placedPotion !== activeContract.potionId ? (
                    <span>
                      Este contrato exige {activeContract.potionName}, não {POTION_NAMES[placedPotion]}.
                    </span>
                  ) : (
                    <span>
                      {activeBoxLabel} pronta para lacrar e etiquetar!
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!canSealBox}
                  onClick={handleSealBox}
                  className={`mt-2 px-5 py-2.5 text-base font-bold ${
                    canSealBox ? 'ps1-wood-btn-selected cursor-pointer' : 'ps1-wood-btn'
                  }`}
                >
                  {isBoxSealed ? 'CAIXA LACRADA' : '[LACRAR E ETIQUETAR CAIXA]'}
                </button>
              </div>
            </div>

            {/* DIREITA: Etiqueta de destino em papel rasgado e envelhecido (#1f1208) */}
            <div className="flex flex-col items-center justify-start">
              <TornPaperNote
                pxWidth={138}
                className="w-full max-w-[290px]"
                contentClassName="font-pixel px-6 py-7 text-center text-[#1f1208] [text-shadow:none]"
              >
                <div className="border-b-2 border-[#2b180a]/45 pb-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#1f1208]">
                    Etiqueta de Destino
                  </div>
                  <div className="mt-1 text-base font-bold text-[#1f1208]">
                    {activeContract
                      ? `Contrato #${activeContract.orderNumber}`
                      : openOrders.length === 0
                      ? 'Turno Concluído'
                      : 'Sem Contrato Ativo'}
                  </div>
                </div>

                {activeContract ? (
                  <div className="mt-3 space-y-2.5 text-[#1f1208]">
                    <div>
                      <div className="text-xs font-bold uppercase text-[#1f1208]/80">
                        Cidade de Destino
                      </div>
                      <div className="text-base font-bold leading-snug text-[#1f1208]">
                        {activeContract.townName}
                      </div>
                      <div className="text-xs font-bold text-[#1f1208]">
                        Para: {activeContract.recipient}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-bold uppercase text-[#1f1208]/80">
                        Poção Exigida
                      </div>
                      <div className="mt-1 flex items-center justify-center gap-2 border border-[#2b180a]/45 bg-[#f4e4c2]/65 px-2.5 py-1.5 text-[#1f1208]">
                        <PixelPotionIcon id={activeContract.potionId} size={18} />
                        <span className="text-sm font-bold text-[#1f1208]">
                          {activeContract.potionName}
                        </span>
                      </div>
                    </div>

                    <div className="border-t border-[#2b180a]/45 pt-2 text-xs font-bold text-[#1f1208]">
                      <div>Rótulo da Caixa:</div>
                      <div className="mt-0.5 text-sm">{activeBoxLabel}</div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2 text-sm font-bold text-[#1f1208]">
                    <p>
                      {openOrders.length === 0
                        ? 'Todas as encomendas deste dia foram entregues.'
                        : 'Aceite 1 contrato no Mural de Pedidos para preencher esta etiqueta.'}
                    </p>
                  </div>
                )}
              </TornPaperNote>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. PLANTIO NO CANTEIRO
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
                      2 noites após regar com o Regador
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

  // 3B. ESTANTE DE ESTOQUE DE POÇÕES — Madeira escura pixelada em 2 colunas (Mochila | Estante da Cabana)
  if (hud.activeStation === 'potion_shelf') {
    const potionIds: PotionId[] = ['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'];
    const totalBackpackPotions = (Object.values(hud.craftedPotions) as number[]).reduce(
      (a, b) => a + b,
      0
    );
    const totalShelfPotions = (Object.values(hud.shelfPotions) as number[]).reduce(
      (a, b) => a + b,
      0
    );

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="potion-shelf-title"
          className="ps1-wood-panel font-pixel max-h-[94vh] w-full max-w-4xl overflow-y-auto p-6 sm:p-7"
        >
          <div className="ps1-wood-divider flex flex-wrap items-start justify-between gap-4 border-b-2 pb-3">
            <div>
              <h2
                id="potion-shelf-title"
                className="text-2xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000] sm:text-3xl"
              >
                ESTANTE DE POÇÕES
              </h2>
              <p className="mt-1 text-base text-white [text-shadow:2px_2px_0px_#000000]">
                Clique em uma poção para guardar na estante ou retirar para sua mochila.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="ps1-wood-btn shrink-0 cursor-pointer whitespace-nowrap px-4 py-2 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]"
            >
              Fechar [E / Esc]
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* COLUNA ESQUERDA: Seu Inventário (Poções na Mochila) */}
            <div className="ps1-wood-box p-4">
              <div className="ps1-wood-divider mb-3 flex items-center justify-between border-b-2 pb-2 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]">
                <span>Seu Inventário</span>
                <span>{totalBackpackPotions} na mochila</span>
              </div>

              <div className="flex flex-col gap-3">
                {potionIds.map((pid) => {
                  const count = hud.craftedPotions[pid];
                  return (
                    <button
                      key={pid}
                      type="button"
                      disabled={count <= 0}
                      onClick={() => onStorePotion(pid)}
                      className={`ps1-wood-btn flex w-full items-center gap-3 p-3 text-left ${
                        count > 0 ? 'cursor-pointer hover:border-[#ffd966]' : 'opacity-60'
                      }`}
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#120904] bg-[#160c05] shadow-[inset_1px_1px_0_0_#4a2d18]">
                        <PixelPotionIcon id={pid} size={32} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]">
                          <span className="truncate">{POTION_NAMES[pid]}</span>
                          <span className="shrink-0">x{count}</span>
                        </div>
                        <div className="mt-0.5 text-sm text-white/90 [text-shadow:2px_2px_0px_#000000]">
                          {count > 0
                            ? 'Clique para guardar na estante'
                            : 'Nenhuma na mochila'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* COLUNA DIREITA: Estante da Cabana (Estoque Guardado) */}
            <div className="ps1-wood-box p-4">
              <div className="ps1-wood-divider mb-3 flex items-center justify-between border-b-2 pb-2 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]">
                <span>Estante da Cabana</span>
                <span>{totalShelfPotions} guardadas</span>
              </div>

              <div className="flex flex-col gap-3">
                {potionIds.map((pid) => {
                  const count = hud.shelfPotions[pid];
                  return (
                    <button
                      key={pid}
                      type="button"
                      disabled={count <= 0}
                      onClick={() => onTakePotion(pid)}
                      className={`ps1-wood-btn flex w-full items-center gap-3 p-3 text-left ${
                        count > 0 ? 'cursor-pointer hover:border-[#ffd966]' : 'opacity-60'
                      }`}
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#120904] bg-[#160c05] shadow-[inset_1px_1px_0_0_#4a2d18]">
                        <PixelPotionIcon id={pid} size={32} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-base font-bold text-white [text-shadow:2px_2px_0px_#000000]">
                          <span className="truncate">{POTION_NAMES[pid]}</span>
                          <span className="shrink-0">x{count}</span>
                        </div>
                        <div className="mt-0.5 text-sm text-white/90 [text-shadow:2px_2px_0px_#000000]">
                          {count > 0
                            ? 'Clique para levar na mochila'
                            : 'Prateleira vazia'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="ps1-wood-divider mt-5 border-t-2 pt-3 text-center text-sm text-white [text-shadow:2px_2px_0px_#000000]">
            Os frascos armazenados ficam visíveis nas prateleiras da cabana e permanecem seguros entre os dias.
          </p>
        </div>
      </div>
    );
  }

  // 4. CALDEIRÃO DE ALQUIMIA — Painel de madeira 3 colunas (Ingredientes | Caldeirão | Lembrete em Pergaminho)
  const pickIngredient = (id: IngredientId) => {
    if (isBrewing) return;
    const owned = hud.ingredients[id];
    if (owned <= 0) return;

    if (!slotA) {
      setSlotA(id);
      return;
    }
    if (!slotB) {
      if (slotA === id && owned < 2) return;
      setSlotB(id);
      return;
    }
    setSlotA(id);
    setSlotB(null);
  };

  const canMix =
    !isBrewing &&
    slotA !== null &&
    slotB !== null &&
    (slotA === slotB
      ? hud.ingredients[slotA] >= 2
      : hud.ingredients[slotA] >= 1 && hud.ingredients[slotB] >= 1);

  const preview = slotA && slotB ? previewCraft(slotA, slotB) : null;
  const brewDurationMs = getCauldronBrewDurationMs(hud.upgrades);
  const extraBottleChance = getCauldronExtraBottleChance(hud.upgrades);

  const handleMix = () => {
    if (!slotA || !slotB || !canMix) return;
    setBrewProgress(0);
    setIsBrewing(true);
  };

  const handleClearCauldron = () => {
    if (isBrewing) return;
    setSlotA(null);
    setSlotB(null);
  };

  const totalIngredientsOwned = Object.values(hud.ingredients).reduce((a, b) => a + b, 0);
  const activeRecipe = activeContract ? POTION_RECIPES[activeContract.potionId] : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cauldron-title"
        className="ps1-wood-panel font-pixel max-h-[94vh] w-full max-w-6xl overflow-y-auto p-6 sm:p-7"
      >
        <div className="ps1-wood-divider flex flex-wrap items-start justify-between gap-4 border-b-2 pb-3">
          <div>
            <h2
              id="cauldron-title"
              className="text-2xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000] sm:text-3xl"
            >
              CALDEIRÃO DE ALQUIMIA
            </h2>
            <p className="mt-1 text-base text-white [text-shadow:2px_2px_0px_#000000]">
              Misture 2 ingredientes para preparar poções ou óleo extra.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ps1-wood-btn shrink-0 cursor-pointer whitespace-nowrap px-4 py-2 text-base font-bold"
          >
            Fechar [E / Esc]
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.08fr_1.05fr_0.87fr]">
          {/* ESQUERDA: Ingredientes coletados em slots rústicos com ícones pixel art */}
          <div className="ps1-wood-box p-4">
            <div className="ps1-wood-divider mb-3 flex items-center justify-between border-b-2 pb-2 text-base font-bold text-white">
              <span>Ingredientes Coletados</span>
              <span>
                {totalIngredientsOwned}/{hud.maxIngredients}
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {INGREDIENT_LIST.map((ing) => {
                const count = hud.ingredients[ing.id];
                const usedCount = (slotA === ing.id ? 1 : 0) + (slotB === ing.id ? 1 : 0);
                const remaining = count - usedCount;
                const isPicked = usedCount > 0;

                return (
                  <button
                    key={ing.id}
                    type="button"
                    disabled={remaining <= 0}
                    onClick={() => pickIngredient(ing.id)}
                    className={`flex w-full items-center gap-3 p-2.5 text-left ${
                      isPicked ? 'ps1-wood-btn-selected' : 'ps1-wood-btn'
                    } ${remaining > 0 ? 'cursor-pointer' : ''}`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#120904] bg-[#160c05] shadow-[inset_1px_1px_0_0_#4a2d18]">
                      <PixelIngredientIcon id={ing.id} size={24} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-base font-bold text-white">
                        <span className="truncate">
                          {isPicked ? '> ' : ''}
                          {ing.name}
                        </span>
                        <span className="shrink-0">x{count}</span>
                      </div>
                      <div className="truncate text-sm text-white/90">{ing.shortHint}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* CENTRO: Caldeirão visto de cima, 2 espaços, líquido animado e botões */}
          <div className="ps1-wood-box flex flex-col items-center justify-between p-4 text-center">
            <div className="w-full">
              <div className="text-base font-bold uppercase tracking-wide text-white [text-shadow:2px_2px_0px_#000000]">
                Caldeirão Central
              </div>
              <div className="mt-0.5 text-xs font-bold text-[#ffd966] [text-shadow:2px_2px_0px_#000000]">
                Caldeirão Nv. {hud.upgrades.cauldronLevel}/3 · Preparo {(brewDurationMs / 1000).toFixed(1)}s
                {extraBottleChance > 0
                  ? ` · +${Math.round(extraBottleChance * 100)}% frasco extra na estante`
                  : ''}
              </div>
              <div className="mt-0.5 text-sm text-white/90">
                Clique nos espaços dentro do caldeirão para remover
              </div>
            </div>

            <div className="my-2">
              <PixelCauldronView
                slotA={slotA}
                slotB={slotB}
                preview={preview}
                onClearSlotA={() => {
                  if (!isBrewing) setSlotA(null);
                }}
                onClearSlotB={() => {
                  if (!isBrewing) setSlotB(null);
                }}
              />
            </div>

            <div className="w-full border-t-2 ps1-wood-divider pt-3">
              <div className="text-lg font-bold text-white">
                {preview ? preview.title : 'Aguardando 2 ingredientes'}
              </div>
              <div className="mt-0.5 min-h-[2.5rem] text-sm text-white">
                {preview
                  ? preview.description
                  : 'Óleo Luminoso + Resina de Musgo gera 2 frascos de Óleo Solar.'}
              </div>

              {isBrewing && (
                <div className="mx-auto mt-2 w-full max-w-xs border-2 border-[#120904] bg-[#160c05] p-1">
                  <div
                    className="h-3 bg-[#ffd966] transition-[width] duration-75"
                    style={{ width: `${Math.round(brewProgress * 100)}%` }}
                  />
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={!canMix}
                  onClick={handleMix}
                  className={`px-5 py-2.5 text-base font-bold ${
                    canMix ? 'ps1-wood-btn-selected cursor-pointer' : 'ps1-wood-btn'
                  }`}
                >
                  {isBrewing ? 'FERVENDO...' : '[MISTURAR POÇÃO]'}
                </button>
                <button
                  type="button"
                  disabled={isBrewing || (!slotA && !slotB)}
                  onClick={handleClearCauldron}
                  className={`ps1-wood-btn px-4 py-2.5 text-base font-bold ${
                    !isBrewing && (slotA || slotB) ? 'cursor-pointer' : ''
                  }`}
                >
                  [LIMPAR]
                </button>
              </div>
            </div>
          </div>

          {/* DIREITA: Lembrete da receita do contrato ativo em pergaminho enrolado */}
          <div className="flex flex-col items-center justify-start">
            <ParchmentScrollFrame
              pxWidth={144}
              pinVariant="wax_seal"
              className="w-full max-w-[290px]"
              contentClassName="font-pixel px-[15%] pb-14 pt-14 text-center text-[#1f1208] [text-shadow:none]"
            >
              <div className="border-b border-[#4a2b14]/45 pb-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[#1f1208]">
                  Lembrete de Receita
                </div>
                {activeContract ? (
                  <>
                    <div className="mt-1 text-base font-bold text-[#1f1208]">
                      Contrato #{activeContract.orderNumber}
                    </div>
                    <div className="text-sm font-bold text-[#1f1208]">
                      {activeContract.townName}
                    </div>
                  </>
                ) : (
                  <div className="mt-1 text-base font-bold text-[#1f1208]">
                    Nenhum contrato ativo
                  </div>
                )}
              </div>

              {activeContract && activeRecipe ? (
                <div className="mt-3 space-y-2.5 text-[#1f1208]">
                  <div>
                    <div className="text-xs font-bold uppercase text-[#1f1208]/80">
                      Poção Exigida
                    </div>
                    <div className="text-base font-bold text-[#1f1208]">
                      {activeContract.potionName}
                    </div>
                  </div>

                  <div className="space-y-1.5 text-left">
                    <div className="text-center text-xs font-bold uppercase text-[#1f1208]/80">
                      2 Ingredientes
                    </div>
                    {activeRecipe.map((ingId) => {
                      const owned = hud.ingredients[ingId];
                      return (
                        <div
                          key={ingId}
                          className="flex items-center gap-2 border border-[#4a2b14]/45 bg-[#f4e4c2]/65 px-2.5 py-1.5 text-[#1f1208]"
                        >
                          <PixelIngredientIcon id={ingId} size={18} />
                          <span className="min-w-0 flex-1 truncate text-sm font-bold text-[#1f1208]">
                            {INGREDIENT_NAMES[ingId]}
                          </span>
                          <span className="shrink-0 text-xs font-bold text-[#1f1208]">
                            {owned > 0 ? `x${owned}` : '0'}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="border-t border-[#4a2b14]/45 pt-2 text-xs font-bold text-[#1f1208]">
                    {hud.craftedPotions[activeContract.potionId] > 0
                      ? `Poção pronta (${hud.craftedPotions[activeContract.potionId]}x) — embale na Bancada`
                      : 'Clique nos 2 ingredientes à esquerda para misturar.'}
                  </div>
                </div>
              ) : (
                <div className="mt-3 space-y-2.5 text-[#1f1208]">
                  <p className="text-sm leading-snug text-[#1f1208]">
                    Aceite 1 pedido no Mural para fixar a receita do contrato aqui.
                  </p>
                  <div className="space-y-1.5 border-t border-[#4a2b14]/45 pt-2 text-left">
                    <div className="text-center text-xs font-bold uppercase text-[#1f1208]">
                      Receita de Óleo Solar
                    </div>
                    {(['oleo_luminoso', 'resina'] as IngredientId[]).map((ingId) => (
                      <div
                        key={ingId}
                        className="flex items-center gap-2 border border-[#4a2b14]/40 bg-[#f4e4c2]/55 px-2.5 py-1 text-[#1f1208]"
                      >
                        <PixelIngredientIcon id={ingId} size={16} />
                        <span className="truncate text-sm font-bold text-[#1f1208]">
                          {INGREDIENT_NAMES[ingId]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </ParchmentScrollFrame>
          </div>
        </div>

        <div className="ps1-wood-divider mt-5 border-t-2 pt-3 text-base text-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold">Poções Soltas na Bolsa:</span>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              {(['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'] as PotionId[]).map((pid) => (
                <span key={pid}>
                  {POTION_NAMES[pid]}: {hud.craftedPotions[pid]}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
