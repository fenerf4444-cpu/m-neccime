import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChartSpline, LayoutGrid, LucideIcon, MessageCircle, Orbit, Sun } from 'lucide-react';
import iconTodayImg from '../assets/optimized/collage_sun_tarot.webp';
import iconOracleImg from '../assets/optimized/nav_icon_oracle.webp';
import iconChartImg from '../assets/optimized/nav_icon_chart.webp';
import iconTarotImg from '../assets/optimized/collage_moon_tarot.webp';
import iconAnalysisImg from '../assets/optimized/collage_oracle_muse.webp';
import iconTimelineImg from '../assets/optimized/nav_icon_timeline.webp';
import iconSystemsImg from '../assets/optimized/nav_icon_systems.webp';
import iconCelebrityImg from '../assets/optimized/nav_icon_celebrity.webp';
import iconDreamImg from '../assets/optimized/nav_icon_dream.webp';
import iconArchiveImg from '../assets/optimized/nav_icon_archive.webp';
import { playAstrolabeTick } from '../services/ambientAudioService';
import { useBackToClose } from '../hooks/useBackToClose';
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
  | 'dreams'
  | 'archive'
  | 'reminders';

export interface WorkspaceTabDef {
  id: WorkspaceTabId;
  desktopLabel: string;
  mobileLabel: string;
  imgSrc: string;
  /** What the person gets there, for the "Keşfet" sheet. */
  line?: string;
}

export const PRIMARY_WORKSPACE_TABS: WorkspaceTabDef[] = [
  { id: 'today', desktopLabel: 'Bugün', mobileLabel: 'Bugün', imgSrc: iconTodayImg },
  { id: 'analysis', desktopLabel: 'Analiz', mobileLabel: 'Analiz', imgSrc: iconAnalysisImg },
  { id: 'chat', desktopLabel: 'Fal Odası', mobileLabel: 'Fal', imgSrc: iconOracleImg },
  { id: 'stage', desktopLabel: 'Harita', mobileLabel: 'Harita', imgSrc: iconChartImg },
  { id: 'tarot', desktopLabel: 'Tarot', mobileLabel: 'Tarot', imgSrc: iconTarotImg, line: 'Kart seç, cevabını gör' },
  { id: 'timeline', desktopLabel: 'Zamanlar', mobileLabel: 'Zaman', imgSrc: iconTimelineImg, line: 'Bugün, bu hafta, bu yıl' },
  { id: 'systems', desktopLabel: '10 Sistem', mobileLabel: 'Sistem', imgSrc: iconSystemsImg, line: 'Hint, Çin, Maya, Osmanlı' },
  { id: 'magazine', desktopLabel: 'Ünlü İkizin', mobileLabel: 'Ünlü', imgSrc: iconCelebrityImg, line: 'Haritan kime benziyor?' },
  { id: 'dreams', desktopLabel: 'Rüya Günlüğü', mobileLabel: 'Rüya', imgSrc: iconDreamImg, line: 'Yaz, ne anlattığını gör' },
  { id: 'archive', desktopLabel: 'Arşiv', mobileLabel: 'Arşiv', imgSrc: iconArchiveImg, line: 'Eski soruların, cevapların' },
];

/** Always within reach of the thumb; the rest opens from "Keşfet". */
const MAIN_TABS: { id: WorkspaceTabId; label: string; Icon: LucideIcon }[] = [
  { id: 'today', label: 'Bugün', Icon: Sun },
  { id: 'analysis', label: 'Analiz', Icon: ChartSpline },
  { id: 'chat', label: 'Fal', Icon: MessageCircle },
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
  useBackToClose(showMore, () => setShowMore(false));
  const isMoreActive = !isEditingBirth && MORE_TABS.some((t) => t.id === activeTab);

  const select = (id: WorkspaceTabId) => {
    hapticTick();
    playAstrolabeTick('house');
    setShowMore(false);
    onSelectTab(id);
  };
  const buttonClass = (active: boolean) =>
    `relative h-[60px] flex flex-col items-center justify-center gap-1 text-[12px] font-semibold transition-colors cursor-pointer ${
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
              className="fixed inset-x-0 bottom-0 z-30 rounded-t-3xl bg-[#101728] px-4 pt-3 pb-[calc(76px+env(safe-area-inset-bottom))] grid grid-cols-2 gap-3"
            >
              <span aria-hidden="true" className="col-span-2 mx-auto mb-1 w-10 h-1 rounded-full bg-[#F4EFE0]/24" />
              {MORE_TABS.map((tab, i) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => select(tab.id)}
                  className={`relative rounded-3xl overflow-hidden p-4 flex flex-col justify-end text-left cursor-pointer bg-[#1A2440] ${
                    i === 0 ? 'col-span-2 min-h-32' : 'min-h-28'
                  } ${activeTab === tab.id ? 'ring-2 ring-[#F2D680]' : ''}`}
                >
                  {i === 0 ? (
                    <>
                      <img src={tab.imgSrc} alt="" className="absolute inset-0 w-full h-full object-cover object-[50%_38%]" />
                      <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_right,rgba(6,10,20,0.92)_18%,rgba(6,10,20,0.1)_80%)]" />
                    </>
                  ) : (
                    <img src={tab.imgSrc} alt="" className="w-11 h-11 mb-2.5 rounded-xl object-cover" />
                  )}
                  <span className="relative block font-retro text-lg leading-tight font-semibold text-[#FFF8E3]">{tab.desktopLabel}</span>
                  <span className="relative block text-[13px] leading-snug text-[#D8D2C2]">
                    {tab.id === 'archive' && archiveCount > 0 ? `${archiveCount} kayıt` : tab.line}
                  </span>
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <nav
        aria-label="Alt menü"
        className="fixed bottom-0 inset-x-0 z-40 bg-[#080D19]/88 backdrop-blur-xl pb-safe"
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
