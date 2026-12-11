import React, { useEffect, useState } from 'react';
import {
  BESTIARY_CATEGORIES,
  getBestiaryCategoryIndexRows,
  getBestiaryEntryForSpread,
  type BestiaryCategoryId,
  type BestiaryCategoryMeta,
} from '../game/bestiary';
import { adaptControlPromptText } from '../game/inputMode';
import type { BestiaryPageScreenRect, HudSnapshot } from '../game/types';

const CATEGORY_BY_ID: Record<BestiaryCategoryId, BestiaryCategoryMeta> =
  BESTIARY_CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat.id] = cat;
      return acc;
    },
    {} as Record<BestiaryCategoryId, BestiaryCategoryMeta>
  );

interface BestiaryBookOverlayProps {
  hud: HudSnapshot;
  onBestiaryPrevPage: () => void;
  onBestiaryNextPage: () => void;
  onBestiaryIndex: () => void;
  onBestiaryJumpToSpread: (spread: number) => void;
  onBestiaryCloseBook: () => void;
}

const COMPACT_BREAKPOINT_PX = 680;

function toPageBoxStyle(rect: BestiaryPageScreenRect): React.CSSProperties {
  return {
    left: `${rect.leftPct}%`,
    top: `${rect.topPct}%`,
    width: `${rect.widthPct}%`,
    height: `${rect.heightPct}%`,
  };
}

export const BestiaryBookOverlay: React.FC<BestiaryBookOverlayProps> = ({
  hud,
  onBestiaryPrevPage,
  onBestiaryNextPage,
  onBestiaryIndex,
  onBestiaryJumpToSpread,
  onBestiaryCloseBook,
}) => {
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const spread = hud.bestiaryBookSpread;
  const entry = spread === 0 ? null : getBestiaryEntryForSpread(spread);
  const discoveredSet = new Set(hud.bestiaryDiscoveredIds);
  const isDiscovered = entry !== null && discoveredSet.has(entry.id);
  const categoryRows = getBestiaryCategoryIndexRows(hud.bestiaryDiscoveredIds);
  const catMeta = entry ? CATEGORY_BY_ID[entry.category] : null;
  const bounds = hud.bestiaryPageBounds;

  const habitatLabel =
    entry?.kind === 'town' ? 'Região' : entry?.kind === 'resident' ? 'Cidade' : 'Local';
  const unknownHeading =
    entry?.kind === 'town'
      ? 'Cidade Desconhecida'
      : entry?.kind === 'resident'
      ? 'Morador Desconhecido'
      : 'Espécie Desconhecida';
  const unknownPrompt =
    entry?.kind === 'town'
      ? 'Fotografe esta cidade com a Câmera Polaroid [X] ao avistar sua placa ou construções para revelar atmosfera e encomendas.'
      : entry?.kind === 'resident'
      ? 'Fotografe este morador com a Câmera Polaroid [X] na cidade para revelar sua ficha, rotina e preferências.'
      : 'Fotografe este ser com a Câmera Polaroid [X] para revelar sua foto, comportamento e instruções.';
  const unknownClue = entry?.lockedHint
    ? `Dica: ${entry.lockedHint}.`
    : entry
    ? `Dica: procure em "${entry.habitat}".`
    : '';
  const tipTitleColor =
    entry?.category === 'hostile'
      ? '#7c1d18'
      : entry?.category === 'towns'
      ? '#1d4f6b'
      : entry?.category === 'residents'
      ? '#592e5e'
      : '#255331';

  const isCompactViewport = viewportWidth < COMPACT_BREAKPOINT_PX;

  if (isCompactViewport) {
    return (
      <div
        className="pointer-events-auto fixed inset-x-3 bottom-28 top-14 z-20 mx-auto flex max-w-[460px] flex-col overflow-y-auto border-4 border-[#3b2412] bg-[#f4e8cd] p-4 font-pixel text-[#1a0d05] shadow-[6px_6px_0px_#000000]"
        role="region"
        aria-label="Bestiário da Floresta"
      >
        <div className="mb-3 flex items-center justify-between gap-2 border-b-2 border-[#3b2412]/50 pb-2">
          <span className="text-xs font-bold uppercase tracking-wide text-[#4f3520]">
            {entry && catMeta
              ? `${catMeta.shortTitle} · #${String(entry.number).padStart(2, '0')}`
              : 'Bestiário · Índice'}
          </span>
          <div className="flex items-center gap-2">
            {spread > 0 && (
              <button
                type="button"
                onClick={onBestiaryIndex}
                className="cursor-pointer whitespace-nowrap border-2 border-[#3b2412] bg-[#eadbb8] px-2 py-1 text-xs font-bold uppercase text-[#1a0d05]"
              >
                Índice
              </button>
            )}
            <button
              type="button"
              onClick={onBestiaryCloseBook}
              className="cursor-pointer whitespace-nowrap border-2 border-[#3b2412] bg-[#3b2412] px-2 py-1 text-xs font-bold uppercase text-[#f6edd7]"
            >
              Fechar
            </button>
          </div>
        </div>

        {spread === 0 ? (
          <div className="flex flex-1 flex-col gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-wide text-[#1a0d05]">BESTIÁRIO</h2>
              <p className="text-xs font-bold uppercase tracking-wider text-[#5a3c22]">
                Diário da Floresta
              </p>
            </div>

            <div className="border-2 border-[#3b2412] bg-[#eadbb8] px-3 py-2 text-center">
              <div className="text-base font-bold text-[#1a0d05]">
                {hud.bestiaryDiscoveredCount} / {hud.bestiaryTotalCount}
              </div>
              <div className="text-[11px] font-bold uppercase text-[#4f3520]">
                Registros Catalogados
              </div>
            </div>

            <div className="space-y-2">
              {categoryRows.map((row) => (
                <button
                  key={row.category.id}
                  type="button"
                  onClick={() => onBestiaryJumpToSpread(row.startSpread)}
                  className="flex w-full cursor-pointer flex-col border-2 bg-[#eadbb8] p-2.5 text-left transition-colors hover:bg-[#e1cca0]"
                  style={{ borderColor: row.category.accentHex }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-sm font-bold"
                      style={{ color: row.category.accentHex }}
                    >
                      {row.category.title}
                    </span>
                    <span className="shrink-0 text-xs font-bold text-[#4f3520]">
                      Pág. {row.startSpread * 2}–{row.endSpread * 2 + 1}
                    </span>
                  </div>
                  <span className="mt-0.5 text-xs font-bold text-[#2b1a0c]">
                    {row.discoveredCount}/{row.totalCount} descobertos
                  </span>
                  <span className="mt-1 text-xs leading-snug text-[#4f3520]">
                    {row.category.subtitle}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : entry && catMeta ? (
          <div className="flex flex-1 flex-col gap-3">
            <div className="mx-auto flex w-44 -rotate-1 flex-col items-center border-2 border-[#4f3822] bg-[#faf4e4] p-2 pb-3 shadow-[3px_3px_0px_rgba(0,0,0,0.28)]">
              <div className="h-28 w-full overflow-hidden border border-[#2c1e12] bg-[#0b0a0e]">
                {isDiscovered && hud.bestiaryCurrentPhotoDataUrl ? (
                  <img
                    src={hud.bestiaryCurrentPhotoDataUrl}
                    alt={entry.name}
                    className="block h-full w-full object-cover [image-rendering:pixelated]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#09080c] text-2xl font-bold text-[#f3e8d2]">
                    ???
                  </div>
                )}
              </div>
              <span className="mt-2 text-center text-xs font-bold text-[#1a0d05]">
                {isDiscovered ? entry.name : '???'}
              </span>
            </div>

            {isDiscovered ? (
              <>
                <div>
                  <h2 className="text-base font-bold leading-snug text-[#1a0d05]">
                    {entry.name}
                  </h2>
                  <p className="mt-1 text-xs font-bold text-[#4f3520]">
                    {habitatLabel}: {entry.habitat}
                  </p>
                </div>

                <p className="border-t-2 border-[#3b2412]/40 pt-2 text-xs leading-relaxed text-[#241308]">
                  {entry.lore}
                </p>

                <div className="border-2 border-[#3b2412] bg-[#eadbb8] p-2.5">
                  <div
                    className="text-xs font-bold uppercase tracking-wide"
                    style={{
                      color: tipTitleColor,
                    }}
                  >
                    {entry.survivalTitle}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#1a0d05]">
                    {adaptControlPromptText(entry.survivalTip, hud.activeControlMode)}
                  </p>
                </div>
              </>
            ) : (
              <div className="space-y-2 border-t-2 border-[#3b2412]/40 pt-2">
                <h2 className="text-base font-bold text-[#2b1a0c]">???</h2>
                <p className="text-xs font-bold uppercase text-[#5a4128]">
                  {unknownHeading}
                </p>
                <p className="text-xs leading-relaxed text-[#2b1a0c]">
                  {adaptControlPromptText(unknownPrompt, hud.activeControlMode)}
                </p>
                <div className="border-2 border-[#3b2412]/70 bg-[#eadbb8] p-2.5 text-xs text-[#3a2513]">
                  {unknownClue}
                </div>
              </div>
            )}
          </div>
        ) : null}

        <div className="mt-4 flex items-center justify-between gap-2 border-t-2 border-[#3b2412]/50 pt-3">
          <button
            type="button"
            disabled={spread <= 0}
            onClick={onBestiaryPrevPage}
            className="min-h-[40px] cursor-pointer whitespace-nowrap border-2 border-[#3b2412] bg-[#eadbb8] px-3 py-1.5 text-xs font-bold text-[#1a0d05] disabled:opacity-40"
          >
            &lt; Pág. Ant.
          </button>
          <span className="text-xs font-bold text-[#4f3520]">
            {spread}/{hud.bestiaryBookTotalSpreads - 1}
          </span>
          <button
            type="button"
            disabled={spread >= hud.bestiaryBookTotalSpreads - 1}
            onClick={onBestiaryNextPage}
            className="min-h-[40px] cursor-pointer whitespace-nowrap border-2 border-[#3b2412] bg-[#eadbb8] px-3 py-1.5 text-xs font-bold text-[#1a0d05] disabled:opacity-40"
          >
            Próx. Pág. &gt;
          </button>
        </div>
      </div>
    );
  }

  if (!bounds) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden font-pixel text-[#1a0d05]"
      role="region"
      aria-label="Bestiário da Floresta"
    >
      {/* LEFT PAGE OVERLAY (aligned over 3D leftPagePlane) */}
      <div
        className="pointer-events-none fixed flex flex-col justify-between overflow-hidden px-[1.4%] py-[1.4%]"
        style={toPageBoxStyle(bounds.left)}
      >
        {spread === 0 ? (
          <>
            <div className="flex flex-1 flex-col justify-center gap-2.5 px-2 text-left sm:gap-3">
              <div className="border-b-2 border-[#3b2412]/70 pb-2 text-center">
                <h2 className="text-base font-bold tracking-wider text-[#1a0d05] lg:text-xl">
                  BESTIÁRIO
                </h2>
                <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-[#4f3520] lg:text-xs">
                  Diário da Floresta
                </p>
              </div>

              <div className="border-2 border-[#3b2412] bg-[#eadbb8]/85 px-2.5 py-2 text-center">
                <div className="text-sm font-bold leading-tight text-[#1a0d05] lg:text-base">
                  {hud.bestiaryDiscoveredCount} / {hud.bestiaryTotalCount}
                </div>
                <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-[#4f3520] lg:text-xs">
                  Registros Catalogados
                </div>
              </div>

              <ul className="space-y-1.5 text-[11px] leading-[1.42] text-[#241308] lg:text-[13px]">
                <li>
                  •{' '}
                  {adaptControlPromptText(
                    'Use a Câmera [X] para registrar seres, cidades e moradores.',
                    hud.activeControlMode
                  )}
                </li>
                <li>• Fotos entram no diário e vão para o mural da cabana.</li>
                <li>• Clique nas páginas para folhear o livro.</li>
                <li>
                  •{' '}
                  {adaptControlPromptText(
                    'Aperte [Z] para abrir ou guardar o livro.',
                    hud.activeControlMode
                  )}
                </li>
              </ul>
            </div>

            <div className="px-2 text-[11px] font-bold text-[#4f3520] lg:text-xs">
              Pág. 0
            </div>
          </>
        ) : entry && catMeta ? (
          <>
            {/* Top header clearing 3D masking tape */}
            <div className="flex items-center justify-between gap-2 px-2 pt-0.5 text-[11px] font-bold uppercase tracking-wide text-[#4f3520] lg:text-xs">
              <span className="truncate">{catMeta.shortTitle}</span>
              <span className="shrink-0">#{String(entry.number).padStart(2, '0')}</span>
            </div>

            {/* Center remains transparent so 3D Polaroid, masking tape & silhouette show cleanly */}
            <div className="relative flex-1">
              <div className="absolute left-1/2 top-[76%] w-[56%] -translate-x-1/2 -translate-y-1/2 -rotate-[1.72deg] text-center">
                <span className="block break-words text-[10px] font-bold leading-[1.2] text-[#1a0d05] lg:text-xs">
                  {isDiscovered ? entry.name : '???'}
                </span>
              </div>
            </div>

            {/* Bottom page number clearing 3D Polaroid lower border */}
            <div className="px-2 text-[11px] font-bold text-[#4f3520] lg:text-xs">
              Pág. {spread * 2}
            </div>
          </>
        ) : null}
      </div>

      {/* RIGHT PAGE OVERLAY (aligned over 3D rightPagePlane) */}
      <div
        className="pointer-events-none fixed flex flex-col justify-between overflow-hidden px-[1.4%] py-[1.4%]"
        style={toPageBoxStyle(bounds.right)}
      >
        {spread === 0 ? (
          <>
            <div className="flex min-h-0 flex-1 flex-col gap-1.5 px-2">
              <div className="shrink-0 border-b-2 border-[#3b2412]/70 pb-1 text-center">
                <h2 className="text-sm font-bold tracking-wider text-[#1a0d05] lg:text-base">
                  ÍNDICE
                </h2>
                <p className="text-[9.5px] font-bold uppercase tracking-wide text-[#4f3520] lg:text-[11px]">
                  Selecione uma Categoria
                </p>
              </div>

              <div className="pointer-events-auto flex min-h-0 flex-1 flex-col justify-evenly gap-1 overflow-y-auto py-0.5">
                {categoryRows.map((row) => (
                  <button
                    key={row.category.id}
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      onBestiaryJumpToSpread(row.startSpread);
                    }}
                    className="pointer-events-auto flex w-full shrink-0 cursor-pointer flex-col border-2 bg-[#eadbb8]/92 px-2 py-1 text-left transition-colors hover:bg-[#e1cca0] active:translate-y-[1px] lg:px-2.5 lg:py-1.5"
                    style={{ borderColor: row.category.accentHex }}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className="truncate text-[11px] font-bold leading-tight lg:text-[13px]"
                        style={{ color: row.category.accentHex }}
                      >
                        {row.category.title}
                      </span>
                      <span className="shrink-0 text-[9.5px] font-bold text-[#4f3520] lg:text-[10.5px]">
                        Pág. {row.startSpread * 2}–{row.endSpread * 2 + 1}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <span className="text-[9.5px] font-bold text-[#241308] lg:text-[10.5px]">
                        {row.discoveredCount}/{row.totalCount} descobertos
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[9px] leading-tight text-[#4f3520] lg:text-[10.5px]">
                      {row.category.subtitle}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 px-2 text-[10px] font-bold text-[#4f3520] lg:text-xs">
              <span className="truncate">
                {adaptControlPromptText(
                  'Clique na página para folhear · [Z] Fechar',
                  hud.activeControlMode
                )}
              </span>
              <span className="shrink-0">Pág. 1</span>
            </div>
          </>
        ) : entry && catMeta ? (
          <>
            <div className="flex items-center justify-between gap-2 px-2 pt-0.5">
              {isDiscovered ? (
                <span
                  className="border-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide lg:text-[11px]"
                  style={{
                    borderColor: catMeta.accentHex,
                    color: catMeta.accentHex,
                  }}
                >
                  {catMeta.shortTitle}
                </span>
              ) : (
                <span className="border-2 border-[#6a5844] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#5a4128] lg:text-[11px]">
                  Desconhecido
                </span>
              )}

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  onBestiaryIndex();
                }}
                className="pointer-events-auto cursor-pointer whitespace-nowrap border-2 border-[#3b2412] bg-[#eadbb8]/92 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#1a0d05] transition-colors hover:bg-[#dfc999] lg:text-[11px]"
              >
                Índice
              </button>
            </div>

            {isDiscovered ? (
              <div className="flex flex-1 flex-col justify-center gap-2 px-2 py-1.5">
                <div>
                  <h2 className="text-sm font-bold leading-snug text-[#1a0d05] lg:text-base">
                    {entry.name}
                  </h2>
                  <p className="mt-1 text-[11px] font-bold leading-snug text-[#4f3520] lg:text-xs">
                    {habitatLabel}: {entry.habitat}
                  </p>
                </div>

                <div className="border-t-2 border-[#3b2412]/45 pt-2">
                  <p className="text-[11px] leading-[1.44] text-[#241308] lg:text-[13px]">
                    {entry.lore}
                  </p>
                </div>

                <div className="border-2 border-[#3b2412]/80 bg-[#eadbb8]/85 px-2.5 py-2">
                  <div
                    className="text-[10px] font-bold uppercase tracking-wide lg:text-xs"
                    style={{
                      color: tipTitleColor,
                    }}
                  >
                    {entry.survivalTitle}
                  </div>
                  <p className="mt-1 text-[11px] leading-[1.4] text-[#1a0d05] lg:text-[12.5px]">
                    {adaptControlPromptText(entry.survivalTip, hud.activeControlMode)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-center gap-2.5 px-2 py-2">
                <div>
                  <h2 className="text-lg font-bold text-[#2b1a0c] lg:text-xl">???</h2>
                  <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wide text-[#5a4128] lg:text-xs">
                    {unknownHeading}
                  </p>
                </div>

                <div className="border-t-2 border-[#3b2412]/40 pt-2">
                  <p className="text-[11.5px] leading-[1.48] text-[#2b1a0c] lg:text-[13px]">
                    {adaptControlPromptText(unknownPrompt, hud.activeControlMode)}
                  </p>
                </div>

                <div className="border-2 border-[#3b2412]/75 bg-[#eadbb8]/80 px-2.5 py-2 text-[11px] leading-[1.42] text-[#3a2513] lg:text-xs">
                  {unknownClue}
                </div>
              </div>
            )}

            <div className="px-2 text-right text-[11px] font-bold text-[#4f3520] lg:text-xs">
              Pág. {spread * 2 + 1}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};
