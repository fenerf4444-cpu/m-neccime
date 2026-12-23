import type { AspectData, FortuneDossier, PlanetId, PlanetPosition, WesternChartResult } from '../types';
import { TRAIT_FREQUENCY } from '../data/traitFrequency';
import { HOUSE_AREA } from './personalSignalEngine';

/**
 * Finds what is unusual in one chart. "Unusual" is measured, not claimed: every trait has a key,
 * and `traitFrequency.ts` holds how often that key turned up in charts calculated by this same
 * code for random births (see scripts/build-trait-frequency.ts).
 */

export interface ChartTrait {
  /** Key the frequency was counted under. */
  key: string;
  /** Kind of trait, so that one screen does not show three of the same sort. */
  family: string;
  /** Said to the person, without astrology terms. */
  headline: string;
  story: string;
  /** The calculated data behind it. */
  basis: string;
  planetIds: PlanetId[];
  houseNumbers: number[];
}

export interface ChartSurprise extends ChartTrait {
  /** Share of random births with the same trait, in percent. Missing when it is not a rarity. */
  percent?: number;
}

const BODIES: PlanetId[] = [
  'sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto',
];
const PERSONAL: PlanetId[] = ['sun', 'moon', 'mercury', 'venus', 'mars'];

/** The part of a person each planet stands for, as the subject of a sentence. */
const PART: Record<string, string> = {
  sun: 'kim olduğun',
  moon: 'duyguların',
  mercury: 'düşünme ve konuşma biçimin',
  venus: 'sevme biçimin',
  mars: 'öfken ve cesaretin',
  jupiter: 'inancın ve büyüme isteğin',
  saturn: 'disiplinin ve korkuların',
  uranus: 'özgürlük ihtiyacın',
  neptune: 'hayal gücün',
  pluto: 'kontrol isteğin',
};

const ALONE: Partial<Record<PlanetId, [string, string]>> = {
  sun: [
    'Kim olduğunu tek başına kurmuşsun.',
    'Başkasının onayı sana ya hiç yetmiyor ya da tuhaf geliyor. Bir ortamda herkese uyum sağlayıp eve dönünce "ben orada kimdim" diye düşünmen bundan.',
  ],
  moon: [
    'Ne hissettiğini senden başka kimse tam bilmiyor.',
    'Üzüldüğünde bunu gösteren bir işaret vermiyorsun, sonra da neden kimsenin fark etmediğine kırılıyorsun. Duygun var, habercisi yok.',
  ],
  mercury: [
    'Aklın kendi başına, durmadan çalışıyor.',
    'Bir konuyu kafanda onlarca kez konuşup kimseye tek kelime söylememiş olabiliyorsun. Karşındaki de senin çoktan vardığın sonucu ilk kez duyuyor.',
  ],
  venus: [
    'Sevgin ya tamamen açık ya da tamamen kapalı.',
    'Birini sevmen hayatının geri kalanından bağımsız ilerliyor. Bu yüzden en beklemediğin anda bağlanıyor, en beklenmedik anda da soğuyabiliyorsun.',
  ],
  mars: [
    'Öfkenin freni de gazı da ayrı çalışıyor.',
    'Uzun süre hiçbir şeye ses çıkarmayıp küçücük bir şeyde patlaman ya da haftalarca bekleyip bir gecede her şeyi yapman bu yüzden.',
  ],
};

const BORN_BACKWARD: Partial<Record<PlanetId, [string, string]>> = {
  mercury: [
    'Söyleyeceğini önce içinde defalarca söylüyorsun.',
    'Asıl cevap aklına konuşma bittikten sonra geliyor. Yazarak anlattığında ise çoğu insandan daha net oluyorsun.',
  ],
  venus: [
    'Sevildiğine inanman için kanıt gerekiyor.',
    'İltifatı duyunca önce nedenini arıyorsun. Eski bir ilişkiyi, eski bir dostu ya da eski bir zevki yıllar sonra yeniden değerlendirmen de senin için sıradan.',
  ],
  mars: [
    'Öfkeni dışarı değil, kendine yöneltiyorsun.',
    'Kızdığında susuyor, sonra o konuşmayı kafanda sürdürüyorsun. Harekete geçmen geç oluyor ama geçince geri dönmüyorsun.',
  ],
};

type Angle = 'asc' | 'dsc' | 'mc' | 'ic';
const ANGLE: Record<Angle, { nameTr: string; house: number; place: string }> = {
  asc: { nameTr: 'Yükselen', house: 1, place: 'İnsanlar seninle tanıştığı ilk dakikada bunu fark ediyor, sen ise çoğu zaman etmiyorsun.' },
  dsc: { nameTr: 'Alçalan', house: 7, place: 'Bunu kendinde değil, hayatına aldığın insanlarda görüyorsun; benzer kişiler sana tekrar tekrar geliyor.' },
  mc: { nameTr: 'Tepe Noktası', house: 10, place: 'İşte ve kalabalık önünde adın bununla anılıyor, istesen de istemesen de.' },
  ic: { nameTr: 'Dip Noktası', house: 4, place: 'Bu, evin içinde öğrendiğin bir şey; dışarıda pek bilinmiyor ama kapıyı kapatınca ortaya çıkıyor.' },
};
const ANGLE_TRAIT: Partial<Record<PlanetId, string>> = {
  sun: 'Saklanamayan birisin.',
  moon: 'Ruh hâlin senden önce odaya giriyor.',
  mercury: 'Soruların cevaplarından önce geliyor.',
  venus: 'İnsanlar sana yumuşuyor.',
  mars: 'Sende bekleyen bir savaşçı var.',
  jupiter: 'Bulunduğun yeri büyütüyorsun.',
  saturn: 'Yaşından önce ciddileşmişsin.',
  uranus: 'Kalıba girmiyorsun.',
  neptune: 'Herkes sende başka birini görüyor.',
  pluto: 'Yanında kimse kayıtsız kalamıyor.',
};

/** What a square, opposition or conjunction this close feels like, by the slower planet. */
const PRESSURE: Partial<Record<PlanetId, string>> = {
  jupiter: 'ölçüyü kaçırmakla fazlasını hak ettiğini bilmek arasında gidip geliyor',
  saturn: 'hep bir sınava çekiliyormuş gibi; rahat bıraktığın an suçluluk geliyor',
  uranus: 'düzene girdiği anda kaçma isteği doğuruyor',
  neptune: 'gerçekle görmek istediğin arasındaki çizgiyi sürekli siliyor',
  pluto: 'ya hep ya hiç diye çalışıyor; yarım bırakmayı bilmiyor',
};

const GIFT: Partial<Record<PlanetId, string>> = {
  jupiter: 'kötü bir günden umut çıkarmak',
  saturn: 'uzun süre aynı şeye dayanmak',
  uranus: 'kimsenin görmediği çıkışı bulmak',
  neptune: 'söylenmeyeni sezmek',
  pluto: 'krizde soğukkanlı kalmak',
};

const ELEMENT: Record<string, { voidLine: [string, string]; floodLine: [string, string] }> = {
  Ateş: {
    voidLine: ['Seni ateşleyen şey hep dışarıdan geliyor.', 'Tek başına başlamakta zorlanıyorsun ama heyecanlı biri yanına geldiğinde herkesten uzun dayanıyorsun.'],
    floodLine: ['Beklemek sana cezadan farksız.', 'Bir fikri duyduğun gün başlamak istiyorsun. Başladıkların bitirdiklerinden çok daha fazla.'],
  },
  Toprak: {
    voidLine: ['Para, zaman ve beden sana sonradan hatırlatılıyor.', 'Fikirde ve duyguda güçlüsün; fatura, uyku ve düzen ise ancak sorun çıkınca gündemine giriyor.'],
    floodLine: ['Elle tutamadığın şeye güvenmiyorsun.', 'Söz değil sonuç görmek istiyorsun. Bu seni sağlam yapıyor, ama değişime de en son sen inanıyorsun.'],
  },
  Hava: {
    voidLine: ['Biliyorsun ama anlatamıyorsun.', 'Bir şeyin doğru olmadığını bedenin hemen söylüyor, nedenini kelimeye dökmen ise günler alıyor.'],
    floodLine: ['Hissetmeden önce açıklıyorsun.', 'Duygunu bile mantık süzgecinden geçiriyorsun. Karşındaki anlaşılmak isterken sen çözüm üretiyorsun.'],
  },
  Su: {
    voidLine: ['Ağlaman gereken yerde iş yapıyorsun.', 'Duygu geldiğinde yerinden kalkıp bir şeyle uğraşıyorsun. İnsanlar buna soğukluk diyor, oysa ne yapacağını bilmiyorsun.'],
    floodLine: ['Başkasının derdi senin bedenine geçiyor.', 'Bir odadaki gerginliği kimse konuşmadan alıyorsun. Hangi duygunun sana ait olduğunu ayırmak en zor işin.'],
  },
};
const ELEMENT_KEY: Record<string, keyof WesternChartResult['elementDistribution']> = {
  Ateş: 'fire', Toprak: 'earth', Hava: 'air', Su: 'water',
};

const SIGN_LOOK: Record<string, string> = {
  aries: 'sabırsız',
  taurus: 'inatçı',
  gemini: 'meraklı',
  cancer: 'alıngan',
  leo: 'gururlu',
  virgo: 'eleştirel',
  libra: 'uyumlu',
  scorpio: 'şüpheci',
  sagittarius: 'dobra',
  capricorn: 'sert',
  aquarius: 'mesafeli',
  pisces: 'yumuşak',
};

const SIGN_FLOOD: Record<string, string> = {
  aries: 'ilk olmak, hemen başlamak ve kimseyi beklememek',
  taurus: 'elindekini korumak, acele ettirilmemek ve rahatını kurmak',
  gemini: 'bilmek, konuşmak ve iki işi aynı anda yürütmek',
  cancer: 'sevdiklerini korumak ve kırgınlığı unutmamak',
  leo: 'fark edilmek, cömert olmak ve küçümsenmeye dayanamamak',
  virgo: 'eksik olanı görmek, düzeltmek ve kendini de aynı sertlikle eleştirmek',
  libra: 'dengeyi bozmamak, hoş görünmek ve kararı ertelemek',
  scorpio: 'altta yatanı bulmak, az kişiye güvenmek ve ihaneti affetmemek',
  sagittarius: 'uzağa gitmek, doğruyu yüze söylemek ve kapalı kalamamak',
  capricorn: 'hedefe varmak, yük taşımak ve yardım istememek',
  aquarius: 'farklı düşünmek, mesafe bırakmak ve kalabalıkta yalnız durmak',
  pisces: 'hissetmek, kaçacak bir köşe bulmak ve hayır diyememek',
};

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);
const list = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ve ${names.at(-1)}`;
const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
const degrees = (n: number) => `${n.toFixed(1).replace('.', ',')}°`;

function groupBy(planets: PlanetPosition[], keyOf: (p: PlanetPosition) => string) {
  const groups = new Map<string, PlanetPosition[]>();
  for (const p of planets) groups.set(keyOf(p), [...(groups.get(keyOf(p)) ?? []), p]);
  return [...groups.values()];
}

/** Every countable trait of a chart. The frequency table is built by running this on random births. */
export function detectChartTraits(chart: WesternChartResult, timeUnknown: boolean): ChartTrait[] {
  // Without a birth time the Moon's place is a guess, and houses and angles do not exist.
  const usable = BODIES.filter((id) => !(timeUnknown && id === 'moon'));
  const planets = usable.map((id) => chart.planets.find((p) => p.id === id)!);
  const isUsable = (a: AspectData) => usable.includes(a.planet1.id) && usable.includes(a.planet2.id);
  const aspects = chart.aspects.filter(isUsable);
  const traits: ChartTrait[] = [];
  const add = (t: Omit<ChartTrait, 'houseNumbers'> & { houseNumbers?: number[] }) =>
    traits.push({ ...t, houseNumbers: timeUnknown ? [] : (t.houseNumbers ?? []) });
  const areaOf = (p: PlanetPosition) =>
    timeUnknown ? '' : ` Bunun en çok göründüğü yer: ${HOUSE_AREA[p.house]}.`;

  for (const p of planets.filter((x) => PERSONAL.includes(x.id))) {
    if (!aspects.some((a) => a.planet1.id === p.id || a.planet2.id === p.id)) {
      const [headline, story] = ALONE[p.id]!;
      add({
        key: `alone:${p.id}`,
        family: 'alone',
        headline,
        story: story + areaOf(p),
        basis: `${p.nameTr} (${p.tropicalSign.nameTr}) hiçbir gezegenle açı yapmıyor`,
        planetIds: [p.id],
        houseNumbers: [p.house],
      });
    }
    if (p.isRetrograde && BORN_BACKWARD[p.id]) {
      const [headline, story] = BORN_BACKWARD[p.id]!;
      add({
        key: `backward:${p.id}`,
        family: 'backward',
        headline,
        story: story + areaOf(p),
        basis: `Doğduğun gün ${p.nameTr} ${p.tropicalSign.nameTr} burcunda geri hareketteydi`,
        planetIds: [p.id],
        houseNumbers: [p.house],
      });
    }
  }

  for (const group of groupBy(planets, (p) => p.tropicalSign.id)) {
    // Slow planets share a sign for years, so a crowd of only those belongs to a whole generation.
    if (group.length < 4 || group.filter((p) => PERSONAL.includes(p.id)).length < 2) continue;
    const sign = group[0].tropicalSign;
    add({
      key: `sign-crowd:${Math.min(group.length, 6)}`,
      family: 'crowd',
      headline: `${group.length} gezegenin aynı burçta toplanmış: ${sign.nameTr}.`,
      story: `Hayatının neredeyse yarısı tek bir istekle çalışıyor: ${SIGN_FLOOD[sign.id]}. Bu seni bu konuda çok güçlü, tersini isteyen her durumda da çok yorgun yapıyor.`,
      basis: `${list(group.map((p) => p.nameTr))} ${sign.nameTr} burcunda`,
      planetIds: group.map((p) => p.id),
      houseNumbers: [...new Set(group.map((p) => p.house))],
    });
  }

  if (!timeUnknown) {
    for (const group of groupBy(planets, (p) => String(p.house))) {
      if (group.length < 4) continue;
      const { house } = group[0];
      add({
        key: `house-crowd:${Math.min(group.length, 6)}`,
        family: 'crowd',
        headline: `Hayatının ağırlığı tek bir yerde: ${HOUSE_AREA[house]}.`,
        story: `On gezegenin ${group.length} tanesi aynı konuya bakıyor. Diğer her şey yolunda gitse de burası karışınca bütün hayatın karışmış gibi hissediyorsun; burası düzelince de gerisi kendiliğinden toparlanıyor.`,
        basis: `${list(group.map((p) => p.nameTr))} ${house}. evde`,
        planetIds: group.map((p) => p.id),
        houseNumbers: [house],
      });
    }

    const angles: Record<Angle, number> = {
      asc: chart.ascendant.tropicalLongitude,
      dsc: chart.ascendant.tropicalLongitude + 180,
      mc: chart.midheaven.tropicalLongitude,
      ic: chart.midheaven.tropicalLongitude + 180,
    };
    for (const p of planets) {
      for (const id of Object.keys(angles) as Angle[]) {
        const orb = gap(p.tropicalLongitude, angles[id]);
        if (orb > 2) continue;
        add({
          key: `angle:${p.id}:${id}`,
          family: 'angle',
          headline: ANGLE_TRAIT[p.id]!,
          story: `${capitalize(PART[p.id])} haritanın en görünür dört noktasından birinde duruyor. ${ANGLE[id].place}`,
          basis: `${p.nameTr}, ${ANGLE[id].nameTr} noktana ${degrees(orb)} uzaklıkta`,
          planetIds: [p.id],
          houseNumbers: [ANGLE[id].house],
        });
      }
    }

    const above = planets.filter((p) => p.house >= 7).length;
    if (above <= 1 || above >= 9) {
      const hidden = above <= 1;
      add({
        key: hidden ? `below:${10 - above}` : `above:${above}`,
        family: 'half',
        headline: hidden
          ? 'Seni tanıyanlar bile yarısını bilmiyor.'
          : 'Hayatın hep başkalarının gözü önünde geçiyor.',
        story: hidden
          ? 'Gezegenlerinin neredeyse tamamı doğduğun an ufkun altındaydı. Asıl kararlarını kimseye duyurmadan alıyor, sonucu gösteriyorsun.'
          : 'Gezegenlerinin neredeyse tamamı doğduğun an ufkun üstündeydi. Kendini başkalarının verdiği tepkiyle ölçüyorsun; kimsenin görmediği bir günü boşa geçmiş sayabiliyorsun.',
        basis: `${hidden ? 10 - above : above} gezegen ufkun ${hidden ? 'altında' : 'üstünde'}`,
        planetIds: planets.filter((p) => p.house >= 7 !== hidden).map((p) => p.id),
      });
    }

    const [sun, moon] = planets;
    const asc = chart.ascendant.sign;
    if (sun.tropicalSign.id === moon.tropicalSign.id && moon.tropicalSign.id === asc.id) {
      add({
        key: 'triple-sign',
        family: 'triple',
        headline: `İçin, dışın ve görünüşün aynı: üç kez ${asc.nameTr}.`,
        story: `Çoğu insan evde başka, dışarıda başka biridir. Sen her yerde aynısın: ${SIGN_FLOOD[asc.id]}. Rol yapman gerektiğinde bu yüzden çok zorlanıyorsun.`,
        basis: `Güneş, Ay ve Yükselen ${asc.nameTr} burcunda`,
        planetIds: ['sun', 'moon'],
        houseNumbers: [1],
      });
    }
    const phase = gap(sun.tropicalLongitude, moon.tropicalLongitude);
    if (phase <= 4 || phase >= 176) {
      const isNew = phase <= 4;
      add({
        key: isNew ? 'born-new-moon' : 'born-full-moon',
        family: 'moon',
        headline: isNew ? 'Ay görünmezken doğmuşsun.' : 'Tam dolunayda doğmuşsun.',
        story: isNew
          ? 'İstediğin ile hissettiğin aynı şey olduğu için kendini dışarıdan göremiyorsun. Bir konuda haklı olduğunu biliyor, neden kimsenin öyle görmediğini anlamıyorsun.'
          : 'İstediğin ile ihtiyacın olan şey iki ayrı uçta. Birini seçtiğinde ötekini özlüyor, bu yüzden en doğru kararının ardından bile bir süre rahat edemiyorsun.',
        basis: `Güneş ${sun.tropicalSign.nameTr}, Ay ${moon.tropicalSign.nameTr}; aralarında ${Math.round(phase)}°`,
        planetIds: ['sun', 'moon'],
        houseNumbers: [sun.house, moon.house],
      });
    }

    for (const [element, id] of Object.entries(ELEMENT_KEY)) {
      const members = planets.filter((p) => p.tropicalSign.element === element);
      const line = ELEMENT[element];
      if (members.length === 0) {
        add({
          key: `void:${id}`,
          family: 'element',
          headline: line.voidLine[0],
          story: line.voidLine[1],
          basis: `On gezegeninin hiçbiri ${element} burçlarında değil`,
          planetIds: [],
        });
      } else if (members.length >= 6) {
        add({
          key: `flood:${id}`,
          family: 'element',
          headline: line.floodLine[0],
          story: line.floodLine[1],
          basis: `${members.length} gezegenin ${element} burçlarında: ${list(members.map((p) => p.nameTr))}`,
          planetIds: members.map((p) => p.id),
        });
      }
    }
  }

  // Two slow planets stay close for months, so only pairs with a personal planet are personal.
  for (const a of aspects) {
    const [fast, slow] = [a.planet1, a.planet2].sort((x, y) => BODIES.indexOf(x.id) - BODIES.indexOf(y.id));
    const isTense = a.type === 'square' || a.type === 'opposition' || a.type === 'conjunction';
    if (a.orb > 0.5 || !isTense || !PERSONAL.includes(fast.id) || !PRESSURE[slow.id]) continue;
    add({
      key: `exact:${fast.id}:${slow.id}`,
      family: 'exact',
      headline: `${capitalize(PART[fast.id])} ile ${PART[slow.id]} birbirine kilitli.`,
      story: `${capitalize(PART[fast.id])} ${PRESSURE[slow.id]}. Bunu en yakınındakiler biliyor, sen ise çoğu zaman sonradan fark ediyorsun.${areaOf(fast)}`,
      basis: `Doğum haritanda ${fast.nameTr} (${fast.tropicalSign.nameTr}) ile ${slow.nameTr} (${slow.tropicalSign.nameTr}) arasındaki ${a.typeTr.split(' ')[0].toLocaleLowerCase('tr-TR')} neredeyse tam: ${degrees(a.orb)} sapma`,
      planetIds: [fast.id, slow.id],
      houseNumbers: [fast.house, slow.house],
    });
  }

  const closest = aspects
    .filter(
      (a) =>
        a.orb <= 1 &&
        PERSONAL.includes(a.planet1.id) &&
        PERSONAL.includes(a.planet2.id) !== (a.type === 'trine' || a.type === 'sextile')
    )
    .sort((a, b) => a.orb - b.orb)[0];
  if (closest) {
    const { planet1: a, planet2: b } = closest;
    const isGift = closest.type === 'trine' || closest.type === 'sextile';
    add({
      key: `bond:${a.id}:${b.id}:${isGift ? 'gift' : 'strain'}`,
      family: 'bond',
      headline: isGift
        ? `Sana kolay gelen şey çoğu insana zor: ${GIFT[b.id] ?? 'iki yanını aynı anda kullanmak'}.`
        : `${capitalize(PART[a.id])} ile ${PART[b.id]} aynı anda konuşuyor.`,
      story: isGift
        ? `${capitalize(PART[a.id])} ile ${PART[b.id]} birbirini besliyor. Kolay geldiği için buna yetenek demiyorsun, oysa zor bir günde seni ilk toparlayan şey bu.${areaOf(a)}`
        : `Biri devreye girince ötekini durduramıyorsun. En doğru cümleyi de en ağır cümleyi de bu yüzden aynı konuşmada söyleyebiliyorsun.${areaOf(a)}`,
      basis: `Doğum haritanda ${a.nameTr} (${a.tropicalSign.nameTr}) ile ${b.nameTr} (${b.tropicalSign.nameTr}) arasındaki ${closest.typeTr.split(' ')[0].toLocaleLowerCase('tr-TR')} ${degrees(closest.orb)} sapmayla kurulmuş`,
      planetIds: [a.id, b.id],
      houseNumbers: [a.house, b.house],
    });
  }

  const linked = (x: PlanetPosition, y: PlanetPosition, type: AspectData['type']) =>
    aspects.some(
      (a) =>
        a.type === type &&
        ((a.planet1.id === x.id && a.planet2.id === y.id) ||
          (a.planet1.id === y.id && a.planet2.id === x.id))
    );
  const oppositions = aspects.filter((a) => a.type === 'opposition');
  const apex = planets.find(
    (p) =>
      PERSONAL.includes(p.id) &&
      oppositions.some((o) => linked(p, o.planet1, 'square') && linked(p, o.planet2, 'square'))
  );
  if (apex) {
    const o = oppositions.find((x) => linked(apex, x.planet1, 'square') && linked(apex, x.planet2, 'square'))!;
    add({
      key: `apex:${apex.id}`,
      family: 'apex',
      headline: `İki ateş arasında kalan yanın: ${PART[apex.id]}.`,
      story: `${capitalize(PART[o.planet1.id])} bir yana, ${PART[o.planet2.id]} öbür yana çekiyor; bedelini ${PART[apex.id]} ödüyor. En büyük işlerini de tam bu baskı altındayken çıkarıyorsun.${areaOf(apex)}`,
      basis: `${o.planet1.nameTr} ile ${o.planet2.nameTr} karşı karşıya, ${apex.nameTr} ikisine de kare`,
      planetIds: [apex.id, o.planet1.id, o.planet2.id],
      houseNumbers: [apex.house],
    });
  }

  return traits;
}

/** Everyone has this one; it stands in when a chart has too few rare traits. */
function describeMix(chart: WesternChartResult, timeUnknown: boolean): ChartSurprise {
  const outside = chart.planets.find((p) => p.id === 'sun')!;
  const inside = chart.planets.find((p) => p.id === (timeUnknown ? 'mars' : 'moon'))!;
  const same = outside.tropicalSign.id === inside.tropicalSign.id;
  const when = timeUnknown ? 'öfkelendiğinde' : 'yalnız kaldığında';
  return {
    key: 'mix',
    family: 'mix',
    headline: same
      ? `Dışın da için de ${SIGN_LOOK[outside.tropicalSign.id]}.`
      : `Dışarıdan ${SIGN_LOOK[outside.tropicalSign.id]}, ${when} ${SIGN_LOOK[inside.tropicalSign.id]}.`,
    story: same
      ? `Seni en iyi anlatan şey bu: ${SIGN_FLOOD[outside.tropicalSign.id]}. Tersini yapman gerektiğinde bunu gizleyemiyorsun.`
      : `Herkesin gördüğü hâlin şu: ${SIGN_FLOOD[outside.tropicalSign.id]}. ${capitalize(when)} ortaya çıkan ise bambaşka: ${SIGN_FLOOD[inside.tropicalSign.id]}. İnsanların seni farklı farklı anlatması bundan.`,
    basis: `${outside.nameTr} ${outside.tropicalSign.nameTr}, ${inside.nameTr} ${inside.tropicalSign.nameTr} burcunda`,
    planetIds: [outside.id, inside.id],
    houseNumbers: timeUnknown ? [] : [outside.house, inside.house],
  };
}

/** The person's own rare traits, rarest first, each from a different family. Never empty. */
export function findChartSurprises(
  dossier: Pick<FortuneDossier, 'westernChart' | 'isTimeApproximate'>,
  limit = 4
): ChartSurprise[] {
  const table = TRAIT_FREQUENCY[dossier.isTimeApproximate ? 'timeUnknown' : 'timeKnown'];
  const families = new Set<string>();
  const rare = detectChartTraits(dossier.westernChart, dossier.isTimeApproximate)
    // A key that never turned up is rarer than the sample can show, so it counts as one hit.
    .map((t) => ({ ...t, percent: Math.max(table[t.key] ?? 0, 100 / TRAIT_FREQUENCY.births) }))
    .sort((a, b) => a.percent - b.percent)
    .filter((t) => !families.has(t.family) && families.add(t.family))
    .slice(0, limit);
  return rare.length < Math.min(2, limit)
    ? [...rare, describeMix(dossier.westernChart, dossier.isTimeApproximate)]
    : rare;
}

/** "yaklaşık 40 kişide 1" reads better than a small percentage. */
export function describeRarity(percent: number): string {
  if (percent <= 100 / TRAIT_FREQUENCY.births) {
    return `rastgele ${TRAIT_FREQUENCY.births.toLocaleString('tr-TR')} doğumda en çok bir kez`;
  }
  return `yaklaşık ${Math.round(100 / percent).toLocaleString('tr-TR')} kişide 1`;
}
