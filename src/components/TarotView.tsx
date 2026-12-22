import React, { useState, useEffect } from 'react';
import {
  TAROT_SPREADS,
  getFullDeck,
  performSpread,
  synthesizeAstroTarot,
} from '../services/tarotEngine';
import {
  loadTarotJournal,
  saveTarotReading,
  deleteTarotReading,
} from '../services/profileStorage';
import {
  TarotCard,
  TarotReadingResult,
  TarotSuit,
  DrawnCardState,
  SavedTarotReading,
} from '../types';
import {
  Eye,
  BookOpen,
  Layers,
  Shuffle,
  Search,
  X,
  RotateCcw,
  BookmarkPlus,
  Trash2,
  Check,
  History,
} from 'lucide-react';

interface TarotViewProps {
  userSunSign?: string;
  userMoonSign?: string;
  userAscSign?: string;
}

const SUIT_LABELS_TR: Record<TarotSuit, string> = {
  None: 'Büyük Arkana',
  Wands: 'Değnekler',
  Cups: 'Kupalar',
  Swords: 'Kılıçlar',
  Pentacles: 'Tılsımlar',
};

const toRoman = (n: number): string => {
  if (n === 0) return '0';
  const vals: [number, string][] = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let rem = n;
  let out = '';
  for (const [v, s] of vals) {
    while (rem >= v) {
      out += s;
      rem -= v;
    }
  }
  return out;
};

const SuitGeometricEmblem: React.FC<{ suit: TarotSuit; className?: string }> = ({
  suit,
  className = 'w-10 h-10',
}) => {
  if (suit === 'Wands') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="21" stroke="#D4A359" strokeWidth="1" strokeOpacity="0.4" />
        <line x1="24" y1="9" x2="24" y2="39" stroke="#E5B869" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M24 14 L29 19 M24 22 L19 27 M24 29 L29 33" stroke="#E5B869" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="24" cy="9" r="2.2" fill="#E5B869" />
      </svg>
    );
  }
  if (suit === 'Cups') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="21" stroke="#38BDF8" strokeWidth="1" strokeOpacity="0.4" />
        <path d="M15 13 H33 L30 23 C29 27 26.5 29 24 29 C21.5 29 19 27 18 23 Z" stroke="#7DD3FC" strokeWidth="1.6" strokeLinejoin="round" />
        <line x1="24" y1="29" x2="24" y2="36" stroke="#7DD3FC" strokeWidth="1.6" />
        <line x1="17" y1="36" x2="31" y2="36" stroke="#7DD3FC" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (suit === 'Swords') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="21" stroke="#94A3B8" strokeWidth="1" strokeOpacity="0.4" />
        <path d="M24 8 L26.5 14 L26 30 H22 L21.5 14 Z" stroke="#E2E8F0" strokeWidth="1.4" strokeLinejoin="round" />
        <line x1="16" y1="30" x2="32" y2="30" stroke="#D4A359" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="24" y1="30" x2="24" y2="38" stroke="#D4A359" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (suit === 'Pentacles') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="21" stroke="#34D399" strokeWidth="1" strokeOpacity="0.4" />
        <circle cx="24" cy="24" r="13" stroke="#D4A359" strokeWidth="1.4" />
        <polygon
          points="24,12 27.5,20.5 36.5,21 29.5,26.5 31.8,35.2 24,30.2 16.2,35.2 18.5,26.5 11.5,21 20.5,20.5"
          stroke="#E5B869"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="21" stroke="#D4A359" strokeWidth="1.1" strokeOpacity="0.55" />
      <circle cx="24" cy="24" r="14" stroke="#D4A359" strokeWidth="0.8" strokeDasharray="2 2" />
      <polygon points="24,8 27,21 40,24 27,27 24,40 21,27 8,24 21,21" stroke="#E5B869" strokeWidth="1.3" strokeLinejoin="round" />
      <circle cx="24" cy="24" r="2.5" fill="#E5B869" />
    </svg>
  );
};

export const TarotView: React.FC<TarotViewProps> = ({
  userSunSign,
  userMoonSign,
  userAscSign,
}) => {
  const [activeTab, setActiveTab] = useState<'reading' | 'browser' | 'journal'>('reading');
  const [selectedSpreadId, setSelectedSpreadId] = useState<string>('past_present_future');
  const [question, setQuestion] = useState<string>('');
  const [allowReversed, setAllowReversed] = useState<boolean>(true);
  const [reading, setReading] = useState<TarotReadingResult>(() => performSpread('past_present_future'));
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: true,
  });
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [isShuffling, setIsShuffling] = useState<boolean>(false);
  const [selectedCardDetail, setSelectedCardDetail] = useState<TarotCard | null>(null);
  const [journal, setJournal] = useState<SavedTarotReading[]>(() => loadTarotJournal());
  const [savedToast, setSavedToast] = useState<boolean>(false);

  const fullDeck = getFullDeck();
  const [browserFilter, setBrowserFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCardDetail(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const sanitizeReadingForOrientation = (raw: TarotReadingResult, permitReversed: boolean): TarotReadingResult => {
    if (permitReversed) return raw;
    return {
      ...raw,
      drawnCards: raw.drawnCards.map((d) => ({ ...d, isReversed: false })),
    };
  };

  const handleSelectSpread = (spreadId: string) => {
    setSelectedSpreadId(spreadId);
    const newReading = sanitizeReadingForOrientation(performSpread(spreadId), allowReversed);
    setReading(newReading);
    setFocusedIndex(0);
    const initialFlip: Record<number, boolean> = {};
    if (newReading.drawnCards.length <= 4) {
      newReading.drawnCards.forEach((_, idx) => {
        initialFlip[idx] = true;
      });
    } else {
      initialFlip[0] = true;
    }
    setFlippedCards(initialFlip);
  };

  const handleDraw = () => {
    setIsShuffling(true);
    setFlippedCards({});
    setFocusedIndex(0);
    setTimeout(() => {
      const newReading = sanitizeReadingForOrientation(performSpread(selectedSpreadId), allowReversed);
      setReading(newReading);
      setIsShuffling(false);
      setFlippedCards({ 0: true });
    }, 450);
  };

  const handleSaveCurrentReading = () => {
    const entry: SavedTarotReading = {
      id: `tarot-${Date.now()}`,
      createdAt: new Date().toISOString(),
      question: question.trim() || 'Genel Kozmik Odak',
      spreadId: reading.spread.id,
      spreadNameTr: reading.spread.nameTr,
      allowReversed,
      cards: reading.drawnCards.map((d) => ({
        cardId: d.card.id,
        isReversed: d.isReversed,
        positionIndex: d.position.index,
      })),
    };
    setJournal(saveTarotReading(entry));
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const handleLoadFromJournal = (item: SavedTarotReading) => {
    const spread = TAROT_SPREADS.find((s) => s.id === item.spreadId) || TAROT_SPREADS[0];
    const reconstructed: DrawnCardState[] = item.cards.map((saved, i) => {
      const card = fullDeck.find((c) => c.id === saved.cardId) || fullDeck[0];
      const position = spread.positions[i] || {
        index: saved.positionIndex,
        titleTr: `Kart ${saved.positionIndex}`,
        descriptionTr: 'Açılım pozisyonu',
      };
      return {
        card,
        isReversed: saved.isReversed,
        position,
        isFlipped: true,
      };
    });
    setSelectedSpreadId(spread.id);
    setQuestion(item.question);
    setAllowReversed(item.allowReversed);
    setReading({ spread, drawnCards: reconstructed });
    const all: Record<number, boolean> = {};
    reconstructed.forEach((_, idx) => {
      all[idx] = true;
    });
    setFlippedCards(all);
    setFocusedIndex(0);
    setActiveTab('reading');
  };

  const handleCardClick = (idx: number) => {
    setFocusedIndex(idx);
    if (!flippedCards[idx]) {
      setFlippedCards((prev) => ({ ...prev, [idx]: true }));
    }
  };

  const toggleFlipOnly = (e: React.MouseEvent, idx: number) => {
    e.stopPropagation();
    setFlippedCards((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const flipAll = () => {
    const all: Record<number, boolean> = {};
    reading.drawnCards.forEach((_, idx) => {
      all[idx] = true;
    });
    setFlippedCards(all);
  };

  const filteredCards = fullDeck.filter((card) => {
    const q = searchQuery.trim().toLowerCase();
    const allKeywords = [...card.uprightKeywords, ...card.reversedKeywords];
    const matchesSearch =
      !q ||
      card.nameTr.toLowerCase().includes(q) ||
      card.name.toLowerCase().includes(q) ||
      card.astrology.toLowerCase().includes(q) ||
      allKeywords.some((k) => k.toLowerCase().includes(q));

    if (!matchesSearch) return false;
    if (browserFilter === 'all') return true;
    if (browserFilter === 'Major') return card.arcana === 'Major';
    return card.suit === browserFilter;
  });

  const focusedDrawn: DrawnCardState | undefined = reading.drawnCards[focusedIndex];
  const isFocusedFlipped = Boolean(flippedCards[focusedIndex]);

  const renderCardTile = (drawn: DrawnCardState, idx: number, compact = false) => {
    const isFlipped = Boolean(flippedCards[idx]);
    const isFocused = focusedIndex === idx;
    const card = drawn.card;

    return (
      <div
        key={`${card.id}-${idx}`}
        onClick={() => handleCardClick(idx)}
        className={`flex flex-col items-center bg-[#0D111A] rounded-xl border p-3 transition-colors cursor-pointer ${
          isFocused ? 'border-[#D4A359]' : 'border-[#1E2638] hover:border-[#2C3752]'
        }`}
      >
        <div className="w-full flex items-center justify-between gap-1 mb-2 text-[11px] font-mono">
          <span className="text-[#E5B869] truncate">
            {drawn.position.index}. {drawn.position.titleTr}
          </span>
          {isFlipped && (
            <button
              type="button"
              onClick={(e) => toggleFlipOnly(e, idx)}
              title="Kartı çevir"
              className="text-slate-500 hover:text-slate-200 p-0.5 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className={`w-full aspect-[2/3] ${compact ? 'max-w-[140px]' : 'max-w-[185px]'} perspective`}>
          <div
            className={`relative w-full h-full rounded-xl transition-transform duration-500 transform-style-3d ${
              isFlipped ? 'rotate-y-180' : ''
            }`}
          >
            {/* Card Back */}
            <div className="absolute inset-0 w-full h-full rounded-xl bg-[#090D15] border border-[#D4A359]/45 flex flex-col items-center justify-center p-2.5 backface-hidden">
              <div className="w-full h-full rounded-lg border border-[#1E2638] flex flex-col items-center justify-center gap-2 p-2">
                <svg viewBox="0 0 64 64" className="w-10 h-10" fill="none" aria-hidden="true">
                  <circle cx="32" cy="32" r="24" stroke="#D4A359" strokeWidth="1" strokeOpacity="0.6" />
                  <circle cx="32" cy="32" r="14" stroke="#D4A359" strokeWidth="0.8" strokeDasharray="2 2" />
                  <polygon points="32,10 36,28 54,32 36,36 32,54 28,36 10,32 28,28" stroke="#E5B869" strokeWidth="1.2" />
                </svg>
                <span className="font-cinzel text-[9px] text-[#E5B869] tracking-widest text-center">
                  KOZMİK PORTAL
                </span>
                <span className="text-[9px] text-slate-500 font-mono">Açmak için tıkla</span>
              </div>
            </div>

            {/* Card Front */}
            <div
              className={`absolute inset-0 w-full h-full rounded-xl bg-[#090D15] border ${
                drawn.isReversed ? 'border-amber-500/60' : 'border-[#D4A359]/60'
              } flex flex-col justify-between p-2.5 rotate-y-180 backface-hidden`}
            >
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>
                  {card.arcana === 'Major' ? toRoman(card.number) : SUIT_LABELS_TR[card.suit]}
                </span>
                <span className={drawn.isReversed ? 'text-amber-400' : 'text-emerald-400'}>
                  {drawn.isReversed ? 'TERS' : 'DÜZ'}
                </span>
              </div>

              <div className={`my-auto flex flex-col items-center text-center px-1 ${drawn.isReversed ? 'rotate-180' : ''}`}>
                <SuitGeometricEmblem suit={card.suit} className={compact ? 'w-9 h-9 mb-1.5' : 'w-11 h-11 mb-2'} />
                <h4 className="font-cinzel font-bold text-slate-100 text-xs leading-snug">
                  {card.nameTr}
                </h4>
                <span className="text-[10px] text-slate-400 font-mono mt-0.5 truncate max-w-full">
                  {card.name}
                </span>
              </div>

              <div className="text-[9px] font-mono text-slate-400 text-center border-t border-[#1E2638] pt-1.5 truncate">
                {card.element} · {card.astrology}
              </div>
            </div>
          </div>
        </div>

        {isFlipped ? (
          <p className="mt-2.5 text-[11px] text-slate-400 text-center line-clamp-2 leading-relaxed">
            {drawn.isReversed ? card.reversedKeywords.join(' · ') : card.uprightKeywords.join(' · ')}
          </p>
        ) : (
          <p className="mt-2.5 text-[11px] text-slate-500 font-mono text-center">Kapalı</p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Observatory Header & Mode Switch */}
      <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Eye className="w-5 h-5 text-[#D4A359] shrink-0" />
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-100 font-cinzel">
              78 Kartlık Rider-Waite Tarot & Astro-Tarot Sentezi
            </h2>
            <p className="text-xs text-slate-400">
              {fullDeck.length} kartlık tam deste · {journal.length} kayıtlı açılım
              {userSunSign ? ` · ${userSunSign} haritanızla senkron` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap bg-[#07090E] p-1 rounded-lg border border-[#1E2638] text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('reading')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'reading' ? 'bg-[#D4A359] text-[#07090E]' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Açılım Masası</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('browser')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'browser' ? 'bg-[#D4A359] text-[#07090E]' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>78 Kart Arşivi</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('journal')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'journal' ? 'bg-[#D4A359] text-[#07090E]' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Günlük ({journal.length})</span>
          </button>
        </div>
      </section>

      {activeTab === 'reading' && (
        <div className="space-y-6">
          {/* Spread Selector & Intention Controls */}
          <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Açılım Düzeni Seçimi ({TAROT_SPREADS.length} Dizilim)
              </span>
              <span className="text-xs text-slate-400">{reading.spread.descriptionTr}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              {TAROT_SPREADS.map((spread) => {
                const isActive = selectedSpreadId === spread.id;
                return (
                  <button
                    key={spread.id}
                    type="button"
                    onClick={() => handleSelectSpread(spread.id)}
                    className={`p-2.5 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#121826] border-[#D4A359] text-slate-100'
                        : 'bg-[#090D15] border-[#1E2638] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span className="font-semibold block truncate text-slate-100">{spread.nameTr}</span>
                    <span className="text-[10px] font-mono text-[#E5B869]">{spread.cardCount} Kart</span>
                  </button>
                );
              })}
            </div>

            {/* Intention Input + Reversed Toggle + Action Buttons */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-[#1E2638]">
              <div className="flex flex-1 flex-wrap sm:flex-nowrap items-center gap-3">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Niyetiniz veya odak sorunuz (isteğe bağlı)..."
                  className="w-full sm:flex-1 bg-[#07090E] border border-[#1E2638] rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#D4A359]"
                />
                <label className="flex items-center gap-2 text-xs text-slate-300 whitespace-nowrap cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allowReversed}
                    onChange={(e) => setAllowReversed(e.target.checked)}
                    className="accent-[#D4A359]"
                  />
                  <span>Ters Kartlar Aktif</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleSaveCurrentReading}
                  className="px-3 py-2 rounded-lg border border-[#1E2638] text-xs font-medium text-slate-200 hover:border-[#D4A359] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {savedToast ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Kaydedildi</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-3.5 h-3.5 text-[#D4A359]" />
                      <span>Günlüğe Kaydet</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={flipAll}
                  className="px-3 py-2 rounded-lg border border-[#1E2638] text-xs font-medium text-slate-300 hover:border-[#D4A359]/50 hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Tümünü Aç
                </button>
                <button
                  type="button"
                  onClick={handleDraw}
                  disabled={isShuffling}
                  className="px-4 py-2 rounded-lg bg-[#D4A359] hover:bg-[#E5B869] text-[#07090E] text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <Shuffle className={`w-4 h-4 ${isShuffling ? 'animate-spin' : ''}`} />
                  <span>Karıştır ve Çek</span>
                </button>
              </div>
            </div>
          </section>

          {/* Spread Layout */}
          {selectedSpreadId === 'celtic_cross' && reading.drawnCards.length === 10 ? (
            <div className="space-y-4">
              <div className="hidden lg:grid grid-cols-12 gap-4 items-center">
                <div className="col-span-8 bg-[#090D15] border border-[#1E2638] rounded-xl p-4 grid grid-cols-4 gap-3 items-center">
                  <div>{renderCardTile(reading.drawnCards[3], 3, true)}</div>
                  <div className="col-span-2 space-y-3">
                    <div className="max-w-[180px] mx-auto">{renderCardTile(reading.drawnCards[4], 4, true)}</div>
                    <div className="grid grid-cols-2 gap-3">
                      {renderCardTile(reading.drawnCards[0], 0, true)}
                      {renderCardTile(reading.drawnCards[1], 1, true)}
                    </div>
                    <div className="max-w-[180px] mx-auto">{renderCardTile(reading.drawnCards[2], 2, true)}</div>
                  </div>
                  <div>{renderCardTile(reading.drawnCards[5], 5, true)}</div>
                </div>

                <div className="col-span-4 bg-[#090D15] border border-[#1E2638] rounded-xl p-4 grid grid-cols-2 gap-3">
                  {renderCardTile(reading.drawnCards[9], 9, true)}
                  {renderCardTile(reading.drawnCards[8], 8, true)}
                  {renderCardTile(reading.drawnCards[7], 7, true)}
                  {renderCardTile(reading.drawnCards[6], 6, true)}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 lg:hidden">
                {reading.drawnCards.map((drawn, idx) => renderCardTile(drawn, idx))}
              </div>
            </div>
          ) : (
            <div
              className={`grid gap-4 ${
                reading.drawnCards.length === 1
                  ? 'grid-cols-1 max-w-xs mx-auto'
                  : reading.drawnCards.length === 2
                  ? 'grid-cols-1 sm:grid-cols-2 max-w-xl mx-auto'
                  : reading.drawnCards.length === 3
                  ? 'grid-cols-1 sm:grid-cols-3 max-w-4xl mx-auto'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
              }`}
            >
              {reading.drawnCards.map((drawn, idx) => renderCardTile(drawn, idx))}
            </div>
          )}

          {/* Active Card Reading & Astro-Tarot Synthesis */}
          {focusedDrawn && (
            <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#1E2638]">
                <div>
                  <span className="text-xs font-mono text-[#E5B869] block">
                    Pozisyon {focusedDrawn.position.index} · {focusedDrawn.position.titleTr}
                    {question.trim() ? ` · Odak: ${question.trim()}` : ''}
                  </span>
                  <h3 className="font-cinzel text-lg sm:text-xl font-bold text-slate-100 mt-0.5">
                    {isFocusedFlipped
                      ? `${focusedDrawn.card.nameTr} (${focusedDrawn.isReversed ? 'Ters' : 'Düz'})`
                      : 'Kart Henüz Kapalı'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">{focusedDrawn.position.descriptionTr}</p>
                </div>

                {isFocusedFlipped && (
                  <span className="text-xs font-mono text-slate-400">
                    {focusedDrawn.card.name} · {focusedDrawn.card.element} · {focusedDrawn.card.astrology}
                  </span>
                )}
              </div>

              {!isFocusedFlipped ? (
                <div className="py-6 text-center">
                  <p className="text-xs text-slate-400 mb-3">
                    Bu pozisyonun yorumunu ve Astro-Tarot sentezini görmek için kartı açın.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCardClick(focusedIndex)}
                    className="px-4 py-2 rounded-lg bg-[#D4A359] text-[#07090E] text-xs font-semibold cursor-pointer"
                  >
                    Kartı Aç
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4 text-xs sm:text-sm">
                  <div className="lg:col-span-7 space-y-3">
                    <div>
                      <span className="text-xs font-mono text-slate-400 block mb-1">
                        {focusedDrawn.isReversed ? 'Ters Konum Yorumu' : 'Düz Konum Yorumu'}
                      </span>
                      <p className="text-slate-200 leading-relaxed">
                        {focusedDrawn.isReversed
                          ? focusedDrawn.card.reversedMeaning
                          : focusedDrawn.card.uprightMeaning}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#1E2638]">
                      <span className="text-xs font-mono text-slate-400 block mb-1">Sembolizm</span>
                      <p className="text-slate-300 leading-relaxed">{focusedDrawn.card.symbolism}</p>
                    </div>
                  </div>

                  <div className="lg:col-span-5 bg-[#090D15] border border-[#1E2638] rounded-lg p-4 space-y-2.5">
                    <span className="text-xs font-mono uppercase tracking-wider text-[#E5B869] block">
                      Natal Harita & Astro-Tarot Sentezi
                    </span>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {synthesizeAstroTarot(
                        focusedDrawn.card,
                        focusedDrawn.isReversed,
                        userSunSign,
                        userMoonSign,
                        userAscSign
                      )}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 pt-2 border-t border-[#1E2638]">
                      Anahtar Kelimeler:{' '}
                      {(focusedDrawn.isReversed
                        ? focusedDrawn.card.reversedKeywords
                        : focusedDrawn.card.uprightKeywords
                      ).join(' · ')}
                    </p>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {activeTab === 'browser' && (
        <div className="space-y-4">
          <div className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Kart adı, gezegen veya anahtar kelime..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#D4A359]"
              />
            </div>

            <div className="flex flex-wrap gap-1 text-xs">
              {[
                { id: 'all', label: `Tümü (${fullDeck.length})` },
                { id: 'Major', label: 'Büyük Arkana (22)' },
                { id: 'Wands', label: 'Değnekler (14)' },
                { id: 'Cups', label: 'Kupalar (14)' },
                { id: 'Swords', label: 'Kılıçlar (14)' },
                { id: 'Pentacles', label: 'Tılsımlar (14)' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setBrowserFilter(f.id)}
                  className={`px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    browserFilter === f.id
                      ? 'bg-[#D4A359] text-[#07090E]'
                      : 'bg-[#090D15] text-slate-400 hover:text-slate-100 border border-[#1E2638]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelectedCardDetail(card)}
                className="text-left bg-[#0D111A] rounded-xl border border-[#1E2638] p-4 hover:border-[#D4A359]/60 transition-colors cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2">
                    <span>
                      {card.arcana === 'Major'
                        ? `Büyük Arkana ${toRoman(card.number)}`
                        : SUIT_LABELS_TR[card.suit]}
                    </span>
                    <span className="text-[#E5B869]">{card.element}</span>
                  </div>

                  <div className="flex items-center gap-3 mb-2.5">
                    <SuitGeometricEmblem suit={card.suit} className="w-9 h-9 shrink-0" />
                    <div>
                      <h4 className="font-cinzel text-sm font-bold text-slate-100">{card.nameTr}</h4>
                      <span className="text-[11px] font-mono text-slate-400">
                        {card.name} · {card.astrology}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed mb-3">
                    {card.uprightMeaning}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-[#1E2638] text-[10px] font-mono text-slate-400 truncate w-full">
                  {card.uprightKeywords.slice(0, 3).join(' · ')}
                </div>
              </button>
            ))}
          </div>

          {selectedCardDetail && (
            <div
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setSelectedCardDetail(null)}
            >
              <div
                className="bg-[#0D111A] rounded-xl border border-[#D4A359]/50 max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between border-b border-[#1E2638] pb-3">
                  <div className="flex items-center gap-3">
                    <SuitGeometricEmblem suit={selectedCardDetail.suit} className="w-10 h-10 shrink-0" />
                    <div>
                      <h3 className="font-cinzel text-lg font-bold text-slate-100">
                        {selectedCardDetail.nameTr}
                      </h3>
                      <span className="text-xs text-slate-400 font-mono">
                        {selectedCardDetail.name} ·{' '}
                        {selectedCardDetail.arcana === 'Major'
                          ? 'Büyük Arkana'
                          : SUIT_LABELS_TR[selectedCardDetail.suit]}{' '}
                        · {selectedCardDetail.astrology}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCardDetail(null)}
                    aria-label="Kapat"
                    className="text-slate-400 hover:text-white p-1 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="p-3.5 rounded-lg bg-[#090D15] border border-[#1E2638]">
                    <strong className="text-emerald-400 text-xs font-mono block mb-1">Düz Anlam</strong>
                    <p className="text-slate-200 leading-relaxed">{selectedCardDetail.uprightMeaning}</p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-[#090D15] border border-[#1E2638]">
                    <strong className="text-amber-400 text-xs font-mono block mb-1">Ters Anlam</strong>
                    <p className="text-slate-200 leading-relaxed">{selectedCardDetail.reversedMeaning}</p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-[#090D15] border border-[#1E2638]">
                    <strong className="text-[#E5B869] text-xs font-mono block mb-1">
                      Sembolizm & Natal Sentez
                    </strong>
                    <p className="text-slate-300 leading-relaxed mb-2">{selectedCardDetail.symbolism}</p>
                    <p className="text-slate-400 text-xs leading-relaxed">
                      {synthesizeAstroTarot(
                        selectedCardDetail,
                        false,
                        userSunSign,
                        userMoonSign,
                        userAscSign
                      )}
                    </p>
                  </div>

                  <div className="pt-2 text-xs font-mono text-slate-400">
                    <span className="text-slate-300">Düz:</span>{' '}
                    {selectedCardDetail.uprightKeywords.join(' · ')}
                    <br />
                    <span className="text-slate-300">Ters:</span>{' '}
                    {selectedCardDetail.reversedKeywords.join(' · ')}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'journal' && (
        <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#1E2638]">
            <div>
              <h3 className="font-cinzel text-base font-bold text-slate-100">
                Kayıtlı Tarot Açılım Günlüğü
              </h3>
              <p className="text-xs text-slate-400">
                Daha önce kaydettiğiniz açılımları yeniden masaya yükleyebilir veya silebilirsiniz
              </p>
            </div>
          </div>

          {journal.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-400 py-8 text-center">
              Henüz kaydedilmiş bir Tarot açılımı yok. Açılım Masası'nda kart çektikten sonra "Günlüğe Kaydet" butonunu kullanabilirsiniz.
            </p>
          ) : (
            <div className="divide-y divide-[#1E2638]">
              {journal.map((item) => {
                const dateLabel = new Date(item.createdAt).toLocaleString('tr-TR', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                const cardNames = item.cards
                  .map((c) => {
                    const found = fullDeck.find((x) => x.id === c.cardId);
                    return `${found?.nameTr || c.cardId}${c.isReversed ? ' (Ters)' : ''}`;
                  })
                  .join(' · ');

                return (
                  <div
                    key={item.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-slate-100">{item.question}</span>
                        <span className="text-slate-500">·</span>
                        <span className="font-mono text-[#E5B869]">{item.spreadNameTr}</span>
                        <span className="text-slate-500">·</span>
                        <span className="font-mono text-slate-400">{dateLabel}</span>
                      </div>
                      <p className="text-xs text-slate-400 truncate">{cardNames}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleLoadFromJournal(item)}
                        className="px-3 py-1.5 rounded-lg border border-[#2B364F] bg-[#121826] hover:border-[#D4A359] text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
                      >
                        Masada Aç
                      </button>
                      <button
                        type="button"
                        onClick={() => setJournal(deleteTarotReading(item.id))}
                        aria-label="Açılımı sil"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
