import React, { useEffect, useState } from 'react';
import {
  BADGE_DEFINITIONS,
  type AchievementAccountState,
  type BadgeCategory,
} from '../game/achievements';
import type { AuthAccountSummary } from '../game/cloudSave';
import { PixelBadgeIcon, PixelTrophyIcon } from './PixelBadgeIcon';

interface AchievementsModalProps {
  open: boolean;
  achievements: AchievementAccountState;
  account: AuthAccountSummary | null;
  onClose: () => void;
}

type CategoryFilter = 'all' | BadgeCategory;

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  open,
  achievements,
  account,
  onClose,
}) => {
  const [filter, setFilter] = useState<CategoryFilter>('all');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const unlockedSet = new Set(achievements.unlockedIds);
  const totalCount = BADGE_DEFINITIONS.length;
  const unlockedCount = unlockedSet.size;
  const visibleBadges =
    filter === 'all'
      ? BADGE_DEFINITIONS
      : BADGE_DEFINITIONS.filter((b) => b.category === filter);

  const explorationCount = BADGE_DEFINITIONS.filter(
    (b) => b.category === 'exploracao' && unlockedSet.has(b.id)
  ).length;
  const alchemyCount = BADGE_DEFINITIONS.filter(
    (b) => b.category === 'alquimia' && unlockedSet.has(b.id)
  ).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="achievements-modal-title"
        className="ps1-wood-panel font-pixel flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden p-5 sm:p-6"
      >
        <div className="ps1-wood-divider flex items-start justify-between gap-3 border-b-2 pb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <PixelTrophyIcon size={22} gold={unlockedCount > 0} />
              <h2
                id="achievements-modal-title"
                className="text-xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000] sm:text-2xl"
              >
                Conquistas & Distintivos
              </h2>
            </div>
            <p className="mt-1 text-xs text-white/90 sm:text-sm">
              {unlockedCount}/{totalCount} desbloqueados ·{' '}
              {account
                ? `Sincronizado na conta (${account.displayName})`
                : 'Progresso local (Modo Convidado)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ps1-wood-btn shrink-0 cursor-pointer whitespace-nowrap px-3 py-1 text-xs font-bold text-white"
          >
            Fechar
          </button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`${
              filter === 'all' ? 'ps1-wood-btn-selected' : 'ps1-wood-btn'
            } cursor-pointer whitespace-nowrap px-2 py-2 text-xs font-bold sm:text-sm`}
          >
            Todos ({unlockedCount}/{totalCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('exploracao')}
            className={`${
              filter === 'exploracao' ? 'ps1-wood-btn-selected' : 'ps1-wood-btn'
            } cursor-pointer whitespace-nowrap px-2 py-2 text-xs font-bold sm:text-sm`}
          >
            Exploração ({explorationCount}/6)
          </button>
          <button
            type="button"
            onClick={() => setFilter('alquimia')}
            className={`${
              filter === 'alquimia' ? 'ps1-wood-btn-selected' : 'ps1-wood-btn'
            } cursor-pointer whitespace-nowrap px-2 py-2 text-xs font-bold sm:text-sm`}
          >
            Alquimia ({alchemyCount}/6)
          </button>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {visibleBadges.map((badge) => {
              const unlocked = unlockedSet.has(badge.id);
              const categoryLabel =
                badge.category === 'exploracao' ? 'Exploração' : 'Alquimia';
              const statusText = badge.progressLabel(achievements.stats, unlocked);

              return (
                <div
                  key={badge.id}
                  className={`ps1-wood-box flex items-start gap-3 p-3.5 ${
                    unlocked ? 'border-[#ffd966]/70' : 'opacity-80'
                  }`}
                >
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center border-2 ${
                      unlocked
                        ? 'border-[#ffd966] bg-[#2a170b]'
                        : 'border-[#120904] bg-[#160c05]'
                    }`}
                  >
                    <PixelBadgeIcon id={badge.id} unlocked={unlocked} size={34} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm font-bold leading-snug ${
                        unlocked ? 'text-[#ffd966]' : 'text-white/75'
                      }`}
                    >
                      {badge.title}
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-white/80">
                      {categoryLabel} · {unlocked ? 'Desbloqueado' : statusText}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/90">
                      {badge.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="ps1-wood-divider mt-4 border-t-2 pt-3 text-center text-xs text-white/80">
          {account
            ? 'Os seus distintivos ficam guardados na conta e mantêm-se ao iniciar um Novo Turno.'
            : 'Entre ou registe uma conta para guardar os seus distintivos na nuvem.'}
        </div>
      </div>
    </div>
  );
};
