import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Cloud,
  CloudCheck,
  LucideIcon,
  Music2,
  SlidersHorizontal,
  ShieldCheck,
  UserCog,
  Volume2,
} from 'lucide-react';
import { hapticTick } from '../services/hapticService';
import { useBackToClose } from '../hooks/useBackToClose';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  ambientEnabled: boolean;
  onToggleAmbient: () => void;
  onOpenBirthModal: () => void;
  onOpenReminders?: () => void;
  dueRemindersCount?: number;
  showBirthButton: boolean;
  isEditingBirth?: boolean;
  canGoBack?: boolean;
  onGoBack?: () => void;
  cloudUserName?: string | null;
  isCloudSyncing?: boolean;
  onCloudAction?: () => void;
  onOpenPrivacy: () => void;
}

/** One line in the settings sheet: what it is, and whether it is on. */
const Toggle: React.FC<{ Icon: LucideIcon; label: string; on: boolean; onClick: () => void }> = ({ Icon, label, on, onClick }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    onClick={() => {
      hapticTick();
      onClick();
    }}
    className="w-full min-h-13 px-4 flex items-center gap-3.5 rounded-2xl text-left text-[15px] font-semibold text-[#F4EFE0] hover:bg-[#F4EFE0]/6 cursor-pointer"
  >
    <Icon className="w-5 h-5 text-[#F2D680] shrink-0" strokeWidth={1.8} />
    <span className="flex-1">{label}</span>
    <span aria-hidden="true" className={`w-11 h-6.5 p-0.5 rounded-full transition-colors ${on ? 'bg-[#D4AF37]' : 'bg-[#F4EFE0]/18'}`}>
      <span className={`block w-5.5 h-5.5 rounded-full bg-[#FFF8E3] transition-transform ${on ? 'translate-x-4.5' : ''}`} />
    </span>
  </button>
);

const ROUND = 'relative w-11 h-11 rounded-full flex items-center justify-center text-[#F4EFE0] hover:bg-[#F4EFE0]/8 transition-colors shrink-0 cursor-pointer';

export const Navbar: React.FC<NavbarProps> = ({
  voiceEnabled,
  onToggleVoice,
  ambientEnabled,
  onToggleAmbient,
  onOpenBirthModal,
  onOpenReminders,
  dueRemindersCount = 0,
  showBirthButton,
  isEditingBirth = false,
  canGoBack = false,
  onGoBack,
  cloudUserName,
  isCloudSyncing = false,
  onCloudAction,
  onOpenPrivacy,
}) => {
  const [open, setOpen] = useState(false);
  useBackToClose(open, () => setOpen(false));
  const menuRef = useRef<HTMLDivElement>(null);
  useBackToClose(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const go = (action: () => void) => () => {
    hapticTick();
    setOpen(false);
    action();
  };
  const row = 'w-full min-h-13 px-4 flex items-center gap-3.5 rounded-2xl text-left text-[15px] font-semibold text-[#F4EFE0] hover:bg-[#F4EFE0]/6 cursor-pointer';
  const CloudIcon = cloudUserName ? CloudCheck : Cloud;

  return (
    <header className="sticky top-0 z-40 bg-[#060A14]/72 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
      <div className="max-w-7xl mx-auto h-14 px-2 sm:px-6 lg:px-8 flex items-center gap-1">
        {canGoBack && onGoBack ? (
          <button type="button" onClick={go(onGoBack)} aria-label="Önceki sekmeye dön" title="Geri" className={ROUND}>
            <ArrowLeft className="w-5.5 h-5.5" strokeWidth={1.8} />
          </button>
        ) : (
          <svg viewBox="0 0 28 28" className="w-7 h-7 ml-2 mr-1.5 shrink-0" fill="none" aria-hidden="true">
            <path
              d="M14 2v2.4M14 23.6V26M2 14h2.4M23.6 14H26M5.6 5.6l1.7 1.7M20.7 20.7l1.7 1.7M22.4 5.6l-1.7 1.7M7.3 20.7l-1.7 1.7"
              stroke="#D4AF37"
              strokeOpacity="0.8"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path d="M4.8 14C7.4 10 10.5 8.2 14 8.2c3.5 0 6.6 1.8 9.2 5.8-2.6 4-5.7 5.8-9.2 5.8-3.5 0-6.6-1.8-9.2-5.8Z" fill="#0B161B" stroke="#F2D680" strokeWidth="1.2" />
            <circle cx="14" cy="14" r="2.8" fill="#1F8A82" stroke="#F2D680" strokeWidth="0.9" />
            <circle cx="14" cy="14" r="1.1" fill="#060A0E" />
          </svg>
        )}
        <span className="font-retro italic text-xl font-semibold text-[#F4EFE0] truncate mr-auto">Müneccime</span>

        {showBirthButton && onOpenReminders && (
          <button type="button" onClick={go(onOpenReminders)} aria-label="Tahmin hatırlatıcılarını aç" title="Hatırlatıcılar" className={ROUND}>
            <Bell className="w-5.5 h-5.5" strokeWidth={1.7} />
            {dueRemindersCount > 0 && (
              <span className="absolute top-1 right-1 min-w-4.5 h-4.5 px-1 rounded-full bg-[#F0B088] text-[#060A0E] text-[11px] font-bold flex items-center justify-center leading-none">
                {dueRemindersCount}
              </span>
            )}
          </button>
        )}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            aria-label="Ayarlar"
            title="Ayarlar"
            aria-expanded={open}
            aria-controls="settings-menu"
            onClick={() => {
              hapticTick();
              setOpen((v) => !v);
            }}
            className={`${ROUND} ${open || isEditingBirth ? 'text-[#F2D680] bg-[#D4AF37]/16' : ''}`}
          >
            <SlidersHorizontal className="w-5.5 h-5.5" strokeWidth={1.7} />
          </button>
          {open && (
            <div id="settings-menu" className="absolute right-0 top-13 w-[min(20rem,calc(100vw-1rem))] p-2 rounded-3xl bg-[#101728] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)]">
              {showBirthButton && (
                <button type="button" onClick={go(onOpenBirthModal)} className={row}>
                  <UserCog className="w-5 h-5 text-[#F2D680] shrink-0" strokeWidth={1.8} />
                  {isEditingBirth ? 'Doğum bilgilerini kapat' : 'Doğum bilgilerin ve kişiler'}
                </button>
              )}
              <Toggle Icon={Music2} label="Müzik" on={ambientEnabled} onClick={onToggleAmbient} />
              <Toggle Icon={Volume2} label="Sesli okuma" on={voiceEnabled} onClick={onToggleVoice} />
              <PWAInstallButton menuRow={row} />
              {onCloudAction && (
                <button type="button" onClick={go(onCloudAction)} className={row}>
                  <CloudIcon className={`w-5 h-5 text-[#F2D680] shrink-0 ${isCloudSyncing ? 'animate-pulse' : ''}`} strokeWidth={1.8} />
                  <span className="min-w-0">
                    {cloudUserName ? 'Bulut hesabın açık' : 'Google ile yedekle'}
                    {cloudUserName && <span className="block truncate text-[13px] font-medium text-[#B9B2A0]">{cloudUserName}</span>}
                  </span>
                </button>
              )}
              <button type="button" onClick={go(onOpenPrivacy)} className={row}>
                <ShieldCheck className="w-5 h-5 text-[#F2D680] shrink-0" strokeWidth={1.8} />
                Gizlilik ve verilerim
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
