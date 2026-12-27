import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Layers, LayoutGrid, LucideIcon, MessageCircle, Orbit, Sun } from 'lucide-react';
import iconTodayImg from '../assets/optimized/collage_sun_tarot.webp';
import iconOracleImg from '../assets/optimized/nav_icon_oracle.webp';
import iconChartImg from '../assets/optimized/nav_icon_chart.webp';
import iconTarotImg from '../assets/optimized/nav_icon_tarot.webp';
import iconAnalysisImg from '../assets/optimized/collage_oracle_muse.webp';
import iconTimelineImg from '../assets/optimized/nav_icon_timeline.webp';
import iconSystemsImg from '../assets/optimized/nav_icon_systems.webp';
import iconCelebrityImg from '../assets/optimized/nav_icon_celebrity.webp';
import iconArchiveImg from '../assets/optimized/nav_icon_archive.webp';
import { playAstrolabeTick } from '../services/ambientAudioService';
import { hapticTick } from '../services/hapticService';

export type WorkspaceTabId =
  | 'today'
  | 'chat'
  | 'stage'
  | 'tarot'
  | 'analysis'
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

export const PRIMARY_WORKSPACE_TABS: WorkspaceTabDef[] = [
  { id: 'today', desktopLabel: 'Bugün', mobileLabel: 'Bugün', imgSrc: iconTodayImg },
  { id: 'chat', desktopLabel: 'Fal Odası', mobileLabel: 'Fal', imgSrc: iconOracleImg },
  { id: 'stage', desktopLabel: 'Harita', mobileLabel: 'Harita', imgSrc: iconChartImg },
  { id: 'tarot', desktopLabel: 'Tarot', mobileLabel: 'Tarot', imgSrc: iconTarotImg },
  { id: 'analysis', desktopLabel: 'Analiz', mobileLabel: 'Analiz', imgSrc: iconAnalysisImg },
  { id: 'timeline', desktopLabel: 'Zamanlar', mobileLabel: 'Zaman', imgSrc: iconTimelineImg },
  { id: 'systems', desktopLabel: '6 Sistem', mobileLabel: 'Sistem', imgSrc: iconSystemsImg },
  { id: 'magazine', desktopLabel: 'Ünlü İkizin', mobileLabel: 'Ünlü', imgSrc: iconCelebrityImg },
  { id: 'archive', desktopLabel: 'Arşiv', mobileLabel: 'Arşiv', imgSrc: iconArchiveImg },
];

/** Always within reach of the thumb; the rest opens from "Keşfet". */
const MAIN_TABS: { id: WorkspaceTabId; label: string; Icon: LucideIcon }[] = [
  { id: 'today', label: 'Bugün', Icon: Sun },
  { id: 'chat', label: 'Fal', Icon: MessageCircle },
  { id: 'tarot', label: 'Tarot', Icon: Layers },
  { id: 'stage', label: 'Harita', Icon: Orbit },
];
const MORE_TABS = PRIMARY_WORKSPACE_TABS.filter((t) => !MAIN_TABS.some((m) => m.id === t.id));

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
  const [showMore, setShowMore] = useState(false);
  const isMoreActive = !isEditingBirth && MORE_TABS.some((t) => t.id === activeTab);

  const select = (id: WorkspaceTabId) => {
    hapticTick();
    playAstrolabeTick('house');
    setShowMore(false);
    onSelectTab(id);
  };
  const buttonClass = (active: boolean) =>
    `relative h-[54px] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
      active ? 'text-[#F2D680]' : 'text-[#9AA2A5] hover:text-[#F4EFE0]'
    }`;
  const marker = (
    <motion.span
      layoutId="nav-marker"
      aria-hidden="true"
      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
      className="absolute top-0 inset-x-5 h-[2px] rounded-full bg-[#F2D680]"
    />
  );

  return (
    <div className="lg:hidden">
      <AnimatePresence>
        {showMore && (
          <>
            <motion.button
              type="button"
              aria-label="Menüyü kapat"
              onClick={() => setShowMore(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-30 bg-[#05090D]/75 cursor-pointer"
            />
            <motion.div
              id="nav-more"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              className="fixed inset-x-0 bottom-0 z-30 rounded-t-3xl bg-[#0C161C] px-4 pt-5 pb-[calc(70px+env(safe-area-inset-bottom))] grid grid-cols-2 gap-2"
            >
              {MORE_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => select(tab.id)}
                  className={`min-h-16 px-3 rounded-2xl flex items-center gap-3 text-left text-[15px] font-semibold cursor-pointer ${
                    activeTab === tab.id ? 'bg-[#D4AF37]/16 text-[#F2D680]' : 'text-[#F4EFE0] hover:bg-[#F4EFE0]/6'
                  }`}
                >
                  <img src={tab.imgSrc} alt="" className="w-10 h-10 rounded-xl object-cover shrink-0" />
                  <span>
                    {tab.desktopLabel}
                    {tab.id === 'archive' && archiveCount > 0 && (
                      <span className="block text-xs font-medium text-[#9AA2A5]">{archiveCount} kayıt</span>
                    )}
                  </span>
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <nav
        aria-label="Alt menü"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-[#D4AF37]/24 bg-[#060C11]/95 backdrop-blur-xl pb-safe"
      >
        <div className="grid grid-cols-5">
          {MAIN_TABS.map(({ id, label, Icon }) => {
            const isActive = !isEditingBirth && activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => select(id)}
                className={buttonClass(isActive)}
              >
                {isActive && marker}
                <Icon className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.2 : 1.7} />
                {label}
              </button>
            );
          })}
          <button
            type="button"
            aria-expanded={showMore}
            aria-controls="nav-more"
            onClick={() => {
              hapticTick();
              setShowMore((open) => !open);
            }}
            className={buttonClass(isMoreActive || showMore)}
          >
            {isMoreActive && marker}
            <LayoutGrid className="w-[22px] h-[22px]" strokeWidth={isMoreActive ? 2.2 : 1.7} />
            Keşfet
          </button>
        </div>
      </nav>
    </div>
  );
};
