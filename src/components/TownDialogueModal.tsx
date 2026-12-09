import React from 'react';
import { SHOP_CATALOG } from '../game/townCatalog';
import type { HudSnapshot, ShopId } from '../game/types';
import { WaxSeal } from './WaxSeal';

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
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d0704]/80 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shop-dialogue-title"
          className="wood-frame w-full max-w-2xl p-2.5"
        >
          <div className="parchment-sheet p-6">
            <WaxSeal className="absolute -right-3 -top-3" />

            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 parchment-divider pb-3">
              <div>
                <div className="text-sm font-bold tracking-wide text-[#6b3416]">
                  {dlg.townName} · {dlg.keeperName}
                </div>
                <h2
                  id="shop-dialogue-title"
                  className="mt-0.5 font-display text-2xl font-extrabold text-[#2b1b0e]"
                >
                  {dlg.shopName}
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <div className="parchment-note px-3.5 py-1.5 font-mono-tabular text-sm font-bold text-[#6e380d]">
                  {hud.barkCoins} moedas de casca
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-wood shrink-0 cursor-pointer whitespace-nowrap px-3.5 py-2 text-sm font-bold"
                >
                  Fechar [E / Esc]
                </button>
              </div>
            </div>

            <blockquote className="parchment-note font-hand mt-4 px-4 py-3 text-base italic leading-relaxed text-[#2b1b0e]">
              “{dlg.greeting}”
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
                    className="parchment-note flex flex-wrap items-center justify-between gap-3 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="text-base font-bold text-[#2b1b0e]">{offer.name}</span>
                        <span className="font-mono-tabular text-sm font-bold text-[#6b3416]">
                          · {status}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-snug text-[#452c17]">{offer.effectText}</p>
                    </div>

                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onBuyOffer(shop.id, offer.id)}
                      className={`shrink-0 whitespace-nowrap px-4 py-2 text-sm font-bold ${
                        canBuy ? 'btn-wax cursor-pointer' : 'btn-disabled-rustic'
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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d0704]/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recipient-dialogue-title"
        className="wood-frame w-full max-w-xl p-2.5"
      >
        <div className="parchment-sheet p-6">
          <WaxSeal className="absolute -right-3 -top-3" />

          <div className="flex items-start justify-between gap-4 border-b-2 parchment-divider pb-3">
            <div>
              <div className="text-sm font-bold tracking-wide text-[#245937]">
                {dlg.townName} · Entrega #{order?.orderNumber ?? ''}
              </div>
              <h2
                id="recipient-dialogue-title"
                className="mt-0.5 font-display text-2xl font-extrabold text-[#2b1b0e]"
              >
                {dlg.recipientName}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="btn-wood shrink-0 cursor-pointer whitespace-nowrap px-3.5 py-2 text-sm font-bold"
            >
              Fechar [E / Esc]
            </button>
          </div>

          <blockquote className="parchment-note font-hand mt-4 px-4 py-3 text-base italic leading-relaxed text-[#2b1b0e]">
            “{dlg.greeting}”
          </blockquote>

          {order && (
            <div className="parchment-note mt-4 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-base font-bold text-[#2b1b0e]">{packedLabel}</span>
                <span className="font-mono-tabular text-sm font-bold text-[#6e380d]">
                  {order.tag}
                </span>
              </div>
              <div className="mt-1.5 text-sm font-bold text-[#3d2613]">
                Conteúdo: <span className="text-[#1f5932]">{order.potionName}</span> ({order.recipeLabel})
              </div>
              <div className="mt-2 font-mono-tabular text-sm text-[#4a2f18]">
                {packedCount > 0
                  ? `Lacrada na mochila (${packedCount}x) — pressione [5] para segurar visível na tela ou entregue abaixo!`
                  : looseCount > 0
                  ? `Poção solta na bolsa (${looseCount}x) — embale e lacre na Estação de Embalagem da cabana antes de entregar!`
                  : 'Misture a poção no Caldeirão e lacre a caixa na Estação de Embalagem.'}
              </div>
            </div>
          )}

          <div className="mt-5 flex items-center justify-between gap-3">
            <div className="font-mono-tabular text-base font-bold text-[#6e380d]">
              Saldo: {hud.barkCoins} moedas de casca
            </div>
            <button
              type="button"
              disabled={!canDeliver}
              onClick={onConfirmDelivery}
              className={`shrink-0 whitespace-nowrap px-5 py-2.5 text-sm font-bold ${
                canDeliver ? 'btn-wax cursor-pointer' : 'btn-disabled-rustic'
              }`}
            >
              {packedCount > 0 ? 'Entregar Caixa Embalada & Receber' : 'Exige Caixa Embalada'}
            </button>
          </div>
        </div>
      </div>
    );
  };
};
