import { NOTABLE_PROFILES, NotableProfileEntry } from '../data/notables';
import { BirthInput, FortuneDossier, PlanetPosition } from '../types';
import { generateWesternChart } from './astronomyEngine';
import { buildNumerologyDossier } from './numerologyEngine';

export interface CelebrityTwinMatch {
  notable: NotableProfileEntry;
  similarityScore: number; // 0..100 weighted share of matching placements
  sharedTraits: string[];
  magazineVerdict: string;
  sharedSun: boolean;
  sharedMoon: boolean;
  sharedVenus: boolean;
  sharedMars: boolean;
  sharedSaturn: boolean;
  sharedLifePath: boolean;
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
  magazineCards: MagazineFeatureCard[];
}

function findSign(chart: ReturnType<typeof generateWesternChart>, id: string) {
  return chart.planets.find((p) => p.id === id)!;
}

export function computeMagazineTwinReport(
  userInput: BirthInput,
  dossier: FortuneDossier
): MagazineTwinReport {
  const userChart = dossier.westernChart;
  const userSun = findSign(userChart, 'sun');
  const userMoon = findSign(userChart, 'moon');
  const userVenus = findSign(userChart, 'venus');
  const userMars = findSign(userChart, 'mars');
  const userSaturn = findSign(userChart, 'saturn');
  const userMerc = findSign(userChart, 'mercury');

  const matches: CelebrityTwinMatch[] = NOTABLE_PROFILES.map((notable) => {
    const nChart = generateWesternChart(notable.input);
    const nNum = buildNumerologyDossier(notable.name, notable.input.birthDate);

    const nSun = findSign(nChart, 'sun');
    const nMoon = findSign(nChart, 'moon');
    const nVenus = findSign(nChart, 'venus');
    const nMars = findSign(nChart, 'mars');
    const nSaturn = findSign(nChart, 'saturn');
    const nMerc = findSign(nChart, 'mercury');

    // Share of the comparable placements that really match; unknown birth times are left out.
    let score = 0;
    let possible = 0;
    const sharedTraits: string[] = [];
    const compare = (weight: number, isMatch: boolean, isNear: boolean, label: string) => {
      possible += weight;
      if (isMatch) sharedTraits.push(label);
      score += isMatch ? weight : isNear ? weight * 0.45 : 0;
    };
    const compareSign = (a: PlanetPosition, b: PlanetPosition, weight: number) => {
      const isMatch = a.tropicalSign.id === b.tropicalSign.id;
      compare(
        weight,
        isMatch,
        a.tropicalSign.element === b.tropicalSign.element,
        `${a.nameTr} ikinizde de ${a.tropicalSign.nameTr}`
      );
      return isMatch;
    };
    const bothTimesKnown = !dossier.isTimeApproximate && !notable.input.timeUnknown;

    const sharedSun = compareSign(userSun, nSun, 18);
    const sharedMoon = bothTimesKnown && compareSign(userMoon, nMoon, 19);
    const sharedVenus = compareSign(userVenus, nVenus, 14);
    const sharedMars = compareSign(userMars, nMars, 12);
    const sharedSaturn = compareSign(userSaturn, nSaturn, 10);
    compareSign(userMerc, nMerc, 8);
    const lifePath = dossier.numerology.numbers.lifePath;
    const sharedLifePath = nNum.numbers.lifePath === lifePath;
    compare(12, sharedLifePath, false, `Yaşam yolu sayınız aynı: ${lifePath}`);
    if (bothTimesKnown) {
      compare(
        10,
        nChart.ascendant.sign.id === userChart.ascendant.sign.id,
        nChart.ascendant.sign.element === userChart.ascendant.sign.element,
        `Yükselen ikinizde de ${userChart.ascendant.sign.nameTr}`
      );
    }

    const magazineVerdict =
      sharedTraits.length > 0
        ? `${notable.name} ile ortak noktaların: ${sharedTraits.join(', ')}.`
        : `${notable.name} ile aynı burçta gezegenin yok; benzerlik yalnızca aynı elementteki yerleşimlerden geliyor.`;

    return {
      notable,
      similarityScore: Math.round((score / possible) * 100),
      sharedTraits: sharedTraits.slice(0, 4),
      magazineVerdict,
      sharedSun,
      sharedMoon,
      sharedVenus,
      sharedMars,
      sharedSaturn,
      sharedLifePath,
    };
  });

  const sortedOverall = [...matches].sort((a, b) => b.similarityScore - a.similarityScore);
  const overallTwin = sortedOverall[0];

  const loveTwin =
    [...matches].sort((a, b) => {
      const aLove = (a.sharedVenus ? 30 : 0) + (a.sharedMoon ? 20 : 0) + (a.sharedMars ? 15 : 0) + a.similarityScore * 0.25;
      const bLove = (b.sharedVenus ? 30 : 0) + (b.sharedMoon ? 20 : 0) + (b.sharedMars ? 15 : 0) + b.similarityScore * 0.25;
      return bLove - aLove;
    })[0] || overallTwin;

  const ambitionTwin =
    [...matches].sort((a, b) => {
      const aAmb = (a.sharedSaturn ? 28 : 0) + (a.sharedSun ? 20 : 0) + (a.sharedLifePath ? 18 : 0) + a.similarityScore * 0.25;
      const bAmb = (b.sharedSaturn ? 28 : 0) + (b.sharedSun ? 20 : 0) + (b.sharedLifePath ? 18 : 0) + b.similarityScore * 0.25;
      return bAmb - aAmb;
    })[0] || overallTwin;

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

  // Suppress unused variable lint if userInput needed for future extensions
  void userInput;

  return {
    overallTwin,
    loveTwin,
    ambitionTwin,
    allMatches: sortedOverall,
    magazineCards,
  };
}

function userUserCareerHook(dossier: FortuneDossier): string {
  const el = dossier.dominantElement;
  if (el === 'Ateş') return 'cesaret, sahne, liderlik ve öncü projeler';
  if (el === 'Toprak') return 'ticaret, somut üretim, mülk ve düzen kuruculuk';
  if (el === 'Hava') return 'iletişim, medya, ticari zeka ve insan ağı kurma';
  return 'sezgi, tasarım, danışmanlık ve insan ruhunu anlayan işler';
}
