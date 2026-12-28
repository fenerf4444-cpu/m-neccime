import React, { useState, useEffect, useRef } from 'react';
import { PRIVACY_URL } from '../config/site';
import type { GuestRecordCounts } from '../services/accountStorage';
import {
  BirthInput,
  FortuneDossier,
  LocationCoordinates,
  ProfileRelationTag,
  SavedBirthProfile,
} from '../types';
import {
  PRESET_LOCATIONS,
  formatCoordinatesShort,
  formatLocationDisplay,
  resolveTypedLocation,
  searchLocations,
} from '../services/locationService';
import { AI_VOICE_PERSONAS, AiVoicePersonaId } from '../services/speechService';
import { formatUtcOffset, getBirthUtcOffset } from '../services/timezoneService';
import { checkNamePart, readName, tidyName } from '../services/nameService';
import { NOTABLE_PROFILES } from '../data/notables';
import { formatIsoDateTr } from '../services/predictionReminderService';
import { PWAInstallButton } from './PWAInstallButton';
import cosmicBannerImg from '../assets/optimized/cosmic_retro_collage_banner.webp';
import {
  Calendar,
  Clock,
  MapPin,
  BookmarkPlus,
  Trash2,
  Check,
  User,
  Search,
  Loader2,
  ArrowRight,
  Volume2,
  Cloud,
  LogOut,
} from 'lucide-react';

const RELATION_LABELS: Record<ProfileRelationTag, string> = {
  self: 'Kendim',
  partner: 'Partner',
  friend: 'Arkadaş',
  family: 'Aile',
};

export const PRESET_CITIES = PRESET_LOCATIONS;

const NAME_FIELD_IDS: Record<NameField, string> = {
  given: 'ritual-name',
  surname: 'ritual-surname',
  birthSurname: 'ritual-birth-surname',
};

interface BirthRitualFormProps {
  currentInput: BirthInput;
  previewDossier: FortuneDossier;
  savedProfiles: SavedBirthProfile[];
  aiVoice?: AiVoicePersonaId;
  onChangeAiVoice?: (voice: AiVoicePersonaId) => void;
  onPreviewChange?: (draft: BirthInput, isTimeApproximate: boolean) => void;
  onSubmit: (data: BirthInput, isTimeApproximate: boolean) => void;
  onSaveProfile: (data: BirthInput, relationTag: ProfileRelationTag) => void;
  onDeleteProfile: (id: string) => void;
  onClose?: () => void;
  isFirstTime?: boolean;
  cloudUser?: { displayName: string | null; email: string | null } | null;
  isCloudSyncing?: boolean;
  /** Records made on this device before signing in, waiting for the person's choice. */
  pendingGuest?: GuestRecordCounts | null;
  onImportGuest?: () => void;
  onKeepGuest?: () => void;
  cloudError?: string | null;
  onSignInCloud?: () => void;
  onSignOutCloud?: () => void;
}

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

const NameCheckbox: React.FC<{ label: string; checked: boolean; onChange: (checked: boolean) => void }> = ({
  label,
  checked,
  onChange,
}) => (
  <label className="mt-1.5 inline-flex items-center gap-2 text-[13px] text-[#9AA2A5] cursor-pointer">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-[#D4AF37]" />
    <span>{label}</span>
  </label>
);

export const BirthRitualForm: React.FC<BirthRitualFormProps> = ({
  currentInput,
  previewDossier,
  savedProfiles,
  aiVoice,
  onChangeAiVoice,
  onPreviewChange,
  onSubmit,
  onSaveProfile,
  onDeleteProfile,
  onClose,
  isFirstTime = false,
  cloudUser,
  isCloudSyncing = false,
  pendingGuest,
  onImportGuest,
  onKeepGuest,
  cloudError,
  onSignInCloud,
  onSignOutCloud,
}) => {
  const [name, setName] = useState(() => editableName(currentInput));
  const [nameErrors, setNameErrors] = useState<Partial<Record<NameField, string>>>({});
  const [birthDate, setBirthDate] = useState(currentInput.birthDate);
  const [birthTime, setBirthTime] = useState(currentInput.birthTime);
  const [unknownTime, setUnknownTime] = useState(Boolean(currentInput.timeUnknown));
  const [relationTag, setRelationTag] = useState<ProfileRelationTag>('self');

  const [selectedLocation, setSelectedLocation] = useState<LocationCoordinates>(currentInput.location);
  const [cityQuery, setCityQuery] = useState(currentInput.location.city);
  const [districtQuery, setDistrictQuery] = useState(currentInput.location.district || '');
  const [unknownDistrict, setUnknownDistrict] = useState(false);
  const [districtError, setDistrictError] = useState<string | null>(null);

  const [cityResults, setCityResults] = useState<LocationCoordinates[]>(PRESET_LOCATIONS);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [isSearchingCity, setIsSearchingCity] = useState(false);

  const [districtResults, setDistrictResults] = useState<LocationCoordinates[]>([]);
  const [showDistrictDropdown, setShowDistrictDropdown] = useState(false);
  const [isSearchingDistrict, setIsSearchingDistrict] = useState(false);
  const [isResolvingLocation, setIsResolvingLocation] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  /** Date, place and time (or "unknown") are all given, so a chart can be calculated. */
  const isComplete = Boolean(
    birthDate && selectedLocation.city && (birthTime || unknownTime)
  );

  const lastDraftRef = useRef<BirthInput | null>(null);
  const cityDropdownRef = useRef<HTMLDivElement>(null);
  const districtDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Our own preview draft coming back must not overwrite what is being typed.
    if (currentInput === lastDraftRef.current) return;
    setName(editableName(currentInput));
    setNameErrors({});
    setUnknownTime(Boolean(currentInput.timeUnknown));
    setBirthDate(currentInput.birthDate);
    setBirthTime(currentInput.birthTime);
    setSelectedLocation(currentInput.location);
    setCityQuery(currentInput.location.city);
    setDistrictQuery(currentInput.location.district || '');
    setDistrictError(null);
  }, [currentInput]);

  useEffect(() => {
    if (!onPreviewChange || !isComplete) return;
    const timer = setTimeout(() => {
      const draft = buildInput();
      lastDraftRef.current = draft;
      onPreviewChange(draft, unknownTime);
    }, 180);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [birthDate, birthTime, unknownTime, selectedLocation]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(e.target as Node)) {
        setShowCityDropdown(false);
      }
      if (districtDropdownRef.current && !districtDropdownRef.current.contains(e.target as Node)) {
        setShowDistrictDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!showCityDropdown) return;
    const trimmed = cityQuery.trim();
    if (trimmed.length < 2) {
      setCityResults(PRESET_LOCATIONS);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingCity(true);
      const found = await searchLocations(trimmed);
      setCityResults(found.length > 0 ? found : PRESET_LOCATIONS);
      setIsSearchingCity(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [cityQuery, showCityDropdown]);

  useEffect(() => {
    if (!showDistrictDropdown || unknownDistrict) return;
    const trimmed = districtQuery.trim();
    const cityHint = cityQuery.trim() || selectedLocation.city;

    if (trimmed.length < 2) {
      const hintLower = cityHint.toLocaleLowerCase('tr-TR');
      const localDistricts = PRESET_LOCATIONS.filter(
        (loc) => loc.district && loc.city.toLocaleLowerCase('tr-TR').includes(hintLower)
      );
      setDistrictResults(localDistricts);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingDistrict(true);
      const found = await searchLocations(trimmed, cityHint);
      setDistrictResults(found);
      setIsSearchingDistrict(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [districtQuery, cityQuery, selectedLocation.city, showDistrictDropdown, unknownDistrict]);

  // A first city typed in full counts as chosen once the search knows its coordinates.
  useEffect(() => {
    if (selectedLocation.city) return;
    const plain = (text: string) => text.trim().toLocaleLowerCase('tr-TR');
    const match = cityResults.find((loc) => plain(loc.city) === plain(cityQuery));
    if (match) setSelectedLocation(match);
  }, [cityResults, cityQuery, selectedLocation.city]);

  const applyLocationSelection = (loc: LocationCoordinates) => {
    setSelectedLocation(loc);
    setCityQuery(loc.city);
    setDistrictQuery(loc.district || '');
    if (loc.district) {
      setUnknownDistrict(false);
      setDistrictError(null);
    }
    setShowCityDropdown(false);
    setShowDistrictDropdown(false);
  };

  const surname = name.hasNoSurname ? '' : tidyName(name.surname);
  const birthSurname = name.hasOtherBirthSurname && !name.hasNoSurname ? tidyName(name.birthSurname) : '';
  const fullName = [tidyName(name.given), surname].filter(Boolean).join(' ');
  const nameInput = {
    name: fullName || 'Misafir',
    surname,
    birthSurname: birthSurname && birthSurname !== surname ? birthSurname : undefined,
  };

  const editName = (change: Partial<typeof name>) => {
    setName((prev) => ({ ...prev, ...change }));
    setNameErrors({});
  };

  /** Shows what to fix in the name and moves there; the numbers rest on every letter of it. */
  const isNameReady = (): boolean => {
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
    if (first) document.getElementById(NAME_FIELD_IDS[first])?.focus();
    return !first;
  };

  const buildInput = (location: LocationCoordinates = selectedLocation): BirthInput => ({
    ...nameInput,
    birthDate,
    birthTime: unknownTime ? '12:00' : birthTime || '12:00',
    timeUnknown: unknownTime,
    location,
    houseSystem: 'placidus',
    ayanamsa: 'lahiri',
  });

  /** The input with coordinates that belong to the typed place, or null after showing what to fix. */
  const resolveInput = async (missingDistrictMessage: string): Promise<BirthInput | null> => {
    if (isResolvingLocation || !isNameReady()) return null;
    if (!unknownDistrict && !districtQuery.trim()) {
      setDistrictError(missingDistrictMessage);
      return null;
    }
    setDistrictError(null);
    setIsResolvingLocation(true);
    const location = await resolveTypedLocation(
      selectedLocation,
      cityQuery,
      unknownDistrict ? undefined : districtQuery
    );
    setIsResolvingLocation(false);
    if (!location) {
      setDistrictError(
        unknownDistrict
          ? 'Bu şehrin konumunu bulamadım. Şehri listeden seç.'
          : 'Bu ilçenin konumunu bulamadım. Listeden seç veya “İlçeyi bilmiyorum” kutusunu işaretle.'
      );
      return null;
    }
    setSelectedLocation(location);
    return buildInput(location);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = await resolveInput(
      'Doğum haritasında yükselen ve ev dereceleri için doğduğun ilçeyi yaz veya listeden seç.'
    );
    if (!payload) return;
    onSaveProfile(payload, relationTag);
    onSubmit(payload, unknownTime);
  };

  const handleQuickSave = async () => {
    const payload = await resolveInput(
      'Kaydetmek için önce doğduğun ilçeyi yaz veya “İlçeyi bilmiyorum” kutusunu işaretle.'
    );
    if (!payload) return;
    onSaveProfile(payload, relationTag);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="glass-panel rounded-2xl overflow-hidden">
      {/* Atmospheric Dark Gold Banner */}
      <div className="relative h-28 sm:h-36 w-full overflow-hidden border-b border-[#D4AF37]/18">
        <img
          src={cosmicBannerImg}
          alt="Kozmik güneş ve ay"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-45"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081218] via-[#081218]/40 to-transparent"
          aria-hidden="true"
        />
        <div className="absolute inset-x-0 bottom-0 px-4 sm:px-7 pb-3 flex items-end justify-between gap-3">
          <div>
            <span className="text-[13px] font-semibold text-[#F2D680] block">
              Müneccime · Doğum &amp; Ayarlar
            </span>
            <h1 className="font-retro text-xl sm:text-3xl font-bold text-[#F4EFE0] leading-tight">
              {isFirstTime ? 'Haritanı ve İsim Şifreni Aç' : 'Bilgilerim & Ses Ayarları'}
            </h1>
          </div>
          {onClose && !isFirstTime && (
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-3 rounded-lg border border-[#D4AF37]/30 bg-[#060C12]/80 text-[13px] font-semibold text-[#F2D680] hover:bg-[#D4AF37] hover:text-[#060A0E] cursor-pointer shrink-0"
            >
              Geri Dön
            </button>
          )}
        </div>
      </div>

      {/* Saved Profiles */}
      {savedProfiles.length > 0 && (
        <div className="px-4 sm:px-7 py-3 border-b border-[#D4AF37]/12 bg-[#060D12]/50 space-y-1.5">
          <span className="text-[13px] font-semibold text-[#9AA2A5] block">Kayıtlı Haritalar</span>
          <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5">
            {savedProfiles.map((prof) => {
              const isSelected =
                prof.input.name === currentInput.name &&
                prof.input.birthDate === currentInput.birthDate &&
                prof.input.birthTime === currentInput.birthTime;
              return (
                <div
                  key={prof.id}
                  className={`inline-flex items-center rounded-lg border text-[13px] shrink-0 ${
                    isSelected
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F2D680] font-semibold'
                      : 'border-[#D4AF37]/18 bg-[#0C161D] text-[#B9B2A0]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSubmit(prof.input, Boolean(prof.input.timeUnknown))}
                    className="h-8 px-2.5 whitespace-nowrap cursor-pointer flex items-center gap-1.5"
                  >
                    <span>{prof.input.name}</span>
                    {prof.relationTag && prof.relationTag !== 'self' && (
                      <span className="text-[13px] opacity-75">
                        · {RELATION_LABELS[prof.relationTag]}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProfile(prof.id)}
                    aria-label="Sil"
                    className="h-8 w-7 flex items-center justify-center text-[#7F878B] hover:text-[#F0B088] cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Notable Historical Charts */}
      <div className="px-4 sm:px-7 py-2.5 border-b border-[#D4AF37]/12 space-y-1.5">
        <span className="text-[13px] font-semibold text-[#9AA2A5] block">Ünlü Örnek Haritalar</span>
        <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5">
          {NOTABLE_PROFILES.slice(0, 6).map((notable) => (
            <button
              key={notable.id}
              type="button"
              onClick={() => onSubmit(notable.input, Boolean(notable.input.timeUnknown))}
              className="h-11 px-3.5 rounded-full border border-[#D4AF37]/18 bg-[#0A131A] hover:border-[#2AA39A]/60 text-[13px] text-[#E5DFD0] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {notable.name}
            </button>
          ))}
        </div>
      </div>

      {/* Main Form */}
      <form onSubmit={handleFormSubmit} className="px-4 sm:px-7 py-5 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <NameTextField
            id={NAME_FIELD_IDS.given}
            label="Ad"
            placeholder="Örn: Zeynep"
            autoComplete="given-name"
            value={name.given}
            error={nameErrors.given}
            onChange={(given) => editName({ given })}
          />
          <div>
            <NameTextField
              id={NAME_FIELD_IDS.surname}
              label="Soyad"
              placeholder={name.hasNoSurname ? 'Yalnız ad hesaplanacak' : 'Örn: Kaya'}
              autoComplete="family-name"
              value={name.hasNoSurname ? '' : name.surname}
              disabled={name.hasNoSurname}
              error={nameErrors.surname}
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
                id={NAME_FIELD_IDS.birthSurname}
                label="Doğumdaki soyad"
                placeholder="Örn: Demir"
                autoComplete="off"
                value={name.birthSurname}
                error={nameErrors.birthSurname}
                onChange={(next) => editName({ birthSurname: next })}
              />
            )}
            <p className="text-[13px] leading-snug text-[#9AA2A5]">
              Kimlikteki gibi, ikinci adınla ve Türkçe harflerle yaz. İsim sayıların bu harflerden çıkar.
            </p>
          </div>

          <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative" ref={cityDropdownRef}>
              <label htmlFor="ritual-city" className="text-[13px] font-semibold text-[#F2D680] mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#2AA39A]" />
                <span>Doğduğun İl / Şehir</span>
              </label>
              <div className="relative">
                <input
                  id="ritual-city"
                  type="text"
                  value={cityQuery}
                  onFocus={() => setShowCityDropdown(true)}
                  onChange={(e) => {
                    const nextCity = e.target.value;
                    setCityQuery(nextCity);
                    setDistrictError(null);
                    setShowCityDropdown(true);
                    if (nextCity.trim().toLocaleLowerCase('tr-TR') !== selectedLocation.city.toLocaleLowerCase('tr-TR')) {
                      setDistrictQuery('');
                    }
                  }}
                  placeholder="Örn: İstanbul, Ankara, Samsun"
                  required
                  className="w-full h-11 bg-[#060C12] border border-[#D4AF37]/24 rounded-xl pl-3.5 pr-9 text-sm text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none focus:border-[#D4AF37]"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9AA2A5] pointer-events-none">
                  {isSearchingCity ? <Loader2 className="w-4 h-4 animate-spin text-[#D4AF37]" /> : <Search className="w-4 h-4" />}
                </div>
              </div>
              {showCityDropdown && (
                <div className="absolute z-30 left-0 right-0 mt-1 max-h-52 overflow-y-auto rounded-xl bg-[#0B141A] border border-[#D4AF37]/35 shadow-2xl divide-y divide-[#D4AF37]/10">
                  {cityResults.map((loc, idx) => (
                    <button
                      key={`city_${loc.city}_${loc.district || ''}_${idx}`}
                      type="button"
                      onClick={() => applyLocationSelection(loc)}
                      className="w-full h-11 text-left px-3.5 text-[13px] hover:bg-[#D4AF37]/15 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="min-w-0">
                        <span className="text-[#F4EFE0] block truncate">{formatLocationDisplay(loc)}</span>
                        <span className="text-[13px] font-mono text-[#7F878B] block">{formatCoordinatesShort(loc)}</span>
                      </span>
                      <span className="text-[13px] font-mono text-[#9AA2A5] shrink-0">
                        {formatUtcOffset(getBirthUtcOffset({ birthDate, birthTime, location: loc }))}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative" ref={districtDropdownRef}>
              <label htmlFor="ritual-district" className="text-[13px] font-semibold text-[#F2D680] mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#F2D680]" />
                <span>Doğduğun İlçe</span>
                {!unknownDistrict && <span className="text-[13px] text-[#2AA39A] font-normal">(önerilen)</span>}
              </label>
              <div className="relative">
                <input
                  id="ritual-district"
                  type="text"
                  value={districtQuery}
                  disabled={unknownDistrict}
                  onFocus={() => setShowDistrictDropdown(true)}
                  onChange={(e) => {
                    setDistrictQuery(e.target.value);
                    setDistrictError(null);
                    setShowDistrictDropdown(true);
                  }}
                  placeholder={unknownDistrict ? 'İl merkezi kullanılacak' : 'Örn: Kadıköy, Çankaya, Atakum'}
                  className={`w-full h-11 bg-[#060C12] border rounded-xl pl-3.5 pr-9 text-sm text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none disabled:opacity-40 ${
                    districtError
                      ? 'border-[#F0B088] focus:border-[#F0B088]'
                      : !unknownDistrict && !districtQuery.trim()
                      ? 'border-[#F2D680]/55 focus:border-[#D4AF37]'
                      : 'border-[#D4AF37]/24 focus:border-[#D4AF37]'
                  }`}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9AA2A5] pointer-events-none">
                  {isSearchingDistrict ? <Loader2 className="w-4 h-4 animate-spin text-[#D4AF37]" /> : <Search className="w-4 h-4" />}
                </div>
              </div>
              <label className="mt-1.5 inline-flex items-center gap-2 text-[13px] text-[#9AA2A5] cursor-pointer">
                <input
                  type="checkbox"
                  checked={unknownDistrict}
                  onChange={(e) => {
                    setUnknownDistrict(e.target.checked);
                    if (e.target.checked) {
                      setDistrictError(null);
                      setShowDistrictDropdown(false);
                    }
                  }}
                  className="accent-[#D4AF37]"
                />
                <span>İlçeyi bilmiyorum (il merkezini al)</span>
              </label>
              {districtError && (
                <p role="alert" className="mt-1 text-[13px] text-[#F0B088] leading-snug">{districtError}</p>
              )}
              {!districtError && !unknownDistrict && !districtQuery.trim() && (
                <p className="mt-1 text-[13px] text-[#F2D680]/85 leading-snug">
                  Yükselen ve ev dereceleri konuma göre değişir; doğduğun ilçeyi yazıp listeden seç.
                </p>
              )}
              {showDistrictDropdown && !unknownDistrict && (
                <div className="absolute z-30 left-0 right-0 mt-1 max-h-52 overflow-y-auto rounded-xl bg-[#0B141A] border border-[#D4AF37]/35 shadow-2xl divide-y divide-[#D4AF37]/10">
                  {districtResults.length > 0 ? (
                    districtResults.map((loc, idx) => (
                      <button
                        key={`dist_${loc.city}_${loc.district || ''}_${idx}`}
                        type="button"
                        onClick={() => applyLocationSelection(loc)}
                        className="w-full h-11 text-left px-3.5 text-[13px] hover:bg-[#D4AF37]/15 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="min-w-0">
                          <span className="text-[#F4EFE0] block truncate">
                            {loc.district ? `${loc.district} · ` : ''}
                            {loc.city} ({loc.country})
                          </span>
                          <span className="text-[13px] font-mono text-[#7F878B] block">
                            {formatCoordinatesShort(loc)}
                          </span>
                        </span>
                        <span className="text-[13px] font-mono text-[#9AA2A5] shrink-0">
                          {formatUtcOffset(getBirthUtcOffset({ birthDate, birthTime, location: loc }))}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="px-3.5 py-2.5 text-[13px] text-[#9AA2A5]">
                      {isSearchingDistrict
                        ? 'İlçe koordinatları aranıyor...'
                        : 'İlçe adını yazmaya devam et (ör. Kadıköy, Seyhan, Bodrum).'}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="ritual-date" className="text-[13px] font-semibold text-[#F2D680] mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>Doğum Tarihi</span>
            </label>
            <input
              id="ritual-date"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              required
              className="w-full h-11 bg-[#060C12] border border-[#D4AF37]/24 rounded-xl px-3.5 text-sm text-[#F4EFE0] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label htmlFor="ritual-time" className="text-[13px] font-semibold text-[#F2D680] mb-1.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Doğum Saati</span>
            </label>
            <input
              id="ritual-time"
              type="time"
              value={birthTime}
              required={!unknownTime}
              onChange={(e) => setBirthTime(e.target.value)}
              disabled={unknownTime}
              className="w-full h-11 bg-[#060C12] border border-[#D4AF37]/24 rounded-xl px-3.5 text-sm text-[#F4EFE0] focus:outline-none focus:border-[#D4AF37] disabled:opacity-40"
            />
            <label className="mt-1.5 inline-flex items-center gap-2 text-[13px] text-[#9AA2A5] cursor-pointer">
              <input
                type="checkbox"
                checked={unknownTime}
                onChange={(e) => setUnknownTime(e.target.checked)}
                className="accent-[#D4AF37]"
              />
              <span>Saatimi bilmiyorum</span>
            </label>
          </div>
        </div>

        {/* Multi-profile relation tag */}
        <div className="pt-1 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[13px] font-semibold text-[#9AA2A5] mr-1">Kimin Haritası?</span>
            {(['self', 'partner', 'friend', 'family'] as ProfileRelationTag[]).map((tag) => {
              const active = relationTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setRelationTag(tag)}
                  className={`h-11 px-3.5 rounded-full text-[13px] font-semibold border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#D4AF37] text-[#060A0E] border-[#F2D680]'
                      : 'bg-[#081218] text-[#B9B2A0] border-[#D4AF37]/18 hover:text-[#F4EFE0]'
                  }`}
                >
                  {RELATION_LABELS[tag]}
                </button>
              );
            })}
          </div>
        </div>

        {/* AI Voice Persona Picker moved cleanly into Settings */}
        {aiVoice && onChangeAiVoice && (
          <div className="pt-2 border-t border-[#D4AF37]/14">
            <label htmlFor="ai-voice-select" className="text-[13px] font-semibold text-[#F2D680] mb-1.5 flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-[#2AA39A]" />
              <span>Yapay Zeka Ses Tonu</span>
            </label>
            <select
              id="ai-voice-select"
              value={aiVoice}
              onChange={(e) => onChangeAiVoice(e.target.value as AiVoicePersonaId)}
              className="w-full sm:w-64 h-11 px-3.5 rounded-full bg-[#060C12] border border-[#D4AF37]/24 text-[13px] text-[#F4EFE0] focus:outline-none focus:border-[#D4AF37] cursor-pointer"
            >
              {AI_VOICE_PERSONAS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Cloud Sync & Phone Install Section */}
        <div className="pt-3 border-t border-[#D4AF37]/14 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Cloud className={`w-4 h-4 shrink-0 ${cloudUser ? 'text-[#2AA39A]' : 'text-[#F2D680]'}`} />
            {cloudUser ? (
              <div className="min-w-0">
                <span className="text-[13px] font-semibold text-[#7FD6CB] block truncate">
                  Bulut Açık: {cloudUser.displayName || cloudUser.email}
                  {isCloudSyncing ? ' · Eşitleniyor...' : ''}
                </span>
                <span className="text-[13px] text-[#9AA2A5] block">
                  Profiller, arşiv ve hatırlatıcılar hesabınla eşlenir.
                </span>
              </div>
            ) : (
              <div>
                <span className="text-[13px] font-semibold text-[#F4EFE0] block">
                  Bulut Yedekleme &amp; Çoklu Cihaz
                </span>
                <span className="text-[13px] text-[#9AA2A5] block">
                  Google ile bağlan, haritalarını telefon ve bilgisayarda koru.
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <PWAInstallButton />
            {onSignInCloud && !cloudUser && (
              <button
                type="button"
                onClick={onSignInCloud}
                disabled={isCloudSyncing}
                className="h-11 px-3.5 rounded-xl border border-[#2AA39A]/40 bg-[#1F8A82]/14 hover:bg-[#1F8A82]/24 text-[13px] font-semibold text-[#7FD6CB] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isCloudSyncing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Cloud className="w-3.5 h-3.5" />
                )}
                <span>Google ile Bağlan</span>
              </button>
            )}
            {onSignOutCloud && cloudUser && (
              <button
                type="button"
                onClick={onSignOutCloud}
                className="h-11 px-3 rounded-xl border border-[#D4AF37]/25 bg-[#0C161D] hover:border-[#F0B088]/50 text-[13px] font-semibold text-[#B9B2A0] hover:text-[#F0B088] flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Çıkış</span>
              </button>
            )}
          </div>
        </div>
        {pendingGuest && (
          <div
            role="region"
            aria-label="Bu cihazdaki kayıtlar"
            className="rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/8 px-3.5 py-3 space-y-2.5"
          >
            <p className="text-[13px] text-[#F4EFE0] leading-relaxed">
              Bu cihazda giriş yapılmadan oluşturulmuş kayıtlar var:{' '}
              {[
                pendingGuest.profiles && `${pendingGuest.profiles} harita`,
                pendingGuest.archive && `${pendingGuest.archive} arşiv kaydı`,
                pendingGuest.reminders && `${pendingGuest.reminders} hatırlatıcı`,
              ]
                .filter(Boolean)
                .join(', ')}
              . Sana aitse hesabına ekle. Cihazı başkasıyla paylaşıyorsan ekleme.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onImportGuest}
                className="h-11 px-3.5 rounded-xl bg-[#D4AF37] hover:bg-[#F2D680] text-[13px] font-semibold text-[#0A1116] cursor-pointer"
              >
                Benim, hesabıma ekle
              </button>
              <button
                type="button"
                onClick={onKeepGuest}
                className="h-11 px-3.5 rounded-xl border border-[#D4AF37]/30 text-[13px] font-semibold text-[#F4EFE0] cursor-pointer"
              >
                Ekleme
              </button>
            </div>
          </div>
        )}
        {cloudError && (
          <p className="text-[13px] text-[#F0B088] bg-[#F0B088]/10 border border-[#F0B088]/35 rounded-xl px-3 py-2">
            {cloudError}
          </p>
        )}

        {/* Live Readout Preview */}
        {isComplete && (
        <div className="glass-card rounded-xl px-4 py-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#D4AF37]/12 text-[13px]">
            <span className="font-semibold text-[#F4EFE0]">{fullName || 'Misafir'}</span>
            <span className="text-[#9AA2A5] text-right">
              {formatIsoDateTr(birthDate)} · {formatLocationDisplay(selectedLocation)} ·{' '}
              {formatUtcOffset(getBirthUtcOffset({ birthDate, birthTime, location: selectedLocation }))}
              <span className="block font-mono text-[13px] text-[#7F878B]">
                {formatCoordinatesShort(selectedLocation)}
              </span>
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px]">
            <div>
              <span className="text-[13px] text-[#8F9699] block">Güneş</span>
              <span className="font-retro text-sm font-semibold text-[#F4EFE0]">{previewDossier.sunSignTr}</span>
            </div>
            <div>
              <span className="text-[13px] text-[#8F9699] block">Ay</span>
              <span className="font-retro text-sm font-semibold text-[#F4EFE0]">{previewDossier.moonSignTr}</span>
            </div>
            <div>
              <span className="text-[13px] text-[#8F9699] block">Yükselen</span>
              <span className="font-retro text-sm font-semibold text-[#F2D680]">{unknownTime ? 'Belirsiz' : previewDossier.ascendantSignTr}</span>
            </div>
            <div>
              <span className="text-[13px] text-[#8F9699] block">Human Design</span>
              <span className="font-retro text-sm font-semibold text-[#7FD6CB] truncate block">{unknownTime ? 'Belirsiz' : previewDossier.humanDesign.energyType}</span>
            </div>
          </div>
        </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5">
          {isComplete && (
          <button
            type="button"
            onClick={handleQuickSave}
            disabled={isResolvingLocation}
            className="disabled:opacity-60 h-11 px-4 rounded-xl border border-[#D4AF37]/25 bg-[#0C161D] hover:border-[#2AA39A] text-[13px] font-semibold text-[#F4EFE0] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#2AA39A]" />
                <span className="text-[#7FD6CB]">Kaydedildi</span>
              </>
            ) : (
              <>
                <BookmarkPlus className="w-3.5 h-3.5 text-[#2AA39A]" />
                <span>Profili Kaydet</span>
              </>
            )}
          </button>
          )}

          <button
            type="submit"
            disabled={isResolvingLocation}
            className="disabled:opacity-60 h-11 px-6 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B89226] hover:from-[#F2D680] hover:to-[#D4AF37] text-[#060A0E] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-[0_12px_28px_-8px_rgba(212,175,55,0.5)]"
          >
            <span>Haritamı Aç</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[13px] leading-relaxed text-[#8F9699]">
          Yorumlar eğlence ve kişisel farkındalık içindir; sağlık, hukuk veya yatırım tavsiyesi
          değildir. Haritanı açtığında adın, doğum yerin ve harita verilerin yorum için Google
          Gemini&apos;ye gönderilir. Profillerin ve arşivin bu
          cihazda saklanır; Google ile giriş yaparsan bulut hesabına da kaydedilir. Uygulama 18 yaş ve
          üzeri içindir. Haritanı açarak{' '}
          <a href={PRIVACY_URL} target="_blank" rel="noreferrer" className="underline underline-offset-2 text-[#D8D2C2]">
            gizlilik politikasını
          </a>{' '}
          kabul edersin.
        </p>
      </form>
    </div>
  );
};
