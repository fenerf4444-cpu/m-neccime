import { NOTABLE_FIELDS, NOTABLE_PROFILES, NotableField, NotableProfileEntry } from '../data/notables';
import { NOTABLE_STORIES } from '../data/notableStories';
import { BirthInput, FortuneDossier, PlanetId, PlanetPosition, WesternChartResult, ZodiacSignInfo } from '../types';
import {
  ZODIAC_SIGNS,
  calculateAscendantAndMC,
  calculateJulianDay,
  getLST,
  getObliquity,
  getPlanetLongitude,
} from './astronomyEngine';
import { buildNumerologyDossier } from './numerologyEngine';
import { getBirthUtcOffset } from './timezoneService';

export type ComparedBody = 'moon' | 'sun' | 'venus' | 'mars' | 'saturn' | 'mercury';
export type TwinBodyId = ComparedBody | 'ascendant' | 'lifePath';

export interface TwinComparison {
  id: TwinBodyId;
  label: string;
  mine: string;
  theirs: string;
  match: 'same' | 'element' | 'none';
}

export interface CelebrityTwinMatch {
  notable: NotableProfileEntry;
  similarityScore: number; // 0..100 weighted share of matching placements
  /** Every placement that can be compared for certain, the heaviest first. */
  comparisons: TwinComparison[];
  sharedTraits: string[];
  /** The strongest thing in common, said in two short sentences. */
  magazineVerdict: string;
  /** What this person is remembered for, and the same side of the user when the sky shares it. */
  story: TwinStory;
}

export interface TwinStory {
  text: string;
  common?: {
    /** The placement behind it, such as "Mars ikinizde de Koç". */
    basis: string;
    /** Said to the user about both of them. */
    line: string;
    /** The same, said by the user on a shared card. */
    ours: string;
  };
}

export interface MagazineFeatureCard {
  id: string;
  kicker: string;
  title: string;
  body: string;
  bluntTip: string;
  askPrompt: string;
}

export interface MagazineTwinReport {
  overallTwin: CelebrityTwinMatch;
  loveTwin: CelebrityTwinMatch;
  ambitionTwin: CelebrityTwinMatch;
  allMatches: CelebrityTwinMatch[];
  /** The closest three of every field. */
  byField: Record<NotableField, CelebrityTwinMatch[]>;
  magazineCards: MagazineFeatureCard[];
}

function findSign(chart: WesternChartResult, id: PlanetId) {
  return chart.planets.find((p) => p.id === id)!;
}

const WEIGHTS: [ComparedBody, number][] = [
  ['moon', 19], ['sun', 18], ['venus', 14], ['mars', 12], ['saturn', 10], ['mercury', 8],
];
const LIFE_PATH_WEIGHT = 12;
const ASCENDANT_WEIGHT = 10;

interface Placements {
  /** Without a birth time, a body that changes sign that day is left out. In practice mostly the Moon. */
  signs: Partial<Record<ComparedBody, ZodiacSignInfo>>;
  ascendant?: ZodiacSignInfo;
}

const signAt = (longitude: number) => ZODIAC_SIGNS[Math.floor(longitude / 30) % 12];

/** Only what the comparison needs; a full chart for everybody would hold up a phone. */
function readPlacements(input: BirthInput, timeUnknown: boolean): Placements {
  const [year, month, day] = input.birthDate.split('-').map(Number);
  const jdAt = (birthTime: string) => {
    const [hour, minute] = birthTime.split(':').map(Number);
    return calculateJulianDay(year, month, day, hour - getBirthUtcOffset({ ...input, birthTime }), minute);
  };
  const moments = (timeUnknown ? ['00:00', '23:59'] : [input.birthTime]).map(jdAt);
  const signs: Placements['signs'] = {};
  for (const [id] of WEIGHTS) {
    const [first, last = first] = moments.map((jd) => signAt(getPlanetLongitude(id, jd)));
    if (first === last) signs[id] = first;
  }
  if (timeUnknown) return { signs };
  const [jd] = moments;
  const { latitude, longitude } = input.location;
  const { asc } = calculateAscendantAndMC(getLST(jd, longitude), latitude, getObliquity(jd));
  return { signs, ascendant: signAt(asc) };
}

let notablePlacements: (Placements & { notable: NotableProfileEntry; lifePath: number })[] | null = null;

/** The list never changes while the app runs, so its placements are worked out once. */
function getNotablePlacements() {
  notablePlacements ??= NOTABLE_PROFILES.map((notable) => ({
    ...readPlacements(notable.input, Boolean(notable.input.timeUnknown)),
    notable,
    lifePath: buildNumerologyDossier(notable.name, notable.input.birthDate).numbers.lifePath,
  }));
  return notablePlacements;
}

type Said = [line: string, ours: string];
type Element = ZodiacSignInfo['element'];

/** How a placement shows in an element, so it holds for a shared sign and for a shared element. */
const IN_COMMON: Record<ComparedBody, Record<Element, Said>> = {
  sun: {
    Ateş: ['İkiniz de arka planda kalamazsınız.', 'İkimiz de arka planda kalamayız.'],
    Toprak: ['İkiniz de lafla değil, işle konuşursunuz.', 'İkimiz de lafla değil, işle konuşuruz.'],
    Hava: ['İkiniz de fikrinizle fark yaratırsınız.', 'İkimiz de fikrimizle fark yaratırız.'],
    Su: ['İkiniz de içinizden gelen sese güvenirsiniz.', 'İkimiz de içimizden gelen sese güveniriz.'],
  },
  moon: {
    Ateş: ['İkinizin de duygusu yüzünden okunur.', 'İkimizin de duygusu yüzünden okunur.'],
    Toprak: ['İkiniz de kırılınca belli etmezsiniz.', 'İkimiz de kırılınca belli etmeyiz.'],
    Hava: ['İkiniz de derdinizi konuşarak hafifletirsiniz.', 'İkimiz de derdimizi konuşarak hafifletiriz.'],
    Su: ['İkiniz de başkasının acısını kendinizde hissedersiniz.', 'İkimiz de başkasının acısını kendimizde hissederiz.'],
  },
  mercury: {
    Ateş: ['İkiniz de aklınıza geleni hemen söylersiniz.', 'İkimiz de aklımıza geleni hemen söyleriz.'],
    Toprak: ['İkiniz de ölçüp biçmeden konuşmazsınız.', 'İkimiz de ölçüp biçmeden konuşmayız.'],
    Hava: ['İkinizin de kafası hiç durmaz.', 'İkimizin de kafası hiç durmaz.'],
    Su: ['İkiniz de söylenmeyeni duyarsınız.', 'İkimiz de söylenmeyeni duyarız.'],
  },
  venus: {
    Ateş: ['İkiniz de sevince dolu dizgin seversiniz.', 'İkimiz de sevince dolu dizgin severiz.'],
    Toprak: ['İkiniz de geç bağlanır, zor bırakırsınız.', 'İkimiz de geç bağlanır, zor bırakırız.'],
    Hava: ['İkiniz de önce zekâya vurulursunuz.', 'İkimiz de önce zekâya vuruluruz.'],
    Su: ['İkiniz de sevince kalbinizi ortaya koyarsınız.', 'İkimiz de sevince kalbimizi ortaya koyarız.'],
  },
  mars: {
    Ateş: ['İkiniz de sıkışınca geri çekilmez, üstüne gidersiniz.', 'İkimiz de sıkışınca geri çekilmez, üstüne gideriz.'],
    Toprak: ['İkinizin de inadını kimse kıramaz.', 'İkimizin de inadını kimse kıramaz.'],
    Hava: ['İkiniz de kavgayı sözle kazanırsınız.', 'İkimiz de kavgayı sözle kazanırız.'],
    Su: ['İkiniz de sevdikleriniz için savaşırsınız.', 'İkimiz de sevdiklerimiz için savaşırız.'],
  },
  saturn: {
    Ateş: ['İkiniz de "yapamazsın" lafını yakıta çevirirsiniz.', 'İkimiz de "yapamazsın" lafını yakıta çeviririz.'],
    Toprak: ['İkiniz de sabırla kazanırsınız.', 'İkimiz de sabırla kazanırız.'],
    Hava: ['İkiniz de kendi kuralınızı kendiniz koyarsınız.', 'İkimiz de kendi kuralımızı kendimiz koyarız.'],
    Su: ['İkiniz de yaranızı güce çevirirsiniz.', 'İkimiz de yaramızı güce çeviririz.'],
  },
};

const storyFor = (
  id: string,
  mine: Placements['signs'],
  theirs: Placements['signs'],
  labelOf: (body: ComparedBody) => string
): TwinStory => {
  const stories = NOTABLE_STORIES[id];
  const same = stories.find(({ about }) => mine[about] && mine[about] === theirs[about]);
  const near = same ?? stories.find(({ about }) => mine[about] && mine[about]?.element === theirs[about]?.element);
  if (!near) return { text: stories[0].text };
  const { nameTr, element } = mine[near.about]!;
  const [line, ours] = IN_COMMON[near.about][element];
  const basis = same
    ? `${labelOf(near.about)} ikinizde de ${nameTr}`
    : `${labelOf(near.about)} ikinizde de ${element} grubunda`;
  return { text: near.text, common: { basis, line, ours } };
};

const verdictFor = (shared: TwinComparison | undefined, signs: Placements['signs']) => {
  if (!shared) return 'Aynı burçta gezegeniniz yok. Yakınlığınız aynı elementten geliyor.';
  if (shared.id === 'lifePath') return `İkinizin de yaşam yolu ${shared.mine}. Doğum tarihleriniz aynı sayıya çıkıyor.`;
  if (shared.id === 'ascendant') return `İkinizin de yükseleni ${shared.mine}. İlk bakışta aynı izlenimi bırakırsınız.`;
  return `İkinizin de ${shared.label} burcu ${shared.mine}. ${IN_COMMON[shared.id][signs[shared.id]!.element][0]}`;
};

export function computeMagazineTwinReport(
  userInput: BirthInput,
  dossier: FortuneDossier
): MagazineTwinReport {
  const userChart = dossier.westernChart;
  const userMoon = findSign(userChart, 'moon');
  const userVenus = findSign(userChart, 'venus');
  const userMars = findSign(userChart, 'mars');
  const userSaturn = findSign(userChart, 'saturn');
  const user = readPlacements(userInput, Boolean(dossier.isTimeApproximate));
  const userLifePath = dossier.numerology.numbers.lifePath;

  const matches = getNotablePlacements().map(({ notable, signs, ascendant, lifePath }) => {
    // Share of the comparable placements that really match; whatever is not certain is left out.
    let score = 0;
    let possible = 0;
    const comparisons: TwinComparison[] = [];
    const compare = (
      weight: number,
      row: Omit<TwinComparison, 'match'>,
      isSame: boolean,
      isSameElement: boolean
    ) => {
      possible += weight;
      score += isSame ? weight : isSameElement ? weight * 0.45 : 0;
      comparisons.push({ ...row, match: isSame ? 'same' : isSameElement ? 'element' : 'none' });
    };

    for (const [id, weight] of WEIGHTS) {
      const mine = user.signs[id];
      const theirs = signs[id];
      if (!mine || !theirs) continue;
      compare(
        weight,
        { id, label: findSign(userChart, id).nameTr, mine: mine.nameTr, theirs: theirs.nameTr },
        mine.id === theirs.id,
        mine.element === theirs.element
      );
    }
    compare(
      LIFE_PATH_WEIGHT,
      { id: 'lifePath', label: 'Yaşam yolu', mine: String(userLifePath), theirs: String(lifePath) },
      userLifePath === lifePath,
      false
    );
    if (user.ascendant && ascendant) {
      const [mine, theirs] = [user.ascendant, ascendant];
      compare(
        ASCENDANT_WEIGHT,
        { id: 'ascendant', label: 'Yükselen', mine: mine.nameTr, theirs: theirs.nameTr },
        mine.id === theirs.id,
        mine.element === theirs.element
      );
    }

    const shared = comparisons.filter((c) => c.match === 'same');
    return {
      share: score / possible,
      match: {
        notable,
        similarityScore: Math.round((score / possible) * 100),
        comparisons,
        sharedTraits: shared.map((c) => `${c.label} ${c.mine}`),
        magazineVerdict: verdictFor(shared[0], user.signs),
        story: storyFor(notable.id, user.signs, signs, (id) => findSign(userChart, id).nameTr),
      } satisfies CelebrityTwinMatch,
    };
  });

  // Equal scores keep the order of the list, so one person always gets the same answer.
  const ranked = matches.sort((a, b) => b.share - a.share).map((m) => m.match);
  const overallTwin = ranked[0];

  /** The person who shares the most of what this side of life rests on. */
  const twinFor = (bodies: ComparedBody[], taken: CelebrityTwinMatch[]): CelebrityTwinMatch => {
    const common = (m: CelebrityTwinMatch) =>
      m.comparisons.filter((c) => c.match === 'same' && bodies.some((id) => id === c.id));
    const weigh = (m: CelebrityTwinMatch) =>
      common(m).reduce((sum, c) => sum + WEIGHTS.find(([id]) => id === c.id)![1], 0);
    const best = ranked
      .filter((m) => !taken.includes(m))
      .reduce((top, m) => (weigh(m) > weigh(top) ? m : top));
    return { ...best, magazineVerdict: verdictFor(common(best)[0] ?? best.comparisons.find((c) => c.match === 'same'), user.signs) };
  };
  const loveTwin = twinFor(['venus', 'moon'], [overallTwin]);
  const ambitionTwin = twinFor(
    ['sun', 'mars', 'saturn'],
    ranked.filter((m) => [overallTwin, loveTwin].some((t) => t.notable === m.notable))
  );

  const byField = Object.fromEntries(
    NOTABLE_FIELDS.map(({ id }) => [id, ranked.filter((m) => m.notable.field === id).slice(0, 3)])
  ) as Record<NotableField, CelebrityTwinMatch[]>;

  // Build plain-Turkish Magazine Feature Cards from real chart placements
  const hardCount = userChart.aspects.filter((a) => a.nature === 'Zorlayıcı').length;
  const saturnHouse = dossier.isTimeApproximate ? 0 : userSaturn.house;
  const venusEl = userVenus.tropicalSign.element;
  const moonEl = userMoon.tropicalSign.element;
  const marsEl = userMars.tropicalSign.element;

  const redFlagBody =
    marsEl === 'Ateş'
      ? 'Öfkelendiğinde saniyeler içinde köprüleri yakabiliyorsun; haklı olsan bile sert üslubun yüzünden karşı tarafı haksız konuma düşüremiyorsun.'
      : marsEl === 'Su'
      ? 'Kırıldığında açık açık kavga etmek yerine susup içten içe küser, zamanı gelince buz gibi duvar örersin; bu sessiz intikam karşındakini boğar.'
      : marsEl === 'Hava'
      ? 'Tartışmada lafla çok keskin yaralıyorsun; aklından geçeni filtrelemeden söylediğinde gönlünü almak zorlaşıyor.'
      : 'İnadın tuttuğunda kimse seni yerinden kıpırdatamaz; bazen haklı çıkmak uğruna iyi giden düzeni bile soğutursun.';

  const toxicRadarBody =
    venusEl === 'Su'
      ? 'Aşkta mantıktan çok "ben onu kurtarırım, değiştiririm" hissine kapılıyorsun; gizemli ama duygusal olarak yaralı tipler seni mıknatıs gibi çekiyor.'
      : venusEl === 'Ateş'
      ? 'Sana kolay "evet" diyen değil, seni peşinden koşturan ve gururunu gıdıklayan insanlara çekiliyorsun; heyecan bitince ilgiyi kesme riskin yüksek.'
      : venusEl === 'Hava'
      ? 'Zekasına hayran olduğun ama duygusal sorumluluk almaktan kaçan, gelgitli veya özgürlüğüne aşırı düşkün kişilere takılma eğilimin var.'
      : 'Sadık ama zaman zaman fazla mesafeli ya da sadece kontrol ve statü odaklı kişilere çekilebiliyorsun; sevgi yerine güven ararken duygusuzluğa katlanabiliyorsun.';

  const exScorecardBody =
    moonEl === 'Su' || userVenus.isRetrograde
      ? 'Eski sevgilinin seni unutamama sebebi verdiğin derin duygusal şefkat; ama senden kaçma sebebi bir anda içine kapanıp suçluluk hissettiren o ağır sessizliğin.'
      : moonEl === 'Ateş'
      ? 'Eski partnerin senin canlılığını ve cesaretini asla unutamaz; ama en ufak tartışmada gemileri yakacak kadar gururlu olman onu ürkütmüş.'
      : moonEl === 'Hava'
      ? 'Seninle sabaha kadar konuşabilmeyi ve zekice esprilerini özler; fakat duygusal kriz anında mantığa sığınıp soğuman onu dışlanmış hissettirmiş.'
      : 'Zor gününde yanında kaya gibi durmanı unutamaz; ama her şeyi kontrol etme isteğin ve kolay kolay esnemeyen tavrın zamanla nefesini daraltmış.';

  const fameMoneyBody =
    saturnHouse === 10 || saturnHouse === 2 || hardCount >= 7
      ? 'Sana gökten hazır para ya da kolay şöhret inmez; ne kazandıysan tırnağınla kazıyarak alırsın. Başkalarının gölgesinde memuriyet yerine kendi uzmanlığını veya markanı kurduğunda geç ama sarsılmaz bir güç yakalarsın.'
      : `Senin parlama kapın ${
          userUserCareerHook(dossier)
        }. İnsanların derdini çözdüğün veya kendi özgün imzanı attığın işlerde hem adın duyulur hem kazancın açılır.`;

  /** The next or running dated transit to this planet, else its tightest natal aspect. */
  const tipFor = (planet: PlanetPosition): string => {
    const { current, upcoming, natal } = dossier.signals;
    const transit = [...current, ...upcoming].find((s) => s.window?.natalId === planet.id);
    const signal = transit || natal.find((s) => s.planetIds.includes(planet.id));
    return signal
      ? `${signal.story} ${signal.advice}`
      : `Doğum haritanda ${planet.nameTr} ${planet.tropicalSign.nameTr} burcunda.`;
  };
  const placed = (planet: PlanetPosition) =>
    `${planet.nameTr} ${planet.tropicalSign.nameTr} burcunda${
      dossier.isTimeApproximate ? '' : `, ${planet.house}. evde`
    }: `;

  const magazineCards: MagazineFeatureCard[] = [
    {
      id: 'red_flags',
      kicker: 'Magazin Dosyası · Kırmızı Bayrak',
      title: 'İlişkide ve İşte Seni Ele Veren Kırmızı Bayrağın',
      body: placed(userMars) + redFlagBody,
      bluntTip: tipFor(userMars),
      askPrompt:
        'Benim karakterimdeki en tehlikeli kırmızı bayrağı ve karşımdaki insanları ne yaparak kendimden soğuttuğumu hiç yumuşatmadan söyle.',
    },
    {
      id: 'toxic_radar',
      kicker: 'Aşk Dedikodusu · Çekim Radarı',
      title: 'Neden Hep Aynı Hatalı Tipe Çekiliyorsun?',
      body: placed(userVenus) + toxicRadarBody,
      bluntTip: tipFor(userVenus),
      askPrompt:
        'Aşk hayatımda neden hep benzer sorunlu tipleri hayatıma çekiyorum? Bu döngüyü kırmam için neyi değiştirmem şart?',
    },
    {
      id: 'ex_scorecard',
      kicker: 'Eski Defterler · Yüzleşme',
      title: 'Eski Partnerin Seni Neden Unutamıyor / Neden Sildi?',
      body: placed(userMoon) + exScorecardBody,
      bluntTip: tipFor(userMoon),
      askPrompt:
        'Geçmişte kalan biri bugün beni nasıl hatırlıyor; geri dönme ihtimali gerçekte var mı yoksa tamamen kapandı mı?',
    },
    {
      id: 'fame_money',
      kicker: 'Şöhret & Para Kapısı',
      title: 'Paran Nereden Akar, Adın Nasıl Parlar?',
      body: placed(userSaturn) + fameMoneyBody,
      bluntTip: `Doğal gücün "${dossier.numerologyArchetype}" çizgisinde çalışıyor.`,
      askPrompt:
        'Benim gerçekten büyük para kazanabileceğim ve insanların dikkatini çekeceğim iş kapısı tam olarak ne? Yanlış yoldaysam uyar.',
    },
  ];

  return {
    overallTwin,
    loveTwin,
    ambitionTwin,
    allMatches: ranked,
    byField,
    magazineCards,
  };
}

/** What the AI may rest a comparison on. The chat does not show it. */
export function buildTwinFacts(match: CelebrityTwinMatch): string {
  const { notable, comparisons, similarityScore, story } = match;
  const said = { same: 'aynı', element: 'aynı element', none: 'farklı' };
  return [
    `Kullanıcının haritası ${notable.name} ile karşılaştırıldı (${notable.shortHook}; doğum ${notable.input.birthDate}, ${notable.input.location.city}). Benzerlik %${similarityScore}.`,
    ...comparisons.map((c) => `${c.label}: kullanıcı ${c.mine}, ${notable.name} ${c.theirs} (${said[c.match]}).`),
    `${notable.name} hakkında bilinen gerçek: ${story.text}`,
    ...(story.common ? [`Bununla ortak yan: ${story.common.line} (${story.common.basis})`] : []),
    'Yalnızca bu yerleşimlere ve bu gerçeğe dayan. Ünlünün özel hayatı hakkında bilgi uydurma, olumsuz iddiada bulunma.',
  ].join('\n');
}

function userUserCareerHook(dossier: FortuneDossier): string {
  const el = dossier.dominantElement;
  if (el === 'Ateş') return 'cesaret, sahne, liderlik ve öncü projeler';
  if (el === 'Toprak') return 'ticaret, somut üretim, mülk ve düzen kuruculuk';
  if (el === 'Hava') return 'iletişim, medya, ticari zeka ve insan ağı kurma';
  return 'sezgi, tasarım, danışmanlık ve insan ruhunu anlayan işler';
}
