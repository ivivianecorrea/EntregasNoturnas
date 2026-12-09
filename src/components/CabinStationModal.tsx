import React, { useState } from 'react';
import {
  getPackedBoxLabel,
  INGREDIENT_LIST,
  INGREDIENT_NAMES,
  PLANT_IDS,
  POTION_NAMES,
  previewCraft,
} from '../game/alchemy';
import { computeDeliveryReward } from '../game/townCatalog';
import type {
  HudSnapshot,
  IngredientId,
  PlantIngredientId,
  PotionId,
} from '../game/types';
import { WaxSeal } from './WaxSeal';

interface CabinStationModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSelectOrder: (orderId: string) => { ok: boolean; message: string } | void;
  onCraft: (a: IngredientId, b: IngredientId) => void;
  onPackOrder: (orderId: string) => void;
  onPlantSeed: (seedId: PlantIngredientId) => void;
}

export const CabinStationModal: React.FC<CabinStationModalProps> = ({
  hud,
  onClose,
  onSelectOrder,
  onCraft,
  onPackOrder,
  onPlantSeed,
}) => {
  const [slotA, setSlotA] = useState<IngredientId | null>(null);
  const [slotB, setSlotB] = useState<IngredientId | null>(null);
  const [boardWarning, setBoardWarning] = useState<string | null>(null);

  if (hud.activeStation === 'none') return null;

  const totalPackedBoxes = (Object.values(hud.packedBoxes) as number[]).reduce(
    (a, b) => a + b,
    0
  );
  const openOrders = hud.deliveries.filter((d) => !d.delivered);
  const activeContract = hud.activeContractOrderId
    ? openOrders.find((d) => d.id === hud.activeContractOrderId) ?? null
    : null;

  // 1. MURAL DE PEDIDOS (PERGAMINHO & MADEIRA · CONTRATO ÚNICO · SEM MARCA DE CONCLUÍDO)
  if (hud.activeStation === 'order_board') {
    const handlePickOrder = (orderId: string) => {
      const res = onSelectOrder(orderId);
      if (res && !res.ok) {
        setBoardWarning(res.message);
      } else {
        setBoardWarning(null);
      }
    };

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d0704]/80 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mural-title"
          className="wood-frame w-full max-w-2xl p-2.5"
        >
          <div className="parchment-sheet p-6">
            <WaxSeal className="absolute -right-3 -top-3" />
            <WaxSeal className="absolute -bottom-3 -left-3 h-8 w-8 opacity-85" />

            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 parchment-divider pb-3">
              <div>
                <h2 id="mural-title" className="font-display text-2xl font-extrabold text-[#2b1b0e]">
                  Mural de Pedidos
                </h2>
                <p className="font-hand mt-1 text-base text-[#52351b]">
                  Dia {hud.day} · Escolha 1 contrato por viagem entre os pedidos abertos
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="btn-wood cursor-pointer px-3.5 py-2 text-sm font-bold"
              >
                Fechar [E / Esc]
              </button>
            </div>

            {boardWarning && (
              <div
                role="alert"
                className="mt-3 border-2 border-[#8c2727] bg-[#f7d9d4] px-4 py-2.5 text-sm font-bold text-[#6e1414]"
              >
                {boardWarning}
              </div>
            )}

            <div className="parchment-note mt-3 px-4 py-3 text-sm text-[#2b1b0e]">
              {activeContract ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Contrato Ativo:{' '}
                    <strong className="text-base">
                      #{activeContract.orderNumber} · {activeContract.townName}
                    </strong>{' '}
                    ({activeContract.potionName})
                  </span>
                  <span className="font-mono-tabular font-bold text-[#781f17]">
                    {hud.packedBoxes[activeContract.townId] > 0
                      ? 'Caixa embalada — pronta para entregar!'
                      : hud.craftedPotions[activeContract.potionId] > 0
                      ? 'Poção pronta — embale na Bancada'
                      : 'Prepare no Caldeirão'}
                  </span>
                </div>
              ) : openOrders.length > 0 ? (
                <span className="font-hand text-base">
                  Nenhum contrato ativo no momento. Clique em um pedido abaixo para aceitar.
                </span>
              ) : (
                <span className="font-hand text-base">
                  Todos os pedidos deste turno já foram despachados! Descanse na cama da cabana.
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-col gap-3">
              {openOrders.map((order) => {
                const isSelected = activeContract?.id === order.id;
                const reward = computeDeliveryReward(order, hud.upgrades);
                const packedCount = hud.packedBoxes[order.townId];
                const looseCount = hud.craftedPotions[order.potionId];

                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => handlePickOrder(order.id)}
                    className={`parchment-note w-full cursor-pointer p-4 text-left transition-transform duration-150 hover:brightness-[1.03] active:translate-y-[1px] ${
                      isSelected ? 'ring-2 ring-[#8c271e]' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="font-mono-tabular text-sm font-bold text-[#6e380d]">
                          Pedido #{order.orderNumber}
                        </span>
                        <span className="font-display text-lg font-extrabold text-[#2b1b0e]">
                          {order.townName}
                        </span>
                        <span className="font-hand text-sm font-bold text-[#52351b]">
                          ({order.recipient})
                        </span>
                      </div>

                      <span
                        className={`px-3 py-1 text-sm font-bold ${
                          isSelected ? 'btn-wax' : 'btn-leather'
                        }`}
                      >
                        {isSelected ? 'Contrato Ativo' : 'Aceitar Pedido'}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="text-[#2b1b0e]">
                        Poção:{' '}
                        <strong className="text-base text-[#1d542e]">{order.potionName}</strong>{' '}
                        <span className="text-[#593b1f]">({order.recipeLabel})</span>
                      </span>
                      <span className="font-mono-tabular font-bold text-[#6e380d]">
                        Recompensa: {reward.coins} moedas de casca · {order.tag}
                      </span>
                    </div>

                    {(packedCount > 0 || looseCount > 0) && (
                      <div className="mt-1.5 font-mono-tabular text-sm font-bold text-[#5c3d22]">
                        {packedCount > 0
                          ? `Caixa já embalada (${packedCount}x)`
                          : `Poção solta na bolsa (${looseCount}x)`}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <p className="font-hand mt-4 border-t-2 parchment-divider pt-3 text-sm text-[#4f341b]">
              Regra de contrato: aceite 1 pedido por vez, misture a poção no Caldeirão e embale apenas a caixa do contrato ativo na Bancada.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 2. ESTAÇÃO DE EMBALAGEM (APENAS O PEDIDO ATIVO SELECIONADO PODE SER EMBALADO)
  if (hud.activeStation === 'packing_station') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d0704]/80 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="packing-title"
          className="wood-frame w-full max-w-2xl p-2.5"
        >
          <div className="parchment-sheet p-6">
            <WaxSeal className="absolute -right-3 -top-3" />

            <div className="flex items-start justify-between gap-4 border-b-2 parchment-divider pb-3">
              <div>
                <h2 id="packing-title" className="font-display text-2xl font-extrabold text-[#2b1b0e]">
                  Estação de Embalagem
                </h2>
                <p className="font-hand mt-1 text-base text-[#52351b]">
                  Apenas a poção do contrato ativo escolhido no Mural pode ser embalada para esta viagem.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="btn-wood shrink-0 cursor-pointer whitespace-nowrap px-3.5 py-2 text-sm font-bold"
              >
                Fechar [E / Esc]
              </button>
            </div>

            {!activeContract && openOrders.length > 0 && (
              <div className="parchment-note mt-3 border-[#8c271e] px-4 py-3 text-sm font-bold text-[#751d15]">
                Nenhum pedido ativo selecionado! Vá ao Mural de Pedidos ao lado e escolha 1 contrato primeiro.
              </div>
            )}

            <div className="mt-4 flex flex-col gap-3">
              {openOrders.length === 0 ? (
                <div className="parchment-note font-hand p-5 text-center text-base text-[#3d2613]">
                  Não há mais encomendas abertas para embalar hoje.
                </div>
              ) : (
                openOrders.map((order) => {
                  const looseCount = hud.craftedPotions[order.potionId];
                  const packedCount = hud.packedBoxes[order.townId];
                  const boxLabel = getPackedBoxLabel(order.townName);
                  const isContract = activeContract?.id === order.id;
                  const canPack = isContract && looseCount > 0 && totalPackedBoxes === 0;

                  return (
                    <div
                      key={order.id}
                      className={`parchment-note flex flex-wrap items-center justify-between gap-3 p-4 ${
                        isContract ? 'ring-2 ring-[#8c271e]' : 'opacity-80'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-mono-tabular text-sm font-bold text-[#752319]">
                            Entrega #{order.orderNumber} {isContract ? '· Contrato Ativo' : ''}
                          </span>
                          <span className="font-display text-base font-extrabold text-[#2b1b0e]">
                            {boxLabel}
                          </span>
                        </div>
                        <div className="mt-1 text-sm text-[#3d2613]">
                          Exige: <strong className="text-[#1d542e]">{order.potionName}</strong> · Solta: {looseCount}x · Lacrada: {packedCount}x
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!canPack}
                        onClick={() => onPackOrder(order.id)}
                        className={`shrink-0 whitespace-nowrap px-4 py-2 text-sm font-bold ${
                          canPack ? 'btn-wax cursor-pointer' : 'btn-disabled-rustic'
                        }`}
                      >
                        {!isContract
                          ? 'Outro Contrato'
                          : packedCount > 0 || totalPackedBoxes > 0
                          ? 'Já Embalada'
                          : looseCount > 0
                          ? 'Embalar & Lacrar'
                          : 'Sem Poção Solta'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. PLANTIO NO CANTEIRO (MUDAS DA FLORESTA)
  if (hud.activeStation === 'plant_bed') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d0704]/80 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="plant-bed-title"
          className="wood-frame w-full max-w-md p-2.5"
        >
          <div className="parchment-sheet p-6">
            <WaxSeal className="absolute -right-3 -top-3" />

            <div className="flex items-start justify-between gap-4 border-b-2 parchment-divider pb-3">
              <div>
                <h2 id="plant-bed-title" className="font-display text-2xl font-extrabold text-[#2b1b0e]">
                  Plantar no Canteiro
                </h2>
                <p className="font-hand mt-1 text-base text-[#52351b]">
                  Escolha uma muda colhida na floresta e depois regue com o Regador da porta.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="btn-wood shrink-0 cursor-pointer whitespace-nowrap px-3.5 py-2 text-sm font-bold"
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
                    className={`parchment-note flex items-center justify-between p-4 text-left ${
                      count > 0
                        ? 'cursor-pointer hover:brightness-[1.03]'
                        : 'cursor-not-allowed opacity-55'
                    }`}
                  >
                    <div>
                      <div className="text-base font-bold text-[#2b1b0e]">
                        Muda de {INGREDIENT_NAMES[pid]}
                      </div>
                      <div className="text-sm text-[#4f341b]">
                        2 noites após regar com o Regador
                      </div>
                    </div>
                    <span className="font-mono-tabular text-base font-bold text-[#1d542e]">
                      x{count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. CALDEIRÃO DO ALQUIMISTA (POÇÃO SOLTA OU ÓLEO EXTRA)
  const pickIngredient = (id: IngredientId) => {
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
    slotA !== null &&
    slotB !== null &&
    (slotA === slotB
      ? hud.ingredients[slotA] >= 2
      : hud.ingredients[slotA] >= 1 && hud.ingredients[slotB] >= 1);

  const preview = slotA && slotB ? previewCraft(slotA, slotB) : null;

  const handleMix = () => {
    if (!slotA || !slotB || !canMix) return;
    onCraft(slotA, slotB);
    setSlotA(null);
    setSlotB(null);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d0704]/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cauldron-title"
        className="wood-frame w-full max-w-2xl p-2.5"
      >
        <div className="parchment-sheet p-6">
          <WaxSeal className="absolute -right-3 -top-3" />

          <div className="flex items-start justify-between gap-4 border-b-2 parchment-divider pb-3">
            <div>
              <h2 id="cauldron-title" className="font-display text-2xl font-extrabold text-[#2b1b0e]">
                Caldeirão do Alquimista
              </h2>
              <p className="font-hand mt-1 text-base text-[#52351b]">
                Misture 2 ingredientes para criar a poção solta ou óleo extra para o lampião.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="btn-wood shrink-0 cursor-pointer whitespace-nowrap px-3.5 py-2 text-sm font-bold"
            >
              Fechar [E / Esc]
            </button>
          </div>

          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between text-sm font-bold text-[#3d2613]">
              <span>Ingredientes na Bolsa</span>
              <span className="font-mono-tabular text-sm text-[#6e380d]">
                {Object.values(hud.ingredients).reduce((a, b) => a + b, 0)}/{hud.maxIngredients}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {INGREDIENT_LIST.map((ing) => {
                const count = hud.ingredients[ing.id];
                const usedCount = (slotA === ing.id ? 1 : 0) + (slotB === ing.id ? 1 : 0);
                const remaining = count - usedCount;
                return (
                  <button
                    key={ing.id}
                    type="button"
                    disabled={remaining <= 0}
                    onClick={() => pickIngredient(ing.id)}
                    className={`parchment-note p-3 text-left ${
                      remaining > 0
                        ? 'cursor-pointer hover:brightness-[1.03]'
                        : 'cursor-not-allowed opacity-55'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-sm font-bold text-[#2b1b0e]">
                        <span
                          className="inline-block h-3 w-3 shrink-0 border border-[#2b1b0e]"
                          style={{ backgroundColor: ing.accentHex }}
                          aria-hidden="true"
                        />
                        {ing.name}
                      </span>
                      <span className="font-mono-tabular text-sm font-bold text-[#6e380d]">
                        x{count}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-medium text-[#52351b]">{ing.shortHint}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 border-t-2 parchment-divider pt-4">
            <button
              type="button"
              onClick={() => setSlotA(null)}
              className="parchment-note cursor-pointer border-dashed p-3.5 text-left hover:brightness-[1.03]"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-[#6e380d]">
                Ingrediente 1
              </div>
              <div className="mt-1 text-base font-bold text-[#2b1b0e]">
                {slotA ? INGREDIENT_NAMES[slotA] : 'Selecionar acima'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSlotB(null)}
              className="parchment-note cursor-pointer border-dashed p-3.5 text-left hover:brightness-[1.03]"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-[#6e380d]">
                Ingrediente 2
              </div>
              <div className="mt-1 text-base font-bold text-[#2b1b0e]">
                {slotB ? INGREDIENT_NAMES[slotB] : 'Selecionar acima'}
              </div>
            </button>
          </div>

          <div className="parchment-note mt-4 flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <div className="text-base font-bold text-[#2b1b0e]">
                {preview ? preview.title : 'Aguardando 2 ingredientes'}
              </div>
              <div className="font-hand mt-0.5 text-sm text-[#4f341b]">
                {preview
                  ? preview.description
                  : 'Dica: Óleo Luminoso + Resina cria Óleo Solar para o lampião'}
              </div>
            </div>
            <button
              type="button"
              disabled={!canMix}
              onClick={handleMix}
              className={`px-6 py-2.5 font-display text-base font-bold ${
                canMix ? 'btn-wax cursor-pointer' : 'btn-disabled-rustic'
              }`}
            >
              Misturar
            </button>
          </div>

          <div className="mt-3 border-t-2 parchment-divider pt-3 text-sm text-[#3d2613]">
            <div className="mb-1 text-xs font-bold uppercase tracking-wider text-[#6e380d]">
              Poções Soltas na Bolsa
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-bold text-[#1d542e]">
              {(['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'] as PotionId[]).map((pid) => (
                <span key={pid} className="font-mono-tabular">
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
