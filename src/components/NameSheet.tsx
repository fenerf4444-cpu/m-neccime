import React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { BirthInput } from '../types';
import type { NameInput } from '../services/nameService';
import { useBackToClose } from '../hooks/useBackToClose';
import { NameFields, useNameDraft } from './NameFields';
import { PRIMARY } from './ReadingParts';

interface NameSheetProps {
  input: BirthInput;
  /** An answer is still being written for the present name. */
  isBusy: boolean;
  onSave: (names: NameInput) => void;
  onClose: () => void;
}

/** Corrects a name that was written wrong. The birth data and all records stay. */
export const NameSheet: React.FC<NameSheetProps> = ({ input, isBusy, onSave, onClose }) => {
  const draft = useNameDraft(input, 'fix');
  useBackToClose(true, onClose);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.isReady()) onSave(draft.nameInput);
  };

  return createPortal(
    <div onClick={onClose} className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <form
        role="dialog"
        aria-modal="true"
        aria-label="Adı düzelt"
        noValidate
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="glass-panel rounded-2xl border border-[#D4AF37]/45 max-w-sm w-full max-h-[90dvh] overflow-y-auto p-5 space-y-4 text-[#F4EFE0]"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-retro text-lg font-bold text-[#F2D680]">Adı düzelt</h3>
          <button type="button" aria-label="Kapat" onClick={onClose} className="w-11 h-11 rounded-full flex items-center justify-center text-[#9AA2A5] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <NameFields draft={draft} />
        <p className="text-[15px] leading-relaxed text-[#E5DFD0]">
          İsim sayıların ve ebcedin yeni ada göre yeniden hesaplanır. Arşivin ve test sonuçların kalır.
        </p>
        <button type="submit" disabled={isBusy} className={`${PRIMARY} w-full`}>
          {isBusy ? 'Yorumun bitmesini bekle' : 'Kaydet'}
        </button>
      </form>
    </div>,
    document.body
  );
};
