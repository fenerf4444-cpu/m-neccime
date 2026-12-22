import React from 'react';
import iconOracleImg from '../assets/optimized/nav_icon_oracle.webp';
import iconChartImg from '../assets/optimized/nav_icon_chart.webp';
import iconTarotImg from '../assets/optimized/nav_icon_tarot.webp';
import iconTimelineImg from '../assets/optimized/nav_icon_timeline.webp';
import iconSystemsImg from '../assets/optimized/nav_icon_systems.webp';
import iconCelebrityImg from '../assets/optimized/nav_icon_celebrity.webp';
import iconArchiveImg from '../assets/optimized/nav_icon_archive.webp';
import { playAstrolabeTick } from '../services/ambientAudioService';
import { hapticTick } from '../services/hapticService';

export type WorkspaceTabId =
  | 'chat'
  | 'stage'
  | 'tarot'
  | 'timeline'
  | 'systems'
  | 'magazine'
  | 'archive'
  | 'reminders';

export interface WorkspaceTabDef {
  id: WorkspaceTabId;
  desktopLabel: string;
  mobileLabel: string;
  imgSrc: string;
}

// Exact order: Fal -> Harita (2nd) -> Tarot (3rd) -> Zaman -> Sistem -> Ünlü -> Arşiv (Last)
export const PRIMARY_WORKSPACE_TABS: WorkspaceTabDef[] = [
  { id: 'chat', desktopLabel: 'Fal Odası', mobileLabel: 'Fal', imgSrc: iconOracleImg },
  { id: 'stage', desktopLabel: 'Harita', mobileLabel: 'Harita', imgSrc: iconChartImg },
  { id: 'tarot', desktopLabel: 'Tarot', mobileLabel: 'Tarot', imgSrc: iconTarotImg },
  { id: 'timeline', desktopLabel: 'Zamanlar', mobileLabel: 'Zaman', imgSrc: iconTimelineImg },
  { id: 'systems', desktopLabel: '6 Sistem', mobileLabel: 'Sistem', imgSrc: iconSystemsImg },
  { id: 'magazine', desktopLabel: 'Ünlü İkizin', mobileLabel: 'Ünlü', imgSrc: iconCelebrityImg },
  { id: 'archive', desktopLabel: 'Arşiv', mobileLabel: 'Arşiv', imgSrc: iconArchiveImg },
];

interface BottomNavBarProps {
  activeTab: WorkspaceTabId;
  isEditingBirth: boolean;
  archiveCount: number;
  onSelectTab: (tab: WorkspaceTabId) => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  isEditingBirth,
  archiveCount,
  onSelectTab,
}) => {
  return (
    <nav
      role="tablist"
      aria-label="Mobil Alt Menü"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#D4AF37]/24 bg-[#060C11]/92 backdrop-blur-xl pb-safe shadow-[0_-10px_28px_-10px_rgba(0,0,0,0.88)]"
    >
      <div className="grid grid-cols-7">
        {PRIMARY_WORKSPACE_TABS.map((tab) => {
          const isActive = !isEditingBirth && activeTab === tab.id;
          const badge = tab.id === 'archive' && archiveCount > 0 ? archiveCount : undefined;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                hapticTick();
                playAstrolabeTick('house');
                onSelectTab(tab.id);
              }}
              className={`relative h-[54px] px-0.5 pt-1 pb-0.5 flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#F2D680] bg-[#D4AF37]/12'
                  : 'text-[#8F9699] hover:text-[#F4EFE0]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-1.5 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#F2D680] to-transparent"
                />
              )}
              <img
                src={tab.imgSrc}
                alt={tab.mobileLabel}
                referrerPolicy="no-referrer"
                className={`w-[26px] h-[26px] rounded-lg object-cover shrink-0 transition-transform duration-150 border ${
                  isActive
                    ? 'border-[#F2D680] scale-105 shadow-[0_0_12px_rgba(212,175,55,0.55)]'
                    : 'border-[#D4AF37]/25 opacity-85'
                }`}
              />
              <span className="truncate max-w-full leading-none tracking-tight">
                {tab.mobileLabel}
              </span>
              {badge && (
                <span className="absolute top-0.5 right-0.5 min-w-[14px] h-3.5 px-1 rounded-full bg-[#D4AF37] text-[#060A0E] text-[9px] font-bold flex items-center justify-center leading-none">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
