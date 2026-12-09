import React from 'react';
import { SHOP_CATALOG } from '../game/townCatalog';
import type { HudSnapshot, ShopId } from '../game/types';

interface TownDialogueModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onBuyOffer: (shopId: ShopId, offerId: string) => void;
  onConfirmDelivery: () => void;
}

export const TownDialogueModal: React.FC<TownDialogueModalProps> = ({
  hud,
  onClose,
  onBuyOffer,
  onConfirmDelivery,
}) => {
  const dlg = hud.activeDialogue;
  if (!dlg) return null;

  if (dlg.kind === 'shop') {
    const shop = SHOP_CATALOG[dlg.shopId];
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080a12]/80 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shop-dialogue-title"
          className="w-full max-w-xl border-2 border-[#755436] bg-[#1a1513] p-6 text-[#efe2c8] shadow-2xl"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#4a3625] pb-3">
            <div>
              <div className="text-[11px] font-semibold tracking-wide text-[#e09d4c]">
                {dlg.townName} · {dlg.keeperName}
              </div>
              <h2
                id="shop-dialogue-title"
                className="mt-0.5 font-display text-2xl font-bold text-[#f4dfba]"
              >
                {dlg.shopName}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="border border-[#5e442c] bg-[#261d17] px-3 py-1.5 font-mono-tabular text-xs font-semibold text-[#f5c77e]">
                {hud.barkCoins} cascas
              </div>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 cursor-pointer whitespace-nowrap border border-[#6e5035] bg-[#2c2119] px-3 py-1.5 font-mono-tabular text-xs text-[#e6d2b0] hover:border-[#e09d4c]"
              >
                Fechar [E / Esc]
              </button>
            </div>
          </div>

          <blockquote className="mt-4 border-l-2 border-[#c78642] bg-[#231b17] px-4 py-3 text-sm italic leading-relaxed text-[#e8d9c0]">
            "{dlg.greeting}"
          </blockquote>

          <div className="mt-4 flex flex-col gap-3">
            {shop.offers.map((offer) => {
              const available = offer.isAvailable(hud.upgrades, hud.consumables);
              const canAfford = hud.barkCoins >= offer.cost;
              const canBuy = available && canAfford;
              const status = offer.statusLabel(hud.upgrades, hud.consumables);

              return (
                <div
                  key={offer.id}
                  className="flex flex-wrap items-center justify-between gap-3 border border-[#54402d] bg-[#241c17] p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-semibold text-[#f7e7c8]">{offer.name}</span>
                      <span className="font-mono-tabular text-[11px] text-[#9ec4ff]">
                        {status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-snug text-[#cbb899]">{offer.effectText}</p>
                  </div>

                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => onBuyOffer(shop.id, offer.id)}
                    className={`shrink-0 cursor-pointer whitespace-nowrap border px-4 py-2 font-mono-tabular text-xs font-semibold transition-colors ${
                      canBuy
                        ? 'border-[#f0b467] bg-[#c97e32] text-[#090d1a] hover:bg-[#e09443]'
                        : 'cursor-not-allowed border-[#4a3a2a] bg-[#2a2119] text-[#7a6b58]'
                    }`}
                  >
                    {!available ? 'Esgotado' : `Comprar (${offer.cost} cascas)`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Recipient delivery dialogue
  const order = hud.deliveries.find((d) => d.id === dlg.orderId);
  const looseCount = order ? hud.craftedPotions[order.potionId] : 0;
  const packedCount = order ? hud.packedBoxes[order.townId] : 0;
  const canDeliver = Boolean(order && !order.delivered && packedCount > 0);
  const packedLabel = order ? `Caixa Embalada [${order.townName}]` : 'Caixa Embalada';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080a12]/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recipient-dialogue-title"
        className="w-full max-w-lg border-2 border-[#597562] bg-[#141a18] p-6 text-[#efe2c8] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#34473d] pb-3">
          <div>
            <div className="text-[11px] font-semibold tracking-wide text-[#7ed6a3]">
              {dlg.townName} · Entrega {order?.orderNumber ?? ''}
            </div>
            <h2
              id="recipient-dialogue-title"
              className="mt-0.5 font-display text-2xl font-bold text-[#f4dfba]"
            >
              {dlg.recipientName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 cursor-pointer whitespace-nowrap border border-[#4a6354] bg-[#1e2924] px-3 py-1.5 font-mono-tabular text-xs text-[#d6eadf] hover:border-[#7ed6a3]"
          >
            Fechar [E / Esc]
          </button>
        </div>

        <blockquote className="mt-4 border-l-2 border-[#7ed6a3] bg-[#1b2420] px-4 py-3 text-sm italic leading-relaxed text-[#e6efe9]">
          "{dlg.greeting}"
        </blockquote>

        {order && (
          <div className="mt-4 border border-[#3c5246] bg-[#1a221f] p-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-[#9ae3b4]">{packedLabel}</span>
              <span className="font-mono-tabular text-xs text-[#e39654]">{order.tag}</span>
            </div>
            <div className="mt-1 text-xs text-[#b5c7bd]">
              Conteúdo: {order.potionName} ({order.recipeLabel})
            </div>
            <div className="mt-2 font-mono-tabular text-xs text-[#d8e6de]">
              {order.delivered
                ? 'Encomenda já entregue hoje.'
                : packedCount > 0
                ? `Lacrada na mochila (${packedCount}x) — pronta para entrega!`
                : looseCount > 0
                ? `Poção solta na bolsa (${looseCount}x) — embale e lacre na Estação de Embalagem da cabana antes de entregar!`
                : 'Misture a poção no Caldeirão e lacre a caixa na Estação de Embalagem.'}
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="font-mono-tabular text-xs text-[#f5c77e]">
            Saldo: {hud.barkCoins} cascas
          </div>
          <button
            type="button"
            disabled={!canDeliver}
            onClick={onConfirmDelivery}
            className={`shrink-0 cursor-pointer whitespace-nowrap border px-4 py-2.5 text-xs font-semibold transition-colors ${
              canDeliver
                ? 'border-[#8df0b8] bg-[#3aa36b] text-[#08120c] hover:bg-[#4dbf81]'
                : 'cursor-not-allowed border-[#34453c] bg-[#1b2420] text-[#708579]'
            }`}
          >
            {order?.delivered
              ? 'Entregue'
              : packedCount > 0
              ? 'Entregar Caixa Embalada & Receber'
              : 'Exige Caixa Embalada'}
          </button>
        </div>
      </div>
    </div>
  );
};
