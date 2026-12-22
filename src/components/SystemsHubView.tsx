import React, { useState, useMemo } from 'react';
import { BirthInput, FortuneDossier } from '../types';
import { HD_CENTER_NAMES_TR } from '../services/humanDesignEngine';
import { calculateEbced } from '../services/ebcedEngine';
import {
  ENNEAGRAM_QUIZ_STEPS,
  saveEnneagram,
  scoreEnneagramQuiz,
} from '../services/enneagramEngine';
import { castIChingReading, IChingReading } from '../services/iChingEngine';
import { playOrbChime, playAstrolabeTick } from '../services/ambientAudioService';
import { hapticSelect, hapticTick } from '../services/hapticService';
import iconSystemsImg from '../assets/optimized/nav_icon_systems.webp';
import { ChevronRight, RefreshCw, Check } from 'lucide-react';

type SystemSubTab = 'overview' | 'hd' | 'enneagram' | 'ebced' | 'iching';

interface SystemsHubViewProps {
  birthInput: BirthInput;
  dossier: FortuneDossier;
  isThinking: boolean;
  onEnneagramUpdated: () => void;
  onAskOracle: (prompt: string) => void;
}

export const SystemsHubView: React.FC<SystemsHubViewProps> = ({
  birthInput,
  dossier,
  isThinking,
  onEnneagramUpdated,
  onAskOracle,
}) => {
  const [subTab, setSubTab] = useState<SystemSubTab>('overview');
  const [ebcedCustomQuery, setEbcedCustomQuery] = useState('');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizSaved, setQuizSaved] = useState(false);

  const [iChingQuestion, setIChingQuestion] = useState('');
  const [iChingReading, setIChingReading] = useState<IChingReading | null>(null);

  const customEbced = useMemo(
    () => (ebcedCustomQuery.trim() ? calculateEbced(ebcedCustomQuery.trim()) : null),
    [ebcedCustomQuery]
  );

  const hd = dossier.humanDesign;
  const en = dossier.enneagram;
  const eb = dossier.ebced;
  const num = dossier.numerology;

  const handleFinishQuiz = () => {
    const result = scoreEnneagramQuiz(quizAnswers);
    saveEnneagram(birthInput, result.type, result.wing);
    setQuizSaved(true);
    setQuizOpen(false);
    hapticSelect();
    playOrbChime();
    onEnneagramUpdated();
    setTimeout(() => setQuizSaved(false), 2500);
  };

  const handleCastIChing = (e: React.FormEvent) => {
    e.preventDefault();
    hapticSelect();
    playOrbChime();
    const reading = castIChingReading(iChingQuestion || 'Şu anki durumumda ne yapmalıyım?');
    setIChingReading(reading);
  };

  const subTabs: { id: SystemSubTab; label: string }[] = [
    { id: 'overview', label: 'Özet' },
    { id: 'hd', label: 'Human Design' },
    { id: 'enneagram', label: 'Enneagram' },
    { id: 'ebced', label: 'Ebced' },
    { id: 'iching', label: 'I Ching' },
  ];

  const allQuizAnswered = ENNEAGRAM_QUIZ_STEPS.every(
    (s) => typeof quizAnswers[s.id] === 'number'
  );

  return (
    <div className="glass-panel sm:rounded-2xl overflow-hidden">
      <div className="px-3.5 sm:px-5 py-3 border-b border-[#D4AF37]/16 bg-[#071016]/70 space-y-2.5">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={iconSystemsImg}
              alt="6 Sistem Analizi"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full border border-[#D4AF37]/60 object-cover shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-retro italic text-base sm:text-lg font-bold text-[#F4EFE0] leading-tight truncate">
                6 Sistem Çapraz Analiz
              </h2>
              <p className="text-[11px] text-[#9AA2A5] truncate">
                Batı · Numeroloji · Human Design · Enneagram · Ebced · I Ching
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isThinking}
            onClick={() => {
              playOrbChime();
              onAskOracle(
                'Batı Astrolojisi, Numeroloji, Human Design, Enneagram ve Ebced verilerimin tamamını çapraz kontrol et. Geçmişimdeki ana hata, bugünkü en büyük risk ve önümdeki 30 günün net tahminini 3 kısa, felsefesiz cümlede söyle.'
              );
            }}
            className="h-8 px-3 rounded-lg bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-[11px] font-bold whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer disabled:opacity-45"
          >
            <span>Hepsini Sor</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex overflow-x-auto no-scrollbar gap-1 pt-0.5">
          {subTabs.map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  hapticTick();
                  playAstrolabeTick('house');
                  setSubTab(t.id);
                }}
                className={`h-8 px-3 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37] text-[#060A0E]'
                    : 'bg-[#0C161D] text-[#9AA2A5] border border-[#D4AF37]/16 hover:text-[#F4EFE0]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-3.5 sm:p-5 space-y-4">
        {subTab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
            <div className="glass-card p-3.5 rounded-xl space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#F2D680]">Batı Astrolojisi</span>
                <span className="text-[#9AA2A5] truncate">{dossier.sunSignTr} / {dossier.moonSignTr}</span>
              </div>
              <p className="text-xs text-[#E5DFD0] leading-snug">
                {dossier.shadowWarnings[0] || dossier.coreAuraSummary}
              </p>
            </div>

            <div className="glass-card p-3.5 rounded-xl space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#F2D680]">Numeroloji</span>
                <span className="text-[#6EE7B7] font-semibold truncate">{num.personalDayTag} · {num.personalMonthTag}</span>
              </div>
              <p className="text-xs text-[#E5DFD0] leading-snug">{num.activePinnacleStory}</p>
            </div>

            <button
              type="button"
              onClick={() => setSubTab('hd')}
              className="glass-card text-left p-3.5 rounded-xl hover:border-[#D4AF37]/50 space-y-1 cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#F2D680]">Human Design</span>
                <span className="text-[#F4EFE0] font-semibold truncate">{hd.energyType} · {hd.profile}</span>
              </div>
              <p className="text-xs text-[#E5DFD0] leading-snug">{hd.bluntRule}</p>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('enneagram')}
              className="glass-card text-left p-3.5 rounded-xl hover:border-[#D4AF37]/50 space-y-1 cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#F2D680]">Enneagram</span>
                <span className="text-[#F4EFE0] font-semibold">
                  Tip {en.type}w{en.wing} {en.source === 'test' ? '✓' : '(tahmin)'}
                </span>
              </div>
              <p className="text-xs text-[#E5DFD0] leading-snug">
                Korku: {en.info.coreFear}. {en.info.futureRule}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('ebced')}
              className="glass-card text-left p-3.5 rounded-xl hover:border-[#D4AF37]/50 space-y-1 cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#F2D680]">Ebced Hesabı</span>
                <span className="font-mono font-bold text-[#6EE7B7]">
                  {eb.kebirTotal} · {eb.dominantElement}
                </span>
              </div>
              <p className="text-xs text-[#E5DFD0] leading-snug">{eb.elementVerdict}</p>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('iching')}
              className="glass-card text-left p-3.5 rounded-xl border-[#D4AF37]/38 bg-gradient-to-br from-[#D4AF37]/10 to-transparent hover:border-[#F2D680] space-y-1 cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#F2D680]">I Ching (Anlık)</span>
                <span className="text-[#6EE7B7] font-semibold">3 Para Dök →</span>
              </div>
              <p className="text-xs text-[#E5DFD0] leading-snug">
                {iChingReading
                  ? `#${iChingReading.primary.number} ${iChingReading.primary.nameTr}: ${iChingReading.primary.bluntVerdict}`
                  : 'Aklındaki tek soruya odaklan; 6 çizgilik anlık net yanıt al.'}
              </p>
            </button>
          </div>
        )}

        {subTab === 'hd' && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-2.5 border-y border-[#D4AF37]/16 text-xs">
              <div>
                <span className="text-[10px] text-[#8F9699] block">Enerji Tipi</span>
                <strong className="text-[#F4EFE0]">{hd.energyType}</strong>
              </div>
              <div>
                <span className="text-[10px] text-[#8F9699] block">Profil</span>
                <strong className="text-[#F4EFE0]">{hd.profile} · {hd.profileTitle}</strong>
              </div>
              <div>
                <span className="text-[10px] text-[#8F9699] block">Karar Otoritesi</span>
                <strong className="text-[#F2D680]">{hd.innerAuthorityTr}</strong>
              </div>
              <div>
                <span className="text-[10px] text-[#8F9699] block">Yanlış Yol Alarmı</span>
                <strong className="text-[#FDA4AF]">{hd.notSelfThemeTr}</strong>
              </div>
            </div>

            <div className="space-y-1.5 text-xs leading-relaxed text-[#E5DFD0]">
              {dossier.isTimeApproximate && (
                <p className="text-[#FDA4AF]">
                  Doğum saatin bilinmediği için bu profil öğlen 12:00’ye göre tahminidir; yorumlarda kullanılmaz.
                </p>
              )}
              <p><strong className="text-[#F2D680]">Strateji:</strong> {hd.strategyTr}</p>
              <p><strong className="text-[#F2D680]">Karar Kuralı:</strong> {hd.authorityRuleTr}</p>
              <p><strong className="text-[#F2D680]">Net Gerçek:</strong> {hd.bluntRule}</p>
              <p><strong className="text-[#FDA4AF]">Geçmiş Hata:</strong> {hd.pastPattern}</p>
              <p><strong className="text-[#6EE7B7]">Bundan Sonra:</strong> {hd.futureAdvice}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
              <div className="glass-card p-3 rounded-xl">
                <span className="font-bold text-[#6EE7B7] block mb-0.5">Tanımlı Merkezler</span>
                <span className="text-[#E5DFD0]">
                  {hd.definedCenters.map((c) => HD_CENTER_NAMES_TR[c]).join(' · ') || 'Hiçbiri (Tam Reflektör)'}
                </span>
              </div>
              <div className="glass-card p-3 rounded-xl">
                <span className="font-bold text-[#F2D680] block mb-0.5">Aktif Kanallar</span>
                <span className="text-[#E5DFD0]">
                  {hd.activeChannels.map((c) => `${c.gates[0]}-${c.gates[1]} ${c.nameTr}`).join(' · ') || 'Yok'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-[#9AA2A5]">
              <span className="font-mono">88° Tasarım: {hd.designDateIso}</span>
              <button
                type="button"
                disabled={isThinking}
                onClick={() =>
                  onAskOracle(
                    `Human Design profilim ${hd.energyType} (${hd.profile}) ve otoritem ${hd.innerAuthorityTr}. İş, para ve ilişkilerde hangi kararı hemen değiştirmeliyim? Kısa söyle.`
                  )
                }
                className="font-semibold text-[#F2D680] hover:text-[#6EE7B7] underline underline-offset-4 cursor-pointer shrink-0"
              >
                Detaylı Yorumla
              </button>
            </div>
          </div>
        )}

        {subTab === 'enneagram' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#D4AF37]/16">
              <div>
                <h3 className="font-retro italic text-base font-bold text-[#F4EFE0]">
                  Tip {en.type}w{en.wing} · {en.info.titleTr}
                </h3>
                <span className="text-[11px] text-[#9AA2A5]">
                  {en.source === 'test' ? 'Öz-gözlem testiyle doğrulandı' : 'Haritadan ön tahmin — 6 soruda kesinleştir'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuizAnswers({});
                  setQuizOpen((prev) => !prev);
                }}
                className="h-8 px-3 rounded-lg bg-[#D4AF37] text-[#060A0E] text-[11px] font-bold cursor-pointer"
              >
                {quizOpen ? 'Kapat' : en.source === 'test' ? 'Testi Yenile' : 'Hızlı Testi Çöz'}
              </button>
            </div>

            {quizSaved && (
              <div className="p-2.5 rounded-xl bg-[#10B981]/18 border border-[#34D399]/35 text-[#6EE7B7] text-xs font-semibold flex items-center gap-1.5">
                <Check className="w-4 h-4" />
                <span>Enneagram tipin kaydedildi ve hafızaya bağlandı.</span>
              </div>
            )}

            {quizOpen ? (
              <div className="space-y-3">
                {ENNEAGRAM_QUIZ_STEPS.map((step, sIdx) => (
                  <div key={step.id} className="space-y-1.5">
                    <span className="text-xs font-bold text-[#F4EFE0] block">
                      {sIdx + 1}. {step.question}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {step.options.map((opt, oIdx) => {
                        const selected = quizAnswers[step.id] === oIdx;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => {
                              hapticTick();
                              setQuizAnswers((prev) => ({ ...prev, [step.id]: oIdx }));
                            }}
                            className={`text-left px-3 py-2 rounded-lg text-xs border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#D4AF37] text-[#060A0E] border-[#F2D680] font-bold'
                                : 'bg-[#0C161D] text-[#E5DFD0] border-[#D4AF37]/16 hover:border-[#D4AF37]/45'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  disabled={!allQuizAnswered}
                  onClick={handleFinishQuiz}
                  className="h-9 px-4 rounded-lg bg-[#10B981] text-[#060A0E] text-xs font-bold disabled:opacity-35 cursor-pointer"
                >
                  Hesapla ve Kaydet
                </button>
              </div>
            ) : (
              <div className="space-y-1.5 text-xs leading-relaxed text-[#E5DFD0]">
                <p><strong className="text-[#F2D680]">Temel Korku:</strong> {en.info.coreFear}</p>
                <p><strong className="text-[#F2D680]">Temel Arzu:</strong> {en.info.coreDesire}</p>
                <p><strong className="text-[#FDA4AF]">Kör Nokta:</strong> {en.info.blindSpot}</p>
                <p><strong className="text-[#FDA4AF]">Stres Altında (→ Tip {en.info.stressArrow}):</strong> {en.info.stressBehavior}</p>
                <p><strong className="text-[#6EE7B7]">Gelişimde (→ Tip {en.info.growthArrow}):</strong> {en.info.growthBehavior}</p>
                <p><strong className="text-[#F2D680]">Net Kural:</strong> {en.info.futureRule}</p>
              </div>
            )}
          </div>
        )}

        {subTab === 'ebced' && (
          <div className="space-y-3.5">
            <div className="flex gap-2">
              <input
                type="text"
                value={ebcedCustomQuery}
                onChange={(e) => setEbcedCustomQuery(e.target.value)}
                placeholder="Başka isim veya kelime dene (ör. Evlilik, Bereket)"
                className="flex-1 h-10 px-3 rounded-xl bg-[#060C12] border border-[#D4AF37]/24 text-xs text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none focus:border-[#D4AF37]"
              />
              {ebcedCustomQuery && (
                <button
                  type="button"
                  onClick={() => setEbcedCustomQuery('')}
                  className="h-10 px-3 rounded-xl bg-[#0C161D] border border-[#D4AF37]/20 text-xs font-semibold text-[#B9B2A0] cursor-pointer"
                >
                  Sıfırla
                </button>
              )}
            </div>

            {(() => {
              const activeEb = customEbced || eb;
              return (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-2.5 border-y border-[#D4AF37]/16 text-xs">
                    <div>
                      <span className="text-[10px] text-[#8F9699] block">Kebir Toplam</span>
                      <strong className="font-mono text-base text-[#F2D680]">{activeEb.kebirTotal}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#8F9699] block">Sağir (Mod 12)</span>
                      <strong className="text-[#F4EFE0]">{activeEb.sagirMod12} · {activeEb.signTr}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#8F9699] block">Kök (Mod 9)</span>
                      <strong className="font-mono text-[#F4EFE0]">{activeEb.rootMod9}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#8F9699] block">Baskın Unsur</span>
                      <strong className="text-[#6EE7B7]">{activeEb.dominantElement}</strong>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs leading-relaxed text-[#E5DFD0]">
                    <p><strong className="text-[#F2D680]">Gezegen:</strong> {activeEb.rulerTr} — {activeEb.signEnergy}</p>
                    <p><strong className="text-[#F2D680]">Unsur Hükmü:</strong> {activeEb.elementVerdict}</p>
                    <p><strong className="text-[#F2D680]">Kök Anlam:</strong> {activeEb.rootMeaning}</p>
                    <p><strong className="text-[#6EE7B7]">Zaman İzi:</strong> {activeEb.pastHint} {activeEb.futureHint}</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeEb.letters.slice(0, 18).map((l, idx) => (
                      <div
                        key={idx}
                        className="px-2 py-1 rounded-lg bg-[#0C161D] border border-[#D4AF37]/18 text-[10px] font-mono flex items-center gap-1"
                      >
                        <strong className="text-[#F4EFE0]">{l.latin}</strong>
                        <span className="text-[#F2D680]">{l.arabic}</span>
                        <span className="text-[#9AA2A5]">{l.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {subTab === 'iching' && (
          <div className="space-y-3.5">
            <form onSubmit={handleCastIChing} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={iChingQuestion}
                onChange={(e) => setIChingQuestion(e.target.value)}
                placeholder="Net bir soruya odaklan (ör. Bu teklifi kabul edeyim mi?)"
                className="flex-1 h-10 px-3 rounded-xl bg-[#060C12] border border-[#D4AF37]/24 text-xs text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>3 Para Dök</span>
              </button>
            </form>

            {iChingReading ? (
              <div className="glass-card p-4 rounded-xl border-[#D4AF37]/42 space-y-2.5 bg-gradient-to-br from-[#D4AF37]/10 to-transparent">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold text-[#F2D680] block">
                      Heksagram #{iChingReading.primary.number}
                    </span>
                    <h3 className="font-retro italic text-lg font-bold text-[#F4EFE0] flex items-center gap-2">
                      <span className="text-2xl text-[#F2D680] leading-none">{iChingReading.primary.symbol}</span>
                      <span>{iChingReading.primary.nameTr}</span>
                    </h3>
                  </div>
                  <button
                    type="button"
                    disabled={isThinking}
                    onClick={() =>
                      onAskOracle(
                        `${iChingReading.promptSummary}\nBu I Ching sonucunu doğum haritam ve numerolojimle birleştir; felsefe yapmadan 3 kısa cümlede net hükmü ver.`
                      )
                    }
                    className="h-8 px-3 rounded-lg bg-[#D4AF37] text-[#060A0E] text-[11px] font-bold whitespace-nowrap cursor-pointer"
                  >
                    Yorumlat
                  </button>
                </div>

                <div className="space-y-1 text-xs text-[#E5DFD0]">
                  <p><strong className="text-[#F2D680]">Net Cevap:</strong> {iChingReading.primary.bluntVerdict}</p>
                  <p><strong className="text-[#6EE7B7]">Yapılacak:</strong> {iChingReading.primary.actionRule}</p>
                  <p><strong className="text-[#FDA4AF]">Risk:</strong> {iChingReading.primary.watchOut}</p>
                </div>

                {iChingReading.future && (
                  <div className="pt-2 border-t border-[#D4AF37]/16 text-xs text-[#B9B2A0]">
                    <strong className="text-[#6EE7B7]">
                      Dönüşen Gelecek (Çizgi {iChingReading.changingLineNumbers.join(', ')}):{' '}
                      {iChingReading.future.symbol} #{iChingReading.future.number} {iChingReading.future.nameTr}
                    </strong>{' '}
                    — {iChingReading.future.bluntVerdict} {iChingReading.future.actionRule}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#9AA2A5]">
                Tek bir net niyet yaz ve “3 Para Dök” butonuna bas. 6 çizgilik gerçek heksagram ve değişen çizgiler anında hesaplanır.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
