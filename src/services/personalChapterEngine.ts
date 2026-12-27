import type {
  AstrologicalChapterFact,
  PlanetPosition,
  WesternChartResult,
  ZodiacSignId,
  ZodiacSignInfo,
} from '../types';
import type { NumerologyDossier } from './numerologyEngine';
import {
  HOUSE_AREA,
  describeWindowAdvice,
  describeWindowArea,
  describeWindowBasis,
  describeWindowClause,
  findTransitWindows,
  formatDayTr,
  getNatalPoints,
  type PersonalSignal,
  type PersonalSignalReport,
  type TransitWindow,
} from './personalSignalEngine';

const VENUS_SIGN_NEED: Record<ZodiacSignId, string> = {
  aries: 'heyecan, hız ve açık ilgi arıyorsun; belirsizlik seni çabuk soğutur',
  taurus: 'dokunma, sadakat ve düzen arıyorsun; ani değişiklikler güvenini sarsar',
  gemini: 'sohbet ve merak arıyorsun; susan biriyle uzun kalamazsın',
  cancer: 'şefkat ve ait olma arıyorsun; kırıldığında söylemek yerine içine çekilirsin',
  leo: 'takdir ve cömertlik arıyorsun; sıradan hissetmek seni uzaklaştırır',
  virgo: 'ilgiyi küçük ama düzenli emekle ölçüyorsun; eleştirin bazen sevginin önüne geçer',
  libra: 'incelik ve eşitlik arıyorsun; tartışmamak için isteğini saklayabilirsin',
  scorpio: 'derinlik ve tam güven arıyorsun; şüphe girince kontrol etmeye başlarsın',
  sagittarius: 'özgürlük ve ortak ufuk arıyorsun; sıkıştırıldığında uzaklaşırsın',
  capricorn: 'ciddiyet ve güvenilirlik arıyorsun; duygunu geç gösterirsin',
  aquarius: 'arkadaşlık ve alan arıyorsun; aşırı yakınlık talebi seni geri çeker',
  pisces: 'anlayış ve romantizm arıyorsun; karşındakini olduğundan iyi görebilirsin',
};

const WORK_SIGN_STYLE: Record<ZodiacSignId, string> = {
  aries: 'başlatan ve hızlı karar veren tarafınla',
  taurus: 'sabırlı ve somut sonuç üreten tarafınla',
  gemini: 'anlatma, yazma ve bağlantı kurma becerinle',
  cancer: 'insanı kollayan ve ihtiyacı sezen tarafınla',
  leo: 'sahne alan ve yön gösteren tarafınla',
  virgo: 'ayrıntıyı düzelten ve işi düzene sokan tarafınla',
  libra: 'uzlaştıran ve estetik gözü olan tarafınla',
  scorpio: 'krizi yöneten ve işin aslını araştıran tarafınla',
  sagittarius: 'öğreten ve büyük resmi kuran tarafınla',
  capricorn: 'planlayan ve sorumluluk taşıyan tarafınla',
  aquarius: 'yenilik getiren ve sistemi sorgulayan tarafınla',
  pisces: 'hayal eden ve başkasının duygusunu anlayan tarafınla',
};

const SIGN_RULER: Record<ZodiacSignId, PlanetPosition['id']> = {
  aries: 'mars',
  taurus: 'venus',
  gemini: 'mercury',
  cancer: 'moon',
  leo: 'sun',
  virgo: 'mercury',
  libra: 'venus',
  scorpio: 'mars',
  sagittarius: 'jupiter',
  capricorn: 'saturn',
  aquarius: 'saturn',
  pisces: 'jupiter',
};

const HORIZON_KICKER: Record<PersonalSignal['horizon'], string> = {
  past: 'Son 12 ayda',
  today: 'Şu an etkin',
  future: 'Önündeki 12 ay',
  natal: 'Doğuştan gelen',
  numerology: 'Sayıların',
};

function vibeOf(signal: PersonalSignal): AstrologicalChapterFact['vibe'] {
  const w = signal.window;
  if (!w) return 'akışkan';
  if (w.kind === 'conj') return 'dönüştürücü';
  return w.kind === 'hard' ? 'dikkat' : 'fırsat';
}

function toChapter(
  signal: PersonalSignal,
  horizon: AstrologicalChapterFact['horizon']
): AstrologicalChapterFact {
  return {
    id: signal.id,
    horizon,
    kicker: HORIZON_KICKER[signal.horizon],
    title: signal.title,
    story: signal.story,
    astrologicalBasis: signal.basis,
    advice: signal.advice,
    vibe: vibeOf(signal),
  };
}

function nextWindowSentence(w: TransitWindow | undefined, now: Date): string {
  if (!w) return '';
  if (w.start <= now && w.end >= now) {
    return `${formatDayTr(w.end, true)} tarihine kadar ${describeWindowArea(w)}${describeWindowClause(w, 'now')}.`;
  }
  return `${formatDayTr(w.peak, true)} civarında ${describeWindowArea(w)}${describeWindowClause(w, 'future')}.`;
}

/** The strongest slow transit to the given natal points that is running now or still ahead. */
function pickWindow(report: PersonalSignalReport, natalIds: string[]): TransitWindow | undefined {
  return [...report.current, ...report.upcoming]
    .filter((s) => s.window && natalIds.includes(s.window.natalId))
    .sort((a, b) => b.weight - a.weight)[0]?.window;
}

export function buildPersonalChapters(params: {
  western: WesternChartResult;
  numerology: NumerologyDossier;
  report: PersonalSignalReport;
  timeUnknown: boolean;
  now?: Date;
}): Record<'past' | 'today' | 'future' | 'love' | 'career', AstrologicalChapterFact[]> {
  const { western, numerology, report, timeUnknown, now = new Date() } = params;
  const planet = (id: string) => western.planets.find((p) => p.id === id)!;
  const natalAbout = (id: string) => report.natal.find((s) => s.planetIds.includes(id));
  const [yearNumber, monthNumber] = report.numerology;
  const num = numerology.numbers;

  // Quick transits of the coming days, for a "today" that changes from one day to the next.
  const quick = findTransitWindows(
    getNatalPoints(western, timeUnknown),
    ['sun', 'mercury', 'venus', 'mars'],
    new Date(now.getTime() - 5 * 86400000),
    new Date(now.getTime() + 5 * 86400000),
    0.5,
    1.5
  )
    .filter((w) => w.start <= now && w.end >= now)
    .sort((a, b) => a.orb - b.orb)
    .slice(0, 2)
    .map<AstrologicalChapterFact>((w) => ({
      id: `today_${w.transitId}_${w.natalId}`,
      horizon: 'today',
      kicker: 'Bu günlerde',
      title: `${w.transitTr} bugünlerde ${w.natalTr} noktana dokunuyor`,
      story: `${formatDayTr(w.start)} – ${formatDayTr(w.end)} arasında ${describeWindowArea(w)}${describeWindowClause(w, 'now')}.`,
      astrologicalBasis: describeWindowBasis(w),
      advice: describeWindowAdvice(w),
      vibe: w.kind === 'hard' ? 'dikkat' : 'fırsat',
    }));

  const venus = planet('venus');
  const loveWindow = pickWindow(report, timeUnknown ? ['venus'] : ['venus', 'moon']);
  const venusBond = natalAbout('venus');
  const seventhSign: ZodiacSignInfo | undefined = timeUnknown ? undefined : western.houses[6]?.sign;
  const seventhRuler = seventhSign && planet(SIGN_RULER[seventhSign.id]);
  const love: AstrologicalChapterFact[] = [
    {
      id: 'love_core',
      horizon: 'love',
      kicker: 'Sevme biçimin',
      title: `${venus.tropicalSign.nameTr} Venüs${timeUnknown ? '' : ` · ${HOUSE_AREA[venus.house]}`}`,
      story: [
        nextWindowSentence(loveWindow, now),
        `Aşkta ${VENUS_SIGN_NEED[venus.tropicalSign.id]}.`,
        venusBond?.story,
        seventhSign && seventhRuler
          ? `Kalıcı bağ alanın ${seventhSign.nameTr} burcunda ve yöneticisi ${HOUSE_AREA[seventhRuler.house]} alanında; ciddi ilişkilerin yolu oradan geçiyor.`
          : '',
      ]
        .filter(Boolean)
        .join(' '),
      astrologicalBasis: [
        `Doğum Venüs’ün ${venus.tropicalSign.nameTr}`,
        venusBond?.basis,
        loveWindow && describeWindowBasis(loveWindow),
      ]
        .filter(Boolean)
        .join(' | '),
      advice: loveWindow ? describeWindowAdvice(loveWindow) : venusBond?.advice || '',
      vibe: loveWindow?.kind === 'hard' ? 'dikkat' : 'akışkan',
    },
    ...(num.soulUrge === null ? [] : [{
      id: 'love_number',
      horizon: 'love',
      kicker: 'İsminden okunan',
      title: `Ruh arzusu sayın ${num.soulUrge}`,
      story: numerology.soulUrgeStory,
      astrologicalBasis: `İsmindeki sesli harflerin toplamı · ruh arzusu ${num.soulUrge}`,
      advice: numerology.missingTraits[0] || '',
      vibe: 'akışkan',
    } satisfies AstrologicalChapterFact]),
  ];

  const sun = planet('sun');
  const workSign = timeUnknown ? sun.tropicalSign : western.midheaven.sign;
  const workRuler = planet(SIGN_RULER[workSign.id]);
  const careerWindow = pickWindow(report, ['mc', 'saturn', 'jupiter', 'sun']);
  const career: AstrologicalChapterFact[] = [
    {
      id: 'career_core',
      horizon: 'career',
      kicker: 'Çalışma biçimin',
      title: timeUnknown
        ? `${workSign.nameTr} Güneş’in iş hayatında`
        : `Tepe noktan ${workSign.nameTr}, yöneticisi ${workRuler.nameTr}`,
      story: [
        nextWindowSentence(careerWindow, now),
        `İşte en çok ${WORK_SIGN_STYLE[workSign.id]} öne çıkıyorsun.`,
        timeUnknown
          ? ''
          : `Mesleğini yöneten ${workRuler.nameTr} doğum haritanda ${HOUSE_AREA[workRuler.house]} alanında; iş kapıların en çok oradan açılıyor.`,
      ]
        .filter(Boolean)
        .join(' '),
      astrologicalBasis: [
        timeUnknown
          ? `Doğum Güneş’in ${workSign.nameTr}`
          : `Tepe Noktası ${workSign.nameTr} · yönetici ${workRuler.nameTr} ${workRuler.house}. evde`,
        careerWindow && describeWindowBasis(careerWindow),
      ]
        .filter(Boolean)
        .join(' | '),
      advice: careerWindow ? describeWindowAdvice(careerWindow) : natalAbout(workRuler.id)?.advice || '',
      vibe: careerWindow?.kind === 'hard' ? 'dikkat' : 'fırsat',
    },
    ...(num.expression === null ? [] : [{
      id: 'career_number',
      horizon: 'career',
      kicker: 'İsminden okunan',
      title: `İsim sayın ${num.expression}`,
      story: numerology.nameExpressionStory,
      astrologicalBasis: `İsmindeki harflerin toplamı · ifade sayısı ${num.expression} · kişisel yıl ${num.personalYear}`,
      advice: numerology.numerologyShadowWarning,
      vibe: 'akışkan',
    } satisfies AstrologicalChapterFact]),
  ];

  return {
    past: report.past.map((s) => ({
      ...toChapter(s, 'past'),
      advice: `O dönemden kapanmamış bir konu kaldıysa: ${s.advice.charAt(0).toLocaleLowerCase('tr-TR')}${s.advice.slice(1)}`,
    })),
    today: [
      ...report.current.map((s) => toChapter(s, 'today')),
      ...quick,
      toChapter(monthNumber, 'today'),
      ...report.natal.map((s) => toChapter(s, 'today')),
    ],
    future: [...report.upcoming.map((s) => toChapter(s, 'future')), toChapter(yearNumber, 'future')],
    love,
    career,
  };
}
