import React, { useState } from 'react';
import {
  getPackedBoxLabel,
  INGREDIENT_LIST,
  INGREDIENT_NAMES,
  PLANT_IDS,
  POTION_NAMES,
  previewCraft,
} from '../game/alchemy';
import type {
  HudSnapshot,
  IngredientId,
  PlantIngredientId,
  PotionId,
} from '../game/types';

interface CabinStationModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onCraft: (a: IngredientId, b: IngredientId) => void;
  onPackOrder: (orderId: string) => void;
  onPlantSeed: (seedId: PlantIngredientId) => void;
}

export const CabinStationModal: React.FC<CabinStationModalProps> = ({
  hud,
  onClose,
  onCraft,
  onPackOrder,
  onPlantSeed,
}) => {
  const [slotA, setSlotA] = useState<IngredientId | null>(null);
  const [slotB, setSlotB] = useState<IngredientId | null>(null);

  if (hud.activeStation === 'none') return null;

  // 1. MURAL DE PEDIDOS
  if (hud.activeStation === 'order_board') {
    const currentOrder =
      hud.deliveries.find((d) => !d.delivered) ?? hud.deliveries[0];

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080a12]/80 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mural-title"
          className="w-full max-w-xl border-2 border-[#755436] bg-[#1e1712] p-6 text-[#efe2c8] shadow-2xl"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#4a3625] pb-3">
            <div>
              <h2 id="mural-title" className="font-display text-2xl font-bold text-[#f4dfba]">
                Mural de Pedidos
              </h2>
              <p className="mt-1 font-mono-tabular text-xs text-[#bfa986]">
                Dia {hud.day} · Encomenda Atual: Entrega {currentOrder?.orderNumber ?? hud.currentDeliveryNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer border border-[#6e5035] bg-[#2c2119] px-3 py-1.5 font-mono-tabular text-xs text-[#e6d2b0] hover:border-[#e09d4c]"
            >
              Fechar [E / Esc]
            </button>
          </div>

          {currentOrder && (
            <div className="mt-4 border-2 border-[#c98b44] bg-[#2b1f16] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#ffcb7d]">
                  Entrega {currentOrder.orderNumber} · Em Andamento
                </span>
                <span className="font-mono-tabular text-xs text-[#e39654]">
                  {currentOrder.tag}
                </span>
              </div>
              <div className="mt-1 text-base font-bold text-[#f7e7c8]">
                Destino: {currentOrder.townName} ({currentOrder.recipient})
              </div>
              <div className="mt-1 text-xs text-[#d4c4a8]">
                Poção Exigida: <strong className="text-[#9ae3b4]">{currentOrder.potionName}</strong> ({currentOrder.recipeLabel})
              </div>
              <div className="mt-2 font-mono-tabular text-[11px] text-[#f0d8a8]">
                {currentOrder.delivered
                  ? 'Status: Entregue ao cliente!'
                  : hud.packedBoxes[currentOrder.townId] > 0
                  ? `Status: ${getPackedBoxLabel(currentOrder.townName)} pronta para entrega!`
                  : hud.craftedPotions[currentOrder.potionId] > 0
                  ? 'Status: Poção solta pronta — embale na Estação de Embalagem!'
                  : 'Status: 1) Misturar no Caldeirão -> 2) Embalar na Bancada'}
              </div>
            </div>
          )}

          <div className="mt-3 flex flex-col gap-2.5">
            {hud.deliveries.map((order) => {
              const looseCount = hud.craftedPotions[order.potionId];
              const packedCount = hud.packedBoxes[order.townId];
              return (
                <div
                  key={order.id}
                  className="border border-[#5c432d] bg-[#2a2018] p-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="text-sm font-semibold text-[#f7e7c8]">
                      Entrega {order.orderNumber} · {order.townName}
                    </div>
                    <span className="font-mono-tabular text-xs text-[#e39654]">
                      {order.tag}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#cbb899]">
                    <span>
                      <strong className="text-[#9ae3b4]">{order.potionName}</strong> ({order.recipeLabel})
                    </span>
                    <span className="font-mono-tabular">
                      {order.delivered
                        ? 'Entregue'
                        : packedCount > 0
                        ? `Caixa Lacrada (${packedCount})`
                        : looseCount > 0
                        ? `Solta (${looseCount}) — falta embalar`
                        : 'Falta misturar'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-4 text-xs text-[#b59f7e]">
            Fluxo obrigatório: colha nos 4 canteiros (regando com o Regador da porta), misture no Caldeirão e lacre a caixa na Estação de Embalagem.
          </p>
        </div>
      </div>
    );
  }

  // 2. ESTAÇÃO DE EMBALAGEM (CAIXAS, PALHA, BARBANTE E CERA)
  if (hud.activeStation === 'packing_station') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080a12]/80 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="packing-title"
          className="w-full max-w-xl border-2 border-[#7d5836] bg-[#1e1611] p-6 text-[#efe2c8] shadow-2xl"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#4a3625] pb-3">
            <div>
              <h2 id="packing-title" className="font-display text-2xl font-bold text-[#f4dfba]">
                Estação de Embalagem
              </h2>
              <p className="mt-1 text-xs text-[#bfa986]">
                Acomode a poção solta com palha, amarre com barbante e sele com cera para liberar a entrega.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 cursor-pointer whitespace-nowrap border border-[#6e5035] bg-[#2c2119] px-3 py-1.5 font-mono-tabular text-xs text-[#e6d2b0] hover:border-[#e09d4c]"
            >
              Fechar [E / Esc]
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {hud.deliveries.map((order) => {
              const looseCount = hud.craftedPotions[order.potionId];
              const packedCount = hud.packedBoxes[order.townId];
              const boxLabel = getPackedBoxLabel(order.townName);
              const canPack = !order.delivered && looseCount > 0;

              return (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 border border-[#5c432d] bg-[#2a2018] p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-mono-tabular text-xs font-bold text-[#ffcb7d]">
                        Entrega {order.orderNumber}
                      </span>
                      <span className="text-sm font-semibold text-[#f7e7c8]">
                        {boxLabel}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[#cbb899]">
                      Exige: <strong className="text-[#9ae3b4]">{order.potionName}</strong> · Solta na bolsa: {looseCount}x · Lacrada: {packedCount}x
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canPack}
                    onClick={() => onPackOrder(order.id)}
                    className={`shrink-0 cursor-pointer whitespace-nowrap border px-4 py-2 font-mono-tabular text-xs font-semibold transition-colors ${
                      canPack
                        ? 'border-[#f0b467] bg-[#c97e32] text-[#090d1a] hover:bg-[#e09443]'
                        : 'cursor-not-allowed border-[#4a3a2a] bg-[#231b15] text-[#7a6b58]'
                    }`}
                  >
                    {order.delivered
                      ? 'Já Entregue'
                      : looseCount > 0
                      ? 'Embalar & Lacrar'
                      : 'Sem Poção Solta'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 3. PLANTIO NO CANTEIRO (MUDAS DA FLORESTA)
  if (hud.activeStation === 'plant_bed') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080a12]/80 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="plant-bed-title"
          className="w-full max-w-md border-2 border-[#4d6e45] bg-[#161c15] p-6 text-[#efe2c8] shadow-2xl"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#344a30] pb-3">
            <div>
              <h2 id="plant-bed-title" className="font-display text-2xl font-bold text-[#e2f2d0]">
                Plantar no Canteiro
              </h2>
              <p className="mt-1 text-xs text-[#abc49b]">
                Escolha uma muda colhida na floresta. Depois regue com o Regador da porta (2 noites para crescer).
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 cursor-pointer whitespace-nowrap border border-[#4a6644] bg-[#212b1f] px-3 py-1.5 font-mono-tabular text-xs text-[#d6eadf] hover:border-[#8fd979]"
            >
              Fechar
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-2.5">
            {PLANT_IDS.map((pid) => {
              const count = hud.seeds[pid];
              return (
                <button
                  key={pid}
                  type="button"
                  disabled={count <= 0}
                  onClick={() => onPlantSeed(pid)}
                  className={`flex cursor-pointer items-center justify-between border p-3 text-left transition-colors ${
                    count > 0
                      ? 'border-[#547a4b] bg-[#212b1f] hover:border-[#9ae38f]'
                      : 'cursor-not-allowed border-[#2c3829] bg-[#141913] opacity-50'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold text-[#eaf5df]">
                      Muda de {INGREDIENT_NAMES[pid]}
                    </div>
                    <div className="text-[11px] text-[#9eb594]">
                      2 noites após regar com o Regador
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold text-[#b8f0a8]">
                    x{count}
                  </span>
                </button>
              );
            })}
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
    (slotA === slotB ? hud.ingredients[slotA] >= 2 : hud.ingredients[slotA] >= 1 && hud.ingredients[slotB] >= 1);

  const preview = slotA && slotB ? previewCraft(slotA, slotB) : null;

  const handleMix = () => {
    if (!slotA || !slotB || !canMix) return;
    onCraft(slotA, slotB);
    setSlotA(null);
    setSlotB(null);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080a12]/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cauldron-title"
        className="w-full max-w-xl border-2 border-[#6e5238] bg-[#1b1613] p-6 text-[#efe2c8] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#4a3726] pb-3">
          <div>
            <h2 id="cauldron-title" className="font-display text-2xl font-bold text-[#f4dfba]">
              Caldeirão do Alquimista
            </h2>
            <p className="mt-1 text-xs text-[#bfa986]">
              Misture 2 ingredientes para criar a poção solta (depois embale na Estação de Embalagem) ou óleo extra.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 cursor-pointer whitespace-nowrap border border-[#6e5035] bg-[#2c2119] px-3 py-1.5 font-mono-tabular text-xs text-[#e6d2b0] hover:border-[#e09d4c]"
          >
            Fechar [E / Esc]
          </button>
        </div>

        {/* Inventory Grid */}
        <div className="mt-4">
          <div className="mb-2 text-xs font-semibold text-[#cbb899]">Ingredientes no Inventário</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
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
                  className={`cursor-pointer border p-2.5 text-left transition-colors ${
                    remaining > 0
                      ? 'border-[#5c4530] bg-[#292019] hover:border-[#e09d4c]'
                      : 'cursor-not-allowed border-[#36291f] bg-[#17120f] opacity-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold" style={{ color: ing.accentHex }}>
                      {ing.name}
                    </span>
                    <span className="font-mono-tabular text-xs font-bold text-[#f2eadb]">
                      x{count}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#9e8a6c]">{ing.shortHint}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mixing Slots */}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#4a3726] pt-4">
          <button
            type="button"
            onClick={() => setSlotA(null)}
            className="cursor-pointer border border-dashed border-[#7a5a3c] bg-[#241b15] p-3 text-left hover:border-[#e09d4c]"
          >
            <div className="font-mono-tabular text-[10px] text-[#9e8a6c]">Ingrediente 1</div>
            <div className="mt-1 text-sm font-semibold text-[#f2eadb]">
              {slotA ? INGREDIENT_NAMES[slotA] : 'Selecionar acima'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSlotB(null)}
            className="cursor-pointer border border-dashed border-[#7a5a3c] bg-[#241b15] p-3 text-left hover:border-[#e09d4c]"
          >
            <div className="font-mono-tabular text-[10px] text-[#9e8a6c]">Ingrediente 2</div>
            <div className="mt-1 text-sm font-semibold text-[#f2eadb]">
              {slotB ? INGREDIENT_NAMES[slotB] : 'Selecionar acima'}
            </div>
          </button>
        </div>

        {/* Result Preview + Mix CTA */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[#54402d] bg-[#241c16] p-3.5">
          <div>
            <div className="text-xs font-semibold text-[#f2c485]">
              {preview ? preview.title : 'Aguardando 2 ingredientes'}
            </div>
            <div className="mt-0.5 text-xs text-[#bfa986]">
              {preview ? preview.description : 'Dica: Óleo Luminoso + Resina cria Óleo Solar para o lampião'}
            </div>
          </div>
          <button
            type="button"
            disabled={!canMix}
            onClick={handleMix}
            className={`cursor-pointer border px-5 py-2.5 text-sm font-semibold transition-colors ${
              canMix
                ? 'border-[#f0b467] bg-[#c97e32] text-[#090d1a] hover:bg-[#e09443]'
                : 'cursor-not-allowed border-[#4a3a2a] bg-[#2a2119] text-[#7a6b58]'
            }`}
          >
            Misturar
          </button>
        </div>

        {/* Crafted Loose Potions Summary */}
        <div className="mt-3 border-t border-[#3b2c1e] pt-2.5 text-xs text-[#cbb899]">
          <div className="mb-1 text-[11px] text-[#9e8a6c]">Poções Soltas (Prontas para Embalar)</div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            {(['elixir_orvalho', 'tonico_nevoa', 'essencia_cinzas'] as PotionId[]).map((pid) => (
              <span key={pid} className="font-mono-tabular text-[#9ae3b4]">
                {POTION_NAMES[pid]}: {hud.craftedPotions[pid]}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
