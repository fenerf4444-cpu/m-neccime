import React from 'react';
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  UserCog,
  Music2,
  BellRing,
  Cloud,
  CloudCheck,
} from 'lucide-react';
import { hapticTick } from '../services/hapticService';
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
}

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
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-[#D4AF37]/16 bg-[#060B10]/82 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8">
        <div className="h-11 sm:h-12 flex items-center justify-between gap-2">
          {/* Left Zone: Back Button + Compact Gold Wordmark */}
          <div className="flex items-center gap-1.5 min-w-0 shrink-0">
            {canGoBack && onGoBack && (
              <button
                type="button"
                onClick={() => {
                  hapticTick();
                  onGoBack();
                }}
                aria-label="Önceki sekmeye dön"
                title="Geri"
                className="w-7 h-7 min-[360px]:w-9 min-[360px]:h-9 rounded-full flex items-center justify-center text-[#F2D680] bg-[#D4AF37]/10 hover:bg-[#D4AF37]/22 border border-[#D4AF37]/30 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            )}

            <div className="flex items-center gap-1.5 min-w-0">
              <svg
                viewBox="0 0 28 28"
                className="w-5 h-5 sm:w-6 sm:h-6 shrink-0"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M14 2v2.4M14 23.6V26M2 14h2.4M23.6 14H26M5.6 5.6l1.7 1.7M20.7 20.7l1.7 1.7M22.4 5.6l-1.7 1.7M7.3 20.7l-1.7 1.7"
                  stroke="#D4AF37"
                  strokeOpacity="0.8"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <path
                  d="M4.8 14C7.4 10 10.5 8.2 14 8.2c3.5 0 6.6 1.8 9.2 5.8-2.6 4-5.7 5.8-9.2 5.8-3.5 0-6.6-1.8-9.2-5.8Z"
                  fill="#0B161B"
                  stroke="#F2D680"
                  strokeWidth="1.2"
                />
                <circle cx="14" cy="14" r="2.8" fill="#10B981" stroke="#F2D680" strokeWidth="0.9" />
                <circle cx="14" cy="14" r="1.1" fill="#060A0E" />
              </svg>
              <span className="font-retro italic text-[17px] sm:text-xl font-semibold tracking-wide text-[#F4EFE0] whitespace-nowrap">
                Müneccime
              </span>
            </div>
          </div>

          {/* Right Zone: Compact Audio + PWA + Cloud Sync + Reminders + Settings */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <PWAInstallButton compact />

            {onCloudAction && (
              <button
                type="button"
                onClick={() => {
                  hapticTick();
                  onCloudAction();
                }}
                aria-label={cloudUserName ? 'Bulut hesabı açık' : 'Buluta bağlan'}
                title={
                  cloudUserName
                    ? `Bulut açık: ${cloudUserName}${isCloudSyncing ? ' (eşitleniyor)' : ''}`
                    : 'Bulut Senkron / Google ile Giriş'
                }
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer border ${
                  cloudUserName
                    ? 'bg-[#10B981]/22 text-[#6EE7B7] border-[#34D399]/55'
                    : 'bg-[#0C141A]/75 text-[#9AA2A5] border-[#D4AF37]/18 hover:text-[#F2D680] hover:border-[#D4AF37]/45'
                }`}
              >
                {cloudUserName ? (
                  <CloudCheck className={`w-3.5 h-3.5 ${isCloudSyncing ? 'animate-pulse' : ''}`} />
                ) : (
                  <Cloud className="w-3.5 h-3.5" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                hapticTick();
                onToggleAmbient();
              }}
              aria-pressed={ambientEnabled}
              aria-label={ambientEnabled ? 'Kozmik müziği kapat' : 'Kozmik müziği aç'}
              title={ambientEnabled ? 'Müzik Açık' : 'Müzik'}
              className={`w-7 h-7 min-[360px]:w-9 min-[360px]:h-9 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer border ${
                ambientEnabled
                  ? 'bg-[#10B981]/22 text-[#6EE7B7] border-[#34D399]/55'
                  : 'bg-[#0C141A]/75 text-[#9AA2A5] border-[#D4AF37]/18 hover:text-[#F2D680] hover:border-[#D4AF37]/45'
              }`}
            >
              <Music2 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                hapticTick();
                onToggleVoice();
              }}
              aria-pressed={voiceEnabled}
              aria-label={voiceEnabled ? 'Sesli okumayı kapat' : 'Sesli okumayı aç'}
              title={voiceEnabled ? 'AI Ses Açık' : 'AI Ses Kapalı'}
              className={`w-7 h-7 min-[360px]:w-9 min-[360px]:h-9 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer border ${
                voiceEnabled
                  ? 'bg-[#D4AF37]/20 text-[#F2D680] border-[#D4AF37]/50'
                  : 'bg-[#0C141A]/75 text-[#7F878B] border-[#D4AF37]/16 hover:text-[#F4EFE0]'
              }`}
            >
              {voiceEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
            </button>

            {showBirthButton && onOpenReminders && (
              <button
                type="button"
                onClick={() => {
                  hapticTick();
                  onOpenReminders();
                }}
                aria-label="Tahmin hatırlatıcılarını aç"
                title="Tahmin Takibi"
                className={`relative w-7 h-7 min-[360px]:w-9 min-[360px]:h-9 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer border ${
                  dueRemindersCount > 0
                    ? 'bg-[#D4AF37]/22 text-[#F2D680] border-[#D4AF37]/65'
                    : 'bg-[#0C141A]/75 text-[#9AA2A5] border-[#D4AF37]/18 hover:text-[#F2D680] hover:border-[#D4AF37]/45'
                }`}
              >
                <BellRing className="w-3.5 h-3.5" />
                {dueRemindersCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[13px] h-[13px] px-0.5 rounded-full bg-[#FB7185] text-[#060A0E] text-[8px] font-bold flex items-center justify-center leading-none">
                    {dueRemindersCount}
                  </span>
                )}
              </button>
            )}

            {showBirthButton && (
              <button
                type="button"
                onClick={() => {
                  hapticTick();
                  onOpenBirthModal();
                }}
                aria-label="Doğum bilgilerini ve ayarları aç"
                title="Ayarlar / Doğum Bilgileri"
                className={`w-7 h-7 min-[360px]:w-9 min-[360px]:h-9 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer border ${
                  isEditingBirth
                    ? 'bg-[#D4AF37] text-[#060A0E] border-[#F2D680]'
                    : 'bg-[#D4AF37]/14 text-[#F2D680] border-[#D4AF37]/40 hover:bg-[#D4AF37] hover:text-[#060A0E]'
                }`}
              >
                <UserCog className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
