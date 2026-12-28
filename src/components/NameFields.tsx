import React, { useState } from 'react';
import { User } from 'lucide-react';
import type { BirthInput } from '../types';
import { checkNamePart, readName, tidyName, type NameInput } from '../services/nameService';

/** The stored name as the form shows it: name, surname and the surname at birth apart. */
const editableName = (input: BirthInput) => {
  const { given, surname, birthSurname } = readName(input);
  return {
    given: given.join(' '),
    surname: surname.join(' '),
    hasNoSurname: input.surname === '',
    birthSurname: birthSurname.join(' '),
    hasOtherBirthSurname: birthSurname.length > 0,
  };
};
type NameField = 'given' | 'surname' | 'birthSurname';

const NameTextField: React.FC<{
  id: string;
  label: string;
  placeholder: string;
  autoComplete: string;
  value: string;
  disabled?: boolean;
  error?: string;
  onChange: (value: string) => void;
}> = ({ id, label, placeholder, autoComplete, value, disabled, error, onChange }) => (
  <div>
    <label htmlFor={id} className="text-[13px] font-semibold text-[#F2D680] mb-1.5 flex items-center gap-1.5">
      <User className="w-3.5 h-3.5" />
      <span>{label}</span>
    </label>
    <input
      id={id}
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      autoComplete={autoComplete}
      autoCapitalize="words"
      spellCheck={false}
      maxLength={39}
      disabled={disabled}
      required={!disabled}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`w-full h-11 bg-[#060C12] border rounded-xl px-3.5 text-sm text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none disabled:opacity-40 ${
        error ? 'border-[#FB7185]' : 'border-[#D4AF37]/24 focus:border-[#D4AF37]'
      }`}
    />
    {error && (
      <p id={`${id}-error`} role="alert" className="mt-1 text-[13px] text-[#FDA4AF] leading-snug">{error}</p>
    )}
  </div>
);

export const NameCheckbox: React.FC<{ label: string; checked: boolean; onChange: (checked: boolean) => void }> = ({
  label,
  checked,
  onChange,
}) => (
  <label className="mt-1.5 inline-flex items-center gap-2 text-[13px] text-[#9AA2A5] cursor-pointer">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-[#D4AF37]" />
    <span>{label}</span>
  </label>
);

/** What is typed for a name, its checks, and the result. `idPrefix` keeps the field ids of two forms apart. */
export function useNameDraft(input: BirthInput, idPrefix: string) {
  const [name, setName] = useState(() => editableName(input));
  const [errors, setNameErrors] = useState<Partial<Record<NameField, string>>>({});
  const ids: Record<NameField, string> = {
    given: `${idPrefix}-name`,
    surname: `${idPrefix}-surname`,
    birthSurname: `${idPrefix}-birth-surname`,
  };

  const surname = name.hasNoSurname ? '' : tidyName(name.surname);
  const birthSurname = name.hasOtherBirthSurname && !name.hasNoSurname ? tidyName(name.birthSurname) : '';
  const fullName = [tidyName(name.given), surname].filter(Boolean).join(' ');
  const nameInput: NameInput = {
    name: fullName || 'Misafir',
    surname,
    birthSurname: birthSurname && birthSurname !== surname ? birthSurname : undefined,
  };

  const editName = (change: Partial<typeof name>) => {
    setName((prev) => ({ ...prev, ...change }));
    setNameErrors({});
  };

  /** Shows what to fix in the name and moves there; the numbers rest on every letter of it. */
  const isReady = (): boolean => {
    const errors: Partial<Record<NameField, string>> = {};
    const check = (field: NameField, message: string | null) => {
      if (message) errors[field] = message;
    };
    check('given', checkNamePart(name.given, 'Ad'));
    if (!name.hasNoSurname) {
      check('surname', checkNamePart(name.surname, 'Soyad'));
      if (name.hasOtherBirthSurname) check('birthSurname', checkNamePart(name.birthSurname, 'Doğumdaki soyad'));
      const given = tidyName(name.given);
      if (surname && given.endsWith(` ${surname}`)) errors.given ??= 'Soyadın ad alanında da yazıyor. Oradan sil.';
    }
    setNameErrors(errors);
    const first = (['given', 'surname', 'birthSurname'] as const).find((f) => errors[f]);
    if (first) document.getElementById(ids[first])?.focus();
    return !first;
  };

  const reset = (next: BirthInput) => {
    setName(editableName(next));
    setNameErrors({});
  };

  return { name, errors, ids, nameInput, editName, isReady, reset };
}

export const NameFields: React.FC<{ draft: ReturnType<typeof useNameDraft> }> = ({
  draft: { name, errors, ids, editName },
}) => (
  <>
    <NameTextField
      id={ids.given}
      label="Ad"
      placeholder="Örn: Zeynep"
      autoComplete="given-name"
      value={name.given}
      error={errors.given}
      onChange={(given) => editName({ given })}
    />
    <div>
      <NameTextField
        id={ids.surname}
        label="Soyad"
        placeholder={name.hasNoSurname ? 'Yalnız ad hesaplanacak' : 'Örn: Kaya'}
        autoComplete="family-name"
        value={name.hasNoSurname ? '' : name.surname}
        disabled={name.hasNoSurname}
        error={errors.surname}
        onChange={(next) => editName({ surname: next })}
      />
      <NameCheckbox
        label="Soyadı yok ya da yazmak istemiyorum"
        checked={name.hasNoSurname}
        onChange={(hasNoSurname) => editName({ hasNoSurname })}
      />
    </div>
    <div className="sm:col-span-2 -mt-2 space-y-2">
      {!name.hasNoSurname && (
        <NameCheckbox
          label="Doğumdaki soyadı farklıydı"
          checked={name.hasOtherBirthSurname}
          onChange={(hasOtherBirthSurname) => editName({ hasOtherBirthSurname })}
        />
      )}
      {!name.hasNoSurname && name.hasOtherBirthSurname && (
        <NameTextField
          id={ids.birthSurname}
          label="Doğumdaki soyad"
          placeholder="Örn: Demir"
          autoComplete="off"
          value={name.birthSurname}
          error={errors.birthSurname}
          onChange={(next) => editName({ birthSurname: next })}
        />
      )}
      <p className="text-[13px] leading-snug text-[#9AA2A5]">
        Kimlikteki gibi, ikinci adınla ve Türkçe harflerle yaz. İsim sayıların bu harflerden çıkar.
      </p>
    </div>
  </>
);
