import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { BirthInput, FortuneDossier } from '../types';
import { MANSION_GUIDE } from '../data/schoolGuides';
import { HD_CENTER_GUIDE, SIGN_ROLES, SYSTEM_GUIDES, SystemId } from '../data/systemGuides';
import { SCIENCE_SOURCE, SYSTEM_SOURCES, type Source } from '../data/systemSources';
import { NAKSHATRAS } from '../services/astronomyEngine';
import type { DailyPulse } from '../services/dailyPulseEngine';
import { redirectFor } from '../services/decisionEngine';
import { calculateEbced } from '../services/ebcedEngine';
import {
  ENNEAGRAM_QUIZ_STEPS,
  ENNEAGRAM_TYPES,
  saveEnneagram,
  scoreEnneagramQuiz,
} from '../services/enneagramEngine';
import { HD_CENTER_NAMES_TR } from '../services/humanDesignEngine';
import { castIChingReading, IChingReading } from '../services/iChingEngine';
import { explainNumerology } from '../services/numerologyEngine';
import {
  PACE_LABEL,
  explainEbced,
  explainEnneagram,
  explainHumanDesign,
  readCross,
  readSystemToday,
  readTrigrams,
} from '../services/systemInsightEngine';
import { formatDayTr } from '../services/personalSignalEngine';
import { SCHOOL_IDS, type SchoolId, buildSchoolReports, readRulersNow, readSchools } from '../services/schools/schoolReadings';
import { birthMs, nextLocalMidnight } from '../services/schools/moment';
import { describeCastForAi } from '../services/systemFacts';
import { playOrbChime, playAstrolabeTick } from '../services/ambientAudioService';
import { hapticSelect, hapticTick } from '../services/hapticService';
import { Legend } from './analysis/AnalysisCharts';
import { ChartSigil } from './ChartSigil';
import { NameFigure } from './NameFigure';
import { FIELD, Facts, More, PRIMARY, Section } from './ReadingParts';
import { LifeBands, MayaWheel, MoonRing, PillarsFigure } from './schools/SchoolDiagrams';
import { AgreementFigure, BodyGraph, EnneagramFigure, HexagramFigure } from './SystemDiagrams';

export type SubTab = 'overview' | SystemId;

/** Pictures appear as soon as their file is in the folder; without one the screen simply starts with text. */
const PICTURES = import.meta.glob<string>('../assets/systems/system-*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const pictureOf = (id: SubTab): string | undefined => PICTURES[`../assets/systems/system-${id}.webp`];

const guideOf = (id: SystemId) => SYSTEM_GUIDES.find((g) => g.id === id)!;
const isSchool = (id: SubTab): id is SchoolId => SCHOOL_IDS.includes(id as SchoolId);

const NAKSHATRA_NAMES = NAKSHATRAS.map((n) => n.name);
const MANSION_NAMES = MANSION_GUIDE.map((m) => m.name);

const SourceList: React.FC<{ sources: Source[] }> = ({ sources }) => (
  <ul className="space-y-1">
    {sources.map(({ title, url }) => (
      <li key={url}>
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline decoration-[#D4AF37]/50 underline-offset-4 text-[#F2D680]">
          {title}
        </a>
      </li>
    ))}
  </ul>
);

interface SystemsHubViewProps {
  view: SubTab;
  onView: (view: SubTab) => void;
  birthInput: BirthInput;
  dossier: FortuneDossier;
  pulse: DailyPulse;
  isThinking: boolean;
  onEnneagramUpdated: () => void;
  onEditBirth: () => void;
  /** `facts` go to the AI only; the chat shows the question alone. */
  onAskOracle: (prompt: string, facts?: string) => void;
}

/** Fades into the page, so any picture sits on the dark ground without a frame. */
const Picture: React.FC<{ id: SubTab }> = ({ id }) => {
  const src = pictureOf(id);
  if (!src) return null;
  return (
    <img
      src={src}
      alt=""
      width={1200}
      height={800}
      className="block w-full aspect-[3/2] lg:rounded-2xl object-cover [mask-image:linear-gradient(to_bottom,black_62%,transparent)]"
    />
  );
};

export const SystemsHubView: React.FC<SystemsHubViewProps> = ({
  view: subTab,
  onView,
  birthInput,
  dossier,
  pulse,
  isThinking,
  onEnneagramUpdated,
  onEditBirth,
  onAskOracle,
}) => {
  const [word, setWord] = useState('');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizSaved, setQuizSaved] = useState(false);
  const [question, setQuestion] = useState('');
  const [redirect, setRedirect] = useState<string | null>(null);
  const [cast, setCast] = useState<IChingReading | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  const { humanDesign: hd, enneagram: en, numerology: num, isTimeApproximate } = dossier;
  const cross = useMemo(() => readCross(dossier), [dossier]);
  const wordResult = useMemo(() => (word.trim() ? calculateEbced(word) : null), [word]);
  const eb = wordResult ?? dossier.ebced;
  const hasNoLetters = dossier.ebced.letters.length === 0;
  const [now, setNow] = useState(() => new Date());
  const { reports, schools, rulers } = useMemo(() => {
    const built = buildSchoolReports(birthInput, dossier, now);
    return { reports: built, schools: readSchools(birthInput, dossier, now, built), rulers: readRulersNow(built, dossier, birthInput, now) };
  }, [birthInput, dossier, now]);
  const today = subTab === 'overview' || (subTab === 'ebced' && hasNoLetters) ? null : isSchool(subTab) ? schools[subTab].today : readSystemToday(subTab, dossier, pulse);

  // A page left open must not keep naming an hour or a station of the Moon that has passed.
  useEffect(() => {
    const { hourNow, todayMansion } = reports.nucum;
    const ends = [hourNow?.end, todayMansion.end, reports.jyotish.tara?.end, nextLocalMidnight(now, birthInput.location)];
    const until = Math.min(...ends.filter((d) => d !== undefined).map(Number));
    const refresh = () => {
      const current = new Date();
      if (!document.hidden && current.getTime() >= until) setNow(current);
    };
    const timer = setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [now, reports, birthInput.location]);

  useEffect(() => {
    const tabs = tabsRef.current;
    const active = tabs?.querySelector<HTMLElement>('[aria-current="page"]');
    if (tabs && active) tabs.scrollLeft = active.offsetLeft - (tabs.clientWidth - active.clientWidth) / 2;
  }, [subTab]);

  const open = (id: SubTab) => {
    hapticTick();
    playAstrolabeTick('house');
    onView(id);
    const top = topRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollBy({ top: top - 72, behavior: 'instant' });
  };

  const finishQuiz = () => {
    const result = scoreEnneagramQuiz(quizAnswers);
    saveEnneagram(birthInput, result.type, result.wing);
    setQuizSaved(true);
    setQuizOpen(false);
    hapticSelect();
    playOrbChime();
    onEnneagramUpdated();
  };

  const throwCoins = (e: React.FormEvent) => {
    e.preventDefault();
    const text = question.trim();
    if (!text) return;
    hapticSelect();
    // Health, danger, law and bets are not for a coin toss.
    const answer = redirectFor(text);
    setRedirect(answer);
    setCast(answer ? null : castIChingReading(text));
    if (!answer) playOrbChime();
  };

  const planet = (id: 'sun' | 'moon') => dossier.westernChart.planets.find((p) => p.id === id)!;
  const typeName = `Tip ${en.type}, ${en.info.titleTr}`;

  /** The result in a few words, and the one sentence worth knowing. */
  const summary: Record<SystemId, { result: string; line: string }> = {
    ...schools,
    western: {
      result: isTimeApproximate
        ? `Güneş ${dossier.sunSignTr}`
        : `Güneş ${dossier.sunSignTr}, Ay ${dossier.moonSignTr}, Yükselen ${dossier.ascendantSignTr}`,
      line: SIGN_ROLES[planet('sun').tropicalSign.id].sun,
    },
    numerology: { result: `Yaşam yolu ${num.numbers.lifePath}`, line: num.lifePathStory },
    hd: { result: `${hd.energyType}, ${hd.profile}`, line: hd.bluntRule },
    enneagram: { result: en.source === 'test' ? typeName : `${typeName} (tahmin)`, line: en.info.blindSpot },
    ebced: hasNoLetters
      ? { result: 'Adını bekliyor', line: 'Bilgilerine adını yazdığında burada hesaplanır.' }
      : { result: `${dossier.ebced.kebirTotal}, ${dossier.ebced.dominantElement}`, line: dossier.ebced.elementVerdict },
    iching: cast
      ? { result: `${cast.primary.number}. ${cast.primary.nameTr}`, line: cast.primary.bluntVerdict }
      : { result: 'Sorunu bekliyor', line: 'Aklındaki tek soruyu yaz, üç parayı at, cevabı gör.' },
  };

  const askFor: Record<Exclude<SystemId, 'iching'>, string> = {
    vedic: 'Hint astrolojisine göre hangi dönemdeyim, bu dönemde neye ağırlık vermeliyim?',
    chinese: 'Çin astrolojisine göre öz unsurum ne, bu yıl ve gelecek yıl neye dikkat etmeliyim?',
    maya: 'Maya takvimine göre günümün anlamı ne, bugünü nasıl kullanmalıyım?',
    nucum: 'Müneccim geleneğine göre ömrümün hangi dönemindeyim, bugün neye uygun?',
    western: 'Haritamdaki en güçlü yanım ve en zayıf yanım ne? Bugün buna göre ne yapmalıyım?',
    numerology: 'Sayılarıma göre bu yıl neye başlamalı, neyi bitirmeliyim?',
    hd: 'Human Design profilime göre işte ve ilişkide hangi kararı yanlış veriyorum?',
    enneagram: 'Enneagram tipime göre sıkıştığımda kendime nasıl zarar veriyorum, nasıl çıkarım?',
    ebced: 'İsmimin ebced sayısı ve unsuru haritamla uyuşuyor mu, nerede çelişiyor?',
  };

  const born = new Date(birthMs(birthInput));
  const { jyotish, nucum } = reports;
  const schoolFigure: Record<SchoolId, () => React.ReactNode> = {
    vedic: () => (
      <>
        {jyotish.tara && (
          <MoonRing count={27} birth={jyotish.stars} now={jyotish.tara.star} names={NAKSHATRA_NAMES} label="Hint geleneğinde Ay’ın 27 yıldızı" className="w-[min(80vw,320px)] mx-auto" />
        )}
        {jyotish.dasha && <LifeBands rows={[{ name: 'Dönemlerin, yaşına göre', periods: jyotish.dasha.periods }]} born={born} now={now} />}
      </>
    ),
    chinese: () => <PillarsFigure bazi={reports.bazi} />,
    maya: () => <MayaWheel maya={reports.maya} className="w-[min(86vw,340px)] mx-auto" />,
    nucum: () => (
      <>
        <MoonRing count={28} birth={nucum.birthMansions} now={nucum.todayMansion.index} names={MANSION_NAMES} label="Ay’ın 28 menzili" className="w-[min(80vw,320px)] mx-auto" />
        {nucum.firdaria && <LifeBands rows={[{ name: 'Dönemlerin, yaşına göre', periods: nucum.firdaria.periods }]} born={born} now={now} />}
      </>
    ),
  };
  const schoolBody = (id: SchoolId) => (
    <>
      {schoolFigure[id]()}
      {schools[id].sections.map((s) => (
        <Section key={s.title} title={s.title}><Facts items={s.facts} /></Section>
      ))}
      {schools[id].notes.map((n) => (
        <p key={n} className="text-[15px] leading-relaxed text-[#B9B2A0] max-w-prose">{n}</p>
      ))}
    </>
  );

  const body: Record<SystemId, () => React.ReactNode> = {
    vedic: () => schoolBody('vedic'),
    chinese: () => schoolBody('chinese'),
    maya: () => schoolBody('maya'),
    nucum: () => schoolBody('nucum'),
    western: () => (
      <>
        <ChartSigil dossier={dossier} highlight={isTimeApproximate ? ['sun'] : ['sun', 'moon']} className="w-[min(78vw,320px)] mx-auto" />
        <Section title={isTimeApproximate ? 'Güneş burcun' : 'Üç ana parçan'}>
          <Facts
            items={[
              { term: 'Güneş, ne istediğin', value: dossier.sunSignTr, text: SIGN_ROLES[planet('sun').tropicalSign.id].sun },
              ...(isTimeApproximate
                ? []
                : [
                    { term: 'Ay, ne hissettiğin', value: dossier.moonSignTr, text: SIGN_ROLES[planet('moon').tropicalSign.id].moon },
                    { term: 'Yükselen, nasıl göründüğün', value: dossier.ascendantSignTr, text: SIGN_ROLES[dossier.westernChart.ascendant.sign.id].asc },
                  ]),
            ]}
          />
          {isTimeApproximate && (
            <p className="text-sm leading-relaxed text-[#B9B2A0]">Doğum saatini eklersen Ay ve Yükselen burcun da burada çıkar.</p>
          )}
        </Section>
        {dossier.signals.natal.length > 0 && (
          <Section title="İçindeki en güçlü bağlar">
            <Facts
              items={dossier.signals.natal.slice(0, 3).map((s) => ({ term: s.title, text: `${s.story} ${s.advice}` }))}
            />
          </Section>
        )}
      </>
    ),
    numerology: () => (
      <>
        <Section title="Sayıların">
          <Facts
            items={[
              { term: 'Yaşam yolu, izlediğin yön', value: num.numbers.lifePath, text: num.lifePathStory },
              { term: 'İsim, dışarıya verdiğin güç', value: num.numbers.expression, text: num.nameExpressionStory },
              { term: 'İç istek, kimseye söylemediğin', value: num.numbers.soulUrge, text: num.soulUrgeStory },
              { term: 'Görünüş, ilk izlenimin', value: num.numbers.personality, text: num.personalityStory },
            ].flatMap(({ value, ...f }) => (value === null ? [] : [{ ...f, value }]))}
          />
        </Section>
        <Section title="Şu an hangi dönemdesin?">
          <Facts
            items={[
              { term: 'Bu yıl', value: num.numbers.personalYear, text: `${num.currentPersonalYearStory} ${num.numerologyShadowWarning}` },
              { term: 'Bu ay', value: num.numbers.personalMonth, text: num.personalMonthStory },
              { term: 'Yaş dönemin', text: `${num.activePinnacleStory} ${num.activeChallengeStory}` },
            ]}
          />
        </Section>
        {num.name && num.numbers.expression !== null && (
          <Section title={num.name.surname ? 'Adın ve soyadın' : 'Adın'}>
            <NameFigure name={num.name} result={num.numbers.expression} />
            {num.name.isSplitKnown && (
              <Facts
                items={[
                  { term: `${num.name.given.text}, yakınlarının tanıdığı sen`, value: num.name.given.number, text: num.name.given.story },
                  ...(num.name.surname
                    ? [{ term: `${num.name.surname.text}, ailenden gelen`, value: num.name.surname.number, text: num.name.surname.story }]
                    : []),
                  ...(num.name.current
                    ? [{
                        term: `${num.name.current.text}, bugünkü adın`,
                        value: num.name.current.number,
                        text: 'Ana sayıların doğumdaki adından gelir ve değişmez. Bu sayı bugünkü soyadının eklediği tondur.',
                      }]
                    : []),
                ]}
              />
            )}
          </Section>
        )}
        {(!num.name || !num.name.isSplitKnown) && (
          <div className="space-y-3 border-l-2 border-[var(--accent)] pl-5">
            <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">
              {!num.name
                ? 'Adını yazmadın, bu yüzden isim sayıların yok.'
                : num.name.surname
                  ? 'Hangi kelimenin soyadın olduğunu bilmiyorum. Seçersen ad ve soyad sayın ayrı çıkar.'
                  : 'Soyadın eksik. Yukarıdaki isim sayıları yalnız adından çıktı, soyadın eklenince değişir.'}
            </p>
            <button type="button" onClick={onEditBirth} className={PRIMARY}>Adımı ve soyadımı düzenle</button>
          </div>
        )}
        {num.name && <Section title="İsmindeki sayılar">
          <div className="grid grid-cols-3 gap-px max-w-xs mx-auto rounded-2xl overflow-hidden bg-[#D4AF37]/20" role="list">
            {Object.entries(num.matrixCounts).map(([n, count]) => (
              <div
                key={n}
                role="listitem"
                aria-label={`${n} sayısı ${count} kez`}
                className={`h-20 bg-[#081016] flex flex-col items-center justify-center gap-1 ${count ? '' : 'text-[#7F878B]'}`}
              >
                <span className={`font-retro text-[28px] leading-none font-semibold ${count ? 'text-[var(--accent)]' : ''}`}>{n}</span>
                <span className="text-[13px]">{count ? `${count} harf` : 'yok'}</span>
              </div>
            ))}
          </div>
          {num.missingTraits.length > 0 && (
            <div className="space-y-2 text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">
              <p className="font-semibold text-[#F2D680]">Eksik sayıların neyi zorlaştırır?</p>
              <ul className="space-y-2 list-disc pl-5 marker:text-[#D4AF37]">
                {num.missingTraits.map((t, i) => <li key={t}><strong>{num.missingNumbers[i]}:</strong> {t}</li>)}
              </ul>
            </div>
          )}
        </Section>}
        {num.karmicDebts.length > 0 && (
          <Section title="Tekrar eden sınavın">
            {num.karmicDebts.map((d) => (
              <p key={d} className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">{d}</p>
            ))}
          </Section>
        )}
      </>
    ),
    hd: () => (
      <>
        {isTimeApproximate && (
          <p className="text-[15px] leading-relaxed text-[#F0B088]">
            Doğum saatin bilinmiyor. Bu profil öğlen 12:00’ye göre tahmindir ve yorumlarda kullanılmaz.
          </p>
        )}
        <figure className="space-y-3">
          <BodyGraph hd={hd} className="w-[min(72vw,280px)] mx-auto" />
          <figcaption className="text-center text-sm text-[#B9B2A0]">Dolu şekiller sende sabit, boş olanlar dışarıdan etkilenir.</figcaption>
        </figure>
        <Section title="Nasıl karar vermelisin?">
          <Facts
            items={[
              { term: 'Karar yolun', value: hd.innerAuthorityTr, text: hd.authorityRuleTr },
              { term: 'Nasıl başlamalısın?', text: `${hd.strategyTr}. ${hd.futureAdvice}` },
              { term: 'Profilin', value: `${hd.profile} ${hd.profileTitle}`, text: hd.profileSummary },
              { term: 'Yanlış yolda olduğunun işareti', value: hd.notSelfThemeTr, text: hd.pastPattern, color: '#F0B088' },
              { term: 'Doğru yolda olduğunun işareti', value: hd.signatureTr, text: 'Bu duygu geldiğinde aynı yolda devam et.', color: '#7FD6CB' },
            ]}
          />
        </Section>
        {hd.definedCenters.length > 0 && (
          <Section title="Sende sabit olan güçler">
            <Facts items={hd.definedCenters.map((c) => ({ term: HD_CENTER_NAMES_TR[c], text: HD_CENTER_GUIDE[c].defined }))} />
          </Section>
        )}
        {hd.undefinedCenters.length > 0 && (
          <Section title="Başkalarından etkilendiğin yerler">
            <Facts items={hd.undefinedCenters.map((c) => ({ term: HD_CENTER_NAMES_TR[c], text: HD_CENTER_GUIDE[c].open }))} />
          </Section>
        )}
      </>
    ),
    enneagram: () => (
      <>
        {quizSaved && (
          <p role="status" className="flex items-center gap-2 text-[15px] font-semibold text-[#7FD6CB]">
            <Check className="w-5 h-5" /> Tipin kaydedildi. Yorumların artık buna göre.
          </p>
        )}
        {quizOpen ? (
          <div className="space-y-8">
            {ENNEAGRAM_QUIZ_STEPS.map((step, i) => (
              <fieldset key={step.id} className="space-y-3">
                <legend className="font-retro text-lg font-semibold text-[#F4EFE0]">{i + 1}. {step.question}</legend>
                <div className="grid sm:grid-cols-2 gap-2">
                  {step.options.map((opt, o) => {
                    const selected = quizAnswers[step.id] === o;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          hapticTick();
                          setQuizAnswers((prev) => ({ ...prev, [step.id]: o }));
                        }}
                        className={`min-h-12 px-4 py-3 rounded-xl border text-left text-[15px] leading-snug cursor-pointer ${
                          selected
                            ? 'bg-[#D4AF37] border-[#D4AF37] text-[#060A0E] font-semibold'
                            : 'border-[#D4AF37]/30 text-[#E5DFD0] hover:border-[#D4AF37]/60'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={!ENNEAGRAM_QUIZ_STEPS.every((s) => quizAnswers[s.id] !== undefined)}
                onClick={finishQuiz}
                className={PRIMARY}
              >
                Tipimi göster
              </button>
              <button type="button" onClick={() => setQuizOpen(false)} className="min-h-12 px-3 text-[15px] font-semibold text-[#F2D680] cursor-pointer">
                Vazgeç
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {en.source !== 'test' && (
                <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">
                  Bu tip burçlarından tahmin edildi. Altı soruyu cevaplarsan sonuç sana daha yakın olur.
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setQuizAnswers({});
                  setQuizSaved(false);
                  setQuizOpen(true);
                }}
                className={en.source === 'test' ? 'min-h-11 text-[15px] font-semibold text-[#F2D680] cursor-pointer' : PRIMARY}
              >
                {en.source === 'test' ? 'Testi yeniden çöz' : 'Altı soruyu cevapla'}
              </button>
            </div>
            <figure className="space-y-4">
              <EnneagramFigure enneagram={en} className="w-[min(80vw,310px)] mx-auto" />
              <figcaption className="flex justify-center"><Legend effort="sıkışınca" support="rahatlayınca" /></figcaption>
            </figure>
            <Section title="Seni ne yönetiyor?">
              <Facts
                items={[
                  { term: 'En derin korkun', text: `${en.info.coreFear}.` },
                  { term: 'Asıl istediğin', text: `${en.info.coreDesire}.` },
                  { term: `Kanadın, Tip ${en.wing}`, text: `Yan tipinden de pay alırsın. Onun istediği şey sende de var: ${ENNEAGRAM_TYPES[en.wing].coreDesire.toLocaleLowerCase('tr-TR')}.` },
                  { term: 'Geçmişte düştüğün tuzak', text: en.info.pastTrap },
                  { term: `Sıkışınca Tip ${en.info.stressArrow} gibi olursun`, text: en.info.stressBehavior, color: '#F0B088' },
                  { term: `Rahatlayınca Tip ${en.info.growthArrow} gibi olursun`, text: en.info.growthBehavior, color: '#7FD6CB' },
                ]}
              />
            </Section>
          </>
        )}
      </>
    ),
    ebced: () => (
      <>
        <input
          type="text"
          value={word}
          onChange={(e) => setWord(e.target.value)}
          maxLength={40}
          aria-label="Başka bir isim ya da kelime"
          placeholder="Başka bir isim ya da kelime dene"
          className={FIELD}
        />
        {eb.letters.length > 0 && (
        <>
        <Section title={wordResult ? `“${eb.text}” kelimesinin harfleri` : 'Adının harfleri'}>
          <ul className="flex flex-wrap gap-x-5 gap-y-4">
            {eb.letters.map((l, i) => (
              <li key={i} className="flex flex-col items-center min-w-9" aria-label={`${l.latin}, ${l.arabicName}, ${l.value}`}>
                <span className="text-[30px] leading-[1.5] text-[var(--accent)]" lang="ar">{l.arabic}</span>
                <span className="text-sm font-semibold text-[#F4EFE0]">{l.latin}</span>
                <span className="text-[13px] text-[#B9B2A0]">{l.value}</span>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Ne anlama geliyor?">
          <Facts
            items={[
              { term: 'Toplam', value: eb.kebirTotal, text: eb.elementVerdict },
              { term: 'Burcu ve gezegeni', value: `${eb.signTr}, ${eb.rulerTr}`, text: eb.signEnergy },
              { term: 'Kök sayı', value: eb.rootMod9, text: eb.rootMeaning },
            ]}
          />
        </Section>
        </>
        )}
      </>
    ),
    iching: () => {
      const halves = cast && readTrigrams(cast.tosses);
      return (
        <>
          <form onSubmit={throwCoins} className="space-y-3">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={200}
              aria-label="Aklındaki soru"
              placeholder="Bu teklifi kabul edeyim mi?"
              className={FIELD}
            />
            <button type="submit" disabled={!question.trim()} className={PRIMARY}>
              {cast ? 'Yeniden at' : 'Üç parayı at'}
            </button>
          </form>
          {redirect && <p aria-live="polite" className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{redirect}</p>}
          {cast && halves && (
            <div aria-live="polite" className="space-y-10">
              <div className="flex items-center gap-6">
                <HexagramFigure tosses={cast.tosses} className="w-28 shrink-0" />
                <div className="space-y-1.5 min-w-0">
                  <p className="text-sm text-[#B9B2A0]">{cast.question}</p>
                  <p className="font-retro text-[26px] leading-tight font-semibold text-[#FFF8E3]">
                    {cast.primary.number}. {cast.primary.nameTr}
                  </p>
                </div>
              </div>
              <Section title="Cevabın">
                <Facts
                  items={[
                    { term: 'Durum', text: cast.primary.bluntVerdict },
                    { term: 'Yap', text: cast.primary.actionRule, color: '#7FD6CB' },
                    { term: 'Dikkat et', text: cast.primary.watchOut, color: '#F0B088' },
                    {
                      term: 'Neden bu heksagram?',
                      text: `Altta ${halves.lower.name} var: ${halves.lower.meaning}. Bu senin içinde olan. Üstte ${halves.upper.name} var: ${halves.upper.meaning}. Bu da dışarıda karşılaştığın.`,
                    },
                    cast.future
                      ? {
                          term: 'Neye dönüşüyor?',
                          value: `${cast.future.number}. ${cast.future.nameTr}`,
                          text: `Değişen çizgi: ${cast.changingLineNumbers.join(', ')}. ${cast.future.bluntVerdict} ${cast.future.actionRule}`,
                        }
                      : { term: 'Neye dönüşüyor?', text: 'Değişen çizgi yok. Durum şimdilik böyle kalıyor.' },
                  ]}
                />
              </Section>
              <button
                type="button"
                disabled={isThinking}
                onClick={() => onAskOracle(
                    `I Ching’e “${cast.question}” diye sordum, ${cast.primary.number}. ${cast.primary.nameTr} çıktı. Haritamla birlikte ne diyor?`,
                    describeCastForAi(cast.promptSummary)
                  )}
                className={PRIMARY}
              >
                Haritamla birlikte yorumla
              </button>
            </div>
          )}
        </>
      );
    },
  };

  const steps: Record<SystemId, () => string[]> = {
    vedic: () => schools.vedic.steps,
    chinese: () => schools.chinese.steps,
    maya: () => schools.maya.steps,
    nucum: () => schools.nucum.steps,
    western: () => [
      ...dossier.westernChart.planets
        .filter((p) => ['sun', 'moon', 'mercury', 'venus', 'mars'].includes(p.id) && !(isTimeApproximate && p.id === 'moon'))
        .map((p) => `${p.nameTr}: ${p.tropicalSign.nameTr} ${p.tropicalDegreeInSign}°${isTimeApproximate ? '' : `, ${p.house}. ev`}${p.isRetrograde ? ', geri harekette' : ''}`),
      ...dossier.signals.natal.slice(0, 3).map((s) => s.basis),
    ],
    numerology: () => explainNumerology(birthInput, birthInput.birthDate),
    hd: () => explainHumanDesign(dossier),
    enneagram: () => explainEnneagram(dossier),
    ebced: () => (eb.letters.length > 0 ? explainEbced(eb) : ['Hesap için en az bir harf gerekir.']),
    iching: () =>
      cast
        ? [
            `Alttan yukarı atışların: ${cast.tosses.join(', ')}.`,
            'Tek sayılar düz, çift sayılar kesik çizgi olur. 6 ve 9 değişen çizgidir.',
          ]
        : ['Her parada yazı 2, tura 3 sayılır. Üç paranın toplamı 6, 7, 8 ya da 9 olur ve bir çizgi verir.'],
  };

  const renderSystem = (id: SystemId) => {
    const guide = guideOf(id);
    const next = SYSTEM_GUIDES[(SYSTEM_GUIDES.indexOf(guide) + 1) % SYSTEM_GUIDES.length];
    return (
      <article key={id} className="space-y-11">
        <header className="space-y-3">
          <p className="text-[15px] text-[#B9B2A0]">{guide.answers}</p>
          <h2 className="font-retro text-[32px] leading-[1.14] font-semibold text-[#FFF8E3]">
            {id === 'iching' ? 'Üç para, tek soru' : summary[id].result}
          </h2>
          {/* On the other pages the same sentence opens the list below. */}
          {(id === 'hd' || id === 'enneagram') && (
            <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{summary[id].line}</p>
          )}
        </header>
        {today && (
          <section className="border-l-2 border-[var(--accent)] pl-5 space-y-2">
            <h3 className="text-sm font-semibold text-[var(--accent)]">Bugün sana ne diyor?</h3>
            <p className="font-retro text-[19px] leading-snug text-[#F4EFE0] max-w-prose">{today.text}</p>
            <p className="text-[13px] leading-relaxed text-[#9AA2A5] max-w-prose">{today.basis}</p>
          </section>
        )}
        {body[id]()}
        {id !== 'iching' && !(id === 'enneagram' && quizOpen) && !(id === 'hd' && isTimeApproximate) && (
          <button
            type="button"
            disabled={isThinking}
            onClick={() => onAskOracle(askFor[id])}
            className="group w-full min-h-12 py-3 flex items-center justify-between gap-3 text-left border-y border-[#D4AF37]/25 cursor-pointer disabled:opacity-45"
          >
            <span className="font-retro text-lg leading-snug text-[#F2D680]">{askFor[id]}</span>
            <ArrowRight className="w-5 h-5 shrink-0 text-[#F2D680] transition-transform group-hover:translate-x-1" />
          </button>
        )}
        <div>
          <More label="Nasıl hesaplandı?">
            <ul className="space-y-2 break-words">
              {steps[id]().map((line) => <li key={line}>{line}</li>)}
            </ul>
          </More>
          <More label={`${guide.name} nedir?`}>
            <p>{guide.origin}</p>
            <p>{guide.method}</p>
            <p>{guide.limit}</p>
          </More>
          <More label="Kaynaklar">
            <SourceList sources={SYSTEM_SOURCES[id]} />
          </More>
        </div>
        <button type="button" onClick={() => open(next.id)} className="min-h-12 flex items-center gap-2 text-[15px] font-semibold text-[#F2D680] cursor-pointer">
          Sıradaki: {next.name} <ArrowRight className="w-4 h-4" />
        </button>
      </article>
    );
  };

  const overview = (
    <div className="space-y-11">
      <header className="space-y-3">
        <p className="text-[15px] text-[#B9B2A0]">
          {cross.shared
            ? `Sayılan ${cross.votes.length} sistemden ${cross.agreeing} tanesi aynı şeyi söylüyor`
            : `Sayılan ${cross.votes.length} sistem tek bir cevapta birleşmiyor`}
        </p>
        <h2 className="font-retro text-[32px] leading-[1.14] font-semibold text-[#FFF8E3]">{cross.headline}</h2>
        <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{cross.text}</p>
      </header>

      <Section title="Hangi sistem ne diyor?">
        <AgreementFigure cross={cross} answer={cross.shared ? PACE_LABEL[cross.shared] : 'Ortak cevap yok'} nameOf={(id) => guideOf(id as SystemId).name} className="w-full max-w-md mx-auto" />
        <ul className="divide-y divide-[#D4AF37]/16">
          {cross.votes.map((v) => (
            <li key={v.id} className="py-3 flex items-baseline justify-between gap-4 text-[15px]">
              <span className="text-[#E5DFD0]">
                <span className="font-semibold text-[#FFF8E3]">{guideOf(v.id).name}</span>
                <span className="block text-[13px] text-[#9AA2A5]">{v.reason}</span>
              </span>
              <span className={`shrink-0 font-semibold ${v.pace === cross.shared ? 'text-[var(--accent)]' : 'text-[#B9B2A0]'}`}>
                {PACE_LABEL[v.pace]}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-[13px] leading-relaxed text-[#9AA2A5] max-w-prose">{cross.left.join(' ')}</p>
      </Section>

      {rulers && (
        <Section title="Şu an hangi gezegenin dönemindesin?">
          <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{rulers.text}</p>
          <LifeBands
            rows={[
              { name: 'Hint geleneği', periods: jyotish.dasha!.periods },
              { name: 'Müneccim geleneği', periods: nucum.firdaria!.periods },
            ]}
            born={born}
            now={now}
          />
          <ul className="divide-y divide-[#D4AF37]/16">
            {rulers.rows.map((r) => (
              <li key={r.tradition} className="py-3 flex items-baseline justify-between gap-4 text-[15px]">
                <span className="text-[#E5DFD0]">
                  <span className="font-semibold text-[#FFF8E3]">{r.tradition}</span>
                  <span className="block text-[13px] text-[#9AA2A5]">{formatDayTr(r.until, true)} gününe kadar</span>
                </span>
                <span className={`shrink-0 font-semibold ${r.lord === rulers.shared ? 'text-[var(--accent)]' : 'text-[#B9B2A0]'}`}>{r.lord}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="On sistemde sen">
        <ul className="divide-y divide-[#D4AF37]/16 border-y border-[#D4AF37]/16">
          {SYSTEM_GUIDES.map((g) => (
            <li key={g.id}>
              <button type="button" onClick={() => open(g.id)} className="group w-full py-4 flex items-center gap-4 text-left cursor-pointer">
                {pictureOf(g.id) && (
                  <img src={pictureOf(g.id)} alt="" loading="lazy" className="w-18 h-18 rounded-xl object-cover shrink-0" />
                )}
                <span className="flex-1 min-w-0 space-y-1">
                  <span className="block text-sm font-semibold text-[var(--accent)]">{g.name}</span>
                  <span className="block font-retro text-[19px] leading-snug font-semibold text-[#FFF8E3]">{summary[g.id].result}</span>
                  <span className="block text-[15px] leading-relaxed text-[#D8D2C2]">{summary[g.id].line}</span>
                </span>
                <ArrowRight className="w-5 h-5 shrink-0 text-[#F2D680] transition-transform group-hover:translate-x-1" />
              </button>
            </li>
          ))}
        </ul>
      </Section>

      <button
        type="button"
        disabled={isThinking}
        onClick={() => {
          playOrbChime();
          onAskOracle('On sistemin sonuçlarımı birlikte yorumla: en çok nerede birleşiyorlar, nerede çelişiyorlar ve bu ay neyi değiştirmeliyim? 3 kısa cümlede söyle.');
        }}
        className={PRIMARY}
      >
        Hepsini birlikte yorumla
      </button>

      <More label="Ne kadar güvenebilirsin?">
        <p>Gökyüzü konumları ve takvim hesapları kesindir, astronomi formülleriyle yapılır.</p>
        <p>Yorumlar ise gelenektir. Bilimsel testler astrolojinin kişiliği ya da geleceği ölçtüğünü doğrulamadı. Buradakileri bir karar değil, bir bakış açısı olarak al.</p>
        <SourceList sources={[SCIENCE_SOURCE]} />
      </More>
    </div>
  );

  return (
    <div ref={topRef} className="max-w-3xl mx-auto pb-12">
      <div className="px-5 sm:px-2 pt-5 pb-3">
        <h1 className="text-sm font-semibold text-[#B9B2A0]">10 Sistem</h1>
      </div>
      <div ref={tabsRef} className="relative flex overflow-x-auto no-scrollbar gap-2 px-5 sm:px-2 pb-5" role="navigation" aria-label="Sistemler">
        {[{ id: 'overview' as const, name: 'Özet' }, ...SYSTEM_GUIDES].map((t) => (
          <button
            key={t.id}
            type="button"
            aria-current={subTab === t.id ? 'page' : undefined}
            onClick={() => open(t.id)}
            className={`h-11 px-4 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              subTab === t.id ? 'bg-[#D4AF37] text-[#060A0E]' : 'border border-[#D4AF37]/30 text-[#D8D2C2] hover:border-[#D4AF37]/60'
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>
      <Picture id={subTab} />
      <div className="px-5 sm:px-2 pt-3">{subTab === 'overview' ? overview : renderSystem(subTab)}</div>
    </div>
  );
};
