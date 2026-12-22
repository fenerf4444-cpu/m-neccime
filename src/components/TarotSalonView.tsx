import React, { useState } from 'react';
import { DrawnCardState, TarotSpreadConfig, SavedTarotReading } from '../types';
import { TAROT_SPREADS, TAROT_DECK, drawSpread } from '../services/tarotEngine';
import { loadTarotJournal, saveTarotReading, deleteTarotReading } from '../services/profileStorage';
import tarotTableImg from '../assets/images/tarot_velvet_table_1797332932699.jpg';
import { RotateCcw, Eye, BookmarkPlus, Trash2, Check, ArrowRight } from 'lucide-react';

interface TarotSalonViewProps {
  personName: string;
  onInterpretWithOracle: (question: string, cards: DrawnCardState[]) => void;
}

const MAJOR_ROMAN = [
  '0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI',
];

export const TarotSalonView: React.FC<TarotSalonViewProps> = ({
  personName,
  onInterpretWithOracle,
}) => {
  const [selectedSpread, setSelectedSpread] = useState<TarotSpreadConfig>(TAROT_SPREADS[2]); // Geçmiş - Şimdi - Gelecek
  const [question, setQuestion] = useState<string>('');
  const [allowReversed, setAllowReversed] = useState<boolean>(true);
  const [drawnCards, setDrawnCards] = useState<DrawnCardState[]>([]);
  const [activeTab, setActiveTab] = useState<'table' | 'journal'>('table');
  const [journal, setJournal] = useState<SavedTarotReading[]>(() => loadTarotJournal());
  const [justSaved, setJustSaved] = useState(false);

  const visibleSpreads = TAROT_SPREADS.filter((s) =>
    ['single', 'past_present_future', 'love_relationship', 'career_wealth'].includes(s.id)
  );

  const handleDrawCards = () => {
    const raw = drawSpread(selectedSpread.id);
    const drawn = allowReversed ? raw : raw.map((c) => ({ ...c, isReversed: false }));
    setDrawnCards(drawn);
    setJustSaved(false);
    setActiveTab('table');
  };

  const handleFlipCard = (idx: number) => {
    setDrawnCards((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, isFlipped: !c.isFlipped } : c))
    );
  };

  const handleFlipAll = () => {
    setDrawnCards((prev) => prev.map((c) => ({ ...c, isFlipped: true })));
  };

  const handleSaveToJournal = () => {
    if (drawnCards.length === 0) return;
    const entry: SavedTarotReading = {
      id: `tarot_${Date.now()}`,
      createdAt: new Date().toISOString(),
      question: question.trim() || 'Genel Kalp ve Yol Niyeti',
      spreadId: selectedSpread.id,
      spreadNameTr: selectedSpread.nameTr,
      allowReversed,
      cards: drawnCards.map((c) => ({
        cardId: c.card.id,
        isReversed: c.isReversed,
        positionIndex: c.position.index,
      })),
    };
    const updated = saveTarotReading(entry);
    setJournal(updated);
    setJustSaved(true);
  };

  const handleLoadJournalReading = (entry: SavedTarotReading) => {
    const spread = TAROT_SPREADS.find((s) => s.id === entry.spreadId) || TAROT_SPREADS[0];
    setSelectedSpread(spread);
    setQuestion(entry.question);
    setAllowReversed(entry.allowReversed);
    const restored: DrawnCardState[] = entry.cards
      .map((item) => {
        const foundCard = TAROT_DECK.find((c) => c.id === item.cardId);
        const pos =
          spread.positions.find((p) => p.index === item.positionIndex) || spread.positions[0];
        if (!foundCard) return null;
        return {
          card: foundCard,
          isReversed: item.isReversed,
          position: pos,
          isFlipped: true,
        };
      })
      .filter((x): x is DrawnCardState => x !== null);
    setDrawnCards(restored);
    setActiveTab('table');
  };

  const allFlipped = drawnCards.length > 0 && drawnCards.every((c) => c.isFlipped);

  return (
    <div className="space-y-6">
      {/* Atmospheric Velvet Tarot Table Hero */}
      <section className="relative rounded-xl overflow-hidden border border-[#1E2638] bg-[#0D111A]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 relative min-h-[220px]">
            <img
              src={tarotTableImg}
              alt="Mum ışığında Tarot kadife masası"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-[#0D111A]/30 to-[#0D111A]"
              aria-hidden="true"
            />
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                <span className="text-xs text-[#D4A359]">
                  {personName} için Tarot Masası
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('table')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      activeTab === 'table'
                        ? 'bg-[#D4A359] text-[#07090E]'
                        : 'bg-[#07090E] text-slate-400 border border-[#1E2638]'
                    }`}
                  >
                    Kart Çek
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('journal')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      activeTab === 'journal'
                        ? 'bg-[#D4A359] text-[#07090E]'
                        : 'bg-[#07090E] text-slate-400 border border-[#1E2638]'
                    }`}
                  >
                    Defterim
                  </button>
                </div>
              </div>

              <h1 className="font-cinzel text-2xl font-bold text-[#F6E3BC]">
                Kadife Masa Üstünde Kart Açılımı
              </h1>
              <p className="text-sm text-slate-400 mt-1.5 leading-relaxed max-w-xl">
                Aklındaki niyeti fısılda, açılımını seç ve kartları aç. İstersen açılan kartları tek dokunuşla Müneccime Zümrüt'e gönderip haritanla birlikte canlı falına ekletebilirsin.
              </p>
            </div>

            {activeTab === 'table' && (
              <div className="space-y-3 pt-2 border-t border-[#1E2638]">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Niyetini yaz (ör. Kalbimdeki kişiyle yolumuz nasıl devam eder?)"
                  className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#D4A359]"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {visibleSpreads.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => {
                          setSelectedSpread(sp);
                          setDrawnCards([]);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          selectedSpread.id === sp.id
                            ? 'bg-[#D4A359]/20 text-[#E5B869] border border-[#D4A359]'
                            : 'bg-[#07090E] text-slate-400 border border-[#1E2638] hover:text-slate-200'
                        }`}
                      >
                        {sp.nameTr.replace(/\s*\(\d+\s*Kart\)/gi, '')}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={allowReversed}
                        onChange={(e) => setAllowReversed(e.target.checked)}
                        className="accent-[#D4A359]"
                      />
                      <span>Ters Kartlar</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleDrawCards}
                      className="px-5 py-2 rounded-lg bg-[#D4A359] hover:bg-[#E5B869] text-[#07090E] font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Kartları Karıştır ve Çek
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {activeTab === 'journal' ? (
        <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-6 space-y-4">
          <h2 className="font-cinzel text-lg font-bold text-slate-100">
            Daha Önce Açtığın Kartlar
          </h2>

          {journal.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              Henüz kaydettiğin bir açılım yok. Kart çekip "Deftere Kaydet" butonuna basabilirsin.
            </p>
          ) : (
            <div className="divide-y divide-[#1E2638]">
              {journal.map((entry) => (
                <div
                  key={entry.id}
                  className="py-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">
                      {entry.question}
                    </h3>
                    <p className="text-xs text-[#D4A359] mt-0.5">
                      {entry.spreadNameTr.replace(/\s*\(\d+\s*Kart\)/gi, '')} ·{' '}
                      {entry.cards
                        .map((c) => {
                          const found = TAROT_DECK.find((d) => d.id === c.cardId);
                          return `${found?.nameTr || c.cardId}${c.isReversed ? ' (Ters)' : ''}`;
                        })
                        .join(' · ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleLoadJournalReading(entry)}
                      className="px-3 py-1.5 rounded-lg bg-[#121826] border border-[#1E2638] hover:border-[#D4A359] text-xs text-slate-200 cursor-pointer"
                    >
                      Açılımı Gör
                    </button>
                    <button
                      type="button"
                      onClick={() => setJournal(deleteTarotReading(entry.id))}
                      aria-label="Kaydı sil"
                      className="p-2 text-slate-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : drawnCards.length > 0 ? (
        <div className="space-y-6">
          {/* Action Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0D111A] border border-[#1E2638] rounded-xl px-5 py-3.5">
            <span className="text-xs text-slate-300">
              {allFlipped
                ? 'Tüm kartlar açıldı. Şimdi Müneccime Zümrüt haritanla birlikte yorumlayabilir.'
                : 'Üzerine dokunarak kartları tek tek ya da topluca çevirebilirsin.'}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {!allFlipped && (
                <button
                  type="button"
                  onClick={handleFlipAll}
                  className="px-3.5 py-2 rounded-lg bg-[#121826] border border-[#1E2638] hover:border-[#D4A359] text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#D4A359]" />
                  <span>Hepsini Çevir</span>
                </button>
              )}

              {allFlipped && (
                <>
                  <button
                    type="button"
                    onClick={handleSaveToJournal}
                    className="px-3.5 py-2 rounded-lg bg-[#121826] border border-[#1E2638] hover:border-[#D4A359] text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    {justSaved ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-300">Kaydedildi</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-3.5 h-3.5 text-[#D4A359]" />
                        <span>Deftere Kaydet</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onInterpretWithOracle(
                        question.trim() || 'Açtığım Tarot kartlarını benim haritamla birleştirip yorumlar mısın?',
                        drawnCards
                      )
                    }
                    className="px-4 py-2 rounded-lg bg-[#D4A359] hover:bg-[#E5B869] text-[#07090E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Müneccime Kartları Yorumlasın</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handleDrawCards}
                className="px-3 py-2 rounded-lg border border-[#1E2638] text-xs text-slate-400 hover:text-slate-100 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Yeniden Çek</span>
              </button>
            </div>
          </div>

          {/* 3D Flip Tarot Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {drawnCards.map((item, idx) => {
              const roman =
                item.card.arcana === 'Major' ? MAJOR_ROMAN[item.card.number] || '' : '';
              return (
                <div key={item.card.id} className="space-y-3">
                  <div
                    onClick={() => handleFlipCard(idx)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') handleFlipCard(idx);
                    }}
                    className="perspective h-72 cursor-pointer group"
                  >
                    <div
                      className={`relative w-full h-full transition-transform duration-700 transform-style-3d ${
                        item.isFlipped ? 'rotate-y-180' : ''
                      }`}
                    >
                      {/* Back of Card */}
                      <div className="absolute inset-0 backface-hidden rounded-xl border border-[#2A354D] bg-[#0D111A] p-4 flex flex-col items-center justify-center text-center group-hover:border-[#D4A359]">
                        <div className="w-full h-full rounded-lg border border-[#D4A359]/30 flex flex-col items-center justify-center p-4">
                          <span className="font-cinzel text-2xl text-[#D4A359] mb-2">✦</span>
                          <span className="text-xs font-cinzel text-[#E5B869]">
                            {item.position.titleTr}
                          </span>
                          <span className="text-[11px] text-slate-400 mt-1">
                            Açmak için dokun
                          </span>
                        </div>
                      </div>

                      {/* Front of Card */}
                      <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-xl border border-[#D4A359]/60 bg-[#0A0E15] p-5 flex flex-col justify-between">
                        <div className="flex items-center justify-between text-[11px] text-[#D4A359]">
                          <span>{item.position.titleTr}</span>
                          <span className="font-cinzel">{roman || item.card.element}</span>
                        </div>

                        <div className="text-center my-auto">
                          <h3
                            className={`font-cinzel text-lg font-bold text-[#F6E3BC] ${
                              item.isReversed ? 'rotate-180 opacity-85' : ''
                            }`}
                          >
                            {item.card.nameTr}
                          </h3>
                          <p className="text-xs text-slate-400 mt-1">
                            {item.isReversed ? 'Ters Konum · İçsel Uyarı' : 'Düz Konum · Açık İşaret'}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-[#1E2638] text-[11px] text-slate-400 text-center">
                          {(item.isReversed ? item.card.reversedKeywords : item.card.uprightKeywords)
                            .slice(0, 2)
                            .join(' · ')}
                        </div>
                      </div>
                    </div>
                  </div>

                  {item.isFlipped && (
                    <div className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-4 space-y-2 text-xs leading-relaxed">
                      <p className="text-slate-200">
                        {item.isReversed ? item.card.reversedMeaning : item.card.uprightMeaning}
                      </p>
                      <p className="text-[#E5B869] pt-2 border-t border-[#1E2638]">
                        {item.card.advice}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
};
