import type { BirthInput, FortuneDossier } from '../../types';
import {
  DAY_MASTER_GUIDE, HOUR_USE, MANSION_GUIDE, MAYA_DAYS, NAKSHATRA_GUIDE, PHASE_MEANING, RELATION_GUIDE, TARA_GUIDE, YEAR_BOND_GUIDE,
} from '../../data/schoolGuides';
import { NAKSHATRAS, ZODIAC_SIGNS } from '../astronomyEngine';
import { HOUSE_AREA } from '../personalSignalEngine';
import type { SystemToday } from '../systemInsightEngine';
import { BRANCHES, STEMS, animalBond, buildBazi, hanzi, pillarTr, relationOf } from './baziEngine';
import { buildJyotish } from './jyotishReport';
import { buildMaya } from './mayaEngine';
import { clockTr, dayTr, untilTr } from './moment';
import { buildNucum } from './nucumEngine';
import { LORDS, type LifePeriod, type LordId } from './periodLords';

/** Turns the calculated reports into what the screen shows and what the AI is told. */

export type SchoolId = 'vedic' | 'chinese' | 'maya' | 'nucum';
export const SCHOOL_IDS: SchoolId[] = ['vedic', 'chinese', 'maya', 'nucum'];

export interface SchoolFact {
  term: string;
  value?: string | number;
  text: string;
  color?: string;
}

export interface SchoolReading {
  /** The result in a few words, and the one sentence worth knowing. */
  result: string;
  line: string;
  today: SystemToday | null;
  sections: { title: string; facts: SchoolFact[] }[];
  /** What could not be told, and why. */
  notes: string[];
  steps: string[];
  ai: string;
}

export interface SchoolReports {
  jyotish: ReturnType<typeof buildJyotish>;
  bazi: ReturnType<typeof buildBazi>;
  maya: ReturnType<typeof buildMaya>;
  nucum: ReturnType<typeof buildNucum>;
}

const GOOD = '#6EE7B7';
const HARD = '#FDA4AF';

const capital = (s: string) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);
const either = (names: string[]) => names.join(' ya da ');
const starName = (i: number) => NAKSHATRAS[i].name;
const signName = (i: number) => ZODIAC_SIGNS[i].nameTr;

export function buildSchoolReports(input: BirthInput, dossier: FortuneDossier, now = new Date()): SchoolReports {
  const unknown = dossier.isTimeApproximate;
  return {
    jyotish: buildJyotish(input, dossier.vedicChart, unknown, now),
    bazi: buildBazi(input, unknown, now),
    maya: buildMaya(input, now),
    nucum: buildNucum(input, dossier.westernChart, unknown, now),
  };
}

function readVedic({ jyotish: r }: SchoolReports, input: BirthInput, dossier: FortuneDossier, now: Date): SchoolReading {
  const place = input.location;
  const span = (p: LifePeriod) => `${dayTr(p.start, place, true)} – ${dayTr(p.end, place, true)}`;
  const star = r.stars.length === 1 ? NAKSHATRA_GUIDE[r.stars[0]] : null;
  const moon = either(r.moonSigns.map(signName));
  const western = dossier.moonSignTr;
  const sections: SchoolReading['sections'] = [{
    title: 'Doğduğun yıldız',
    facts: [
      {
        term: 'Ay yıldızın',
        value: either(r.stars.map(starName)),
        text: star
          ? `Simgesi ${star.symbol}, koruyucusu ${star.deity}. ${star.trait}`
          : 'O gün Ay yıldız değiştirdi. Hangisi olduğunu doğum saatin belirler.',
      },
      {
        term: 'Hint haritasında Ay burcun',
        value: moon,
        text: r.moonSigns.length === 1 && moon !== western && !dossier.isTimeApproximate
          ? `Batı haritanda ${western} çıkar. Fark yanlışlık değil: Hint sistemi burçları yıldızlara göre, Batı sistemi mevsimlere göre ölçer.`
          : 'Hint sistemi burçları yıldızlara göre ölçer, Batı sistemi mevsimlere göre.',
      },
      ...(r.lagnaSign === null ? [] : [{
        term: 'Hint haritasında yükselenin', value: signName(r.lagnaSign), text: 'Evler bu burçtan sayılır ve dönemlerin hangi alanda yaşandığını gösterir.',
      }]),
    ],
  }];

  if (r.dasha) {
    const { current, sub, next, house, subHouse } = r.dasha;
    sections.push({
      title: 'Şu an kimin dönemindesin?',
      facts: [
        {
          term: 'Ana dönem', value: LORDS[current.lord].nameTr,
          text: `${span(current)}. Konusu ${LORDS[current.lord].theme}. Sende en çok ${HOUSE_AREA[house]} alanında yaşanır. ${LORDS[current.lord].advice}`,
        },
        {
          term: 'İçindeki alt dönem', value: LORDS[sub.lord].nameTr,
          text: sub.lord === current.lord
            ? `${span(sub)}. Ana dönemle aynı gezegen, bu yüzden konusu şimdi en belirgin hâlinde.`
            : `${span(sub)}. Şimdiki havayı bu verir: ${LORDS[sub.lord].theme}. Alanı ${HOUSE_AREA[subHouse]}.`,
        },
        ...(next ? [{ term: 'Sıradaki ana dönem', value: LORDS[next.lord].nameTr, text: `${dayTr(next.start, place, true)} günü başlar. Konusu ${LORDS[next.lord].theme}.` }] : []),
      ],
    });
  }
  if (r.saturn) {
    const { isNow, start, end } = r.saturn;
    sections.push({
      title: 'Satürn sınavın',
      facts: [{
        term: 'Sade Sati, yedi buçuk yıl', value: isNow ? 'Şu an içindesin' : 'Şu an yok', color: isNow ? HARD : GOOD,
        text: isNow
          ? `${dayTr(start, place, true)} günü başladı, ${dayTr(end, place, true)} günü biter. Satürn Ay burcunun çevresinden geçiyor. Yükünü azalt, uzun vadeli olanı kur.`
          : `Satürn’ün Ay burcunun çevresinden geçtiği sınav dönemi. Seninki ${dayTr(start, place, true)} ile ${dayTr(end, place, true)} arasında.`,
      }],
    });
  }

  const tara = r.tara && TARA_GUIDE[r.tara.count - 1];
  const lead = r.dasha && `${LORDS[r.dasha.current.lord].nameTr} döneminin ${LORDS[r.dasha.sub.lord].nameTr} bölümü`;
  return {
    result: `${either(r.stars.map(starName))} yıldızı`,
    line: star ? star.trait : 'Ay o gün yıldız değiştirdi; doğum saatin hangisi olduğunu belirler.',
    today: tara && r.tara ? {
      text: tara.text,
      basis: `Ay ${untilTr(r.tara.end, now, place)} saatine kadar ${starName(r.tara.star)} yıldızında. Senin yıldızından sayınca ${r.tara.count}. sıra: ${tara.name}.`,
    } : null,
    sections,
    notes: dossier.isTimeApproximate ? ['Doğum saatin bilinmediği için dönemlerin ve yükselenin hesaplanmadı. Birkaç saatlik fark dönem tarihlerini yıllarca kaydırır.'] : [],
    steps: [
      `Gökyüzündeki yerler ${dossier.vedicChart.ayanamsaLabel} ölçüsüyle ${dossier.vedicChart.ayanamsaDeg.toFixed(2).replace('.', ',')}° geri alındı.`,
      `Ay ${either(r.stars.map(starName))} yıldızında${r.pada ? `, ${r.pada}. çeyrekte` : ''}. Yıldızın yöneticisi ilk dönemi başlatır.`,
      ...(r.dasha ? ['Dönemler Vimshottari sırasıyla ilerler ve toplam 120 yıl eder: Ketu 7, Venüs 20, Güneş 6, Ay 10, Mars 7, Rahu 18, Jüpiter 16, Satürn 19, Merkür 17.'] : []),
      'Sade Sati, Satürn’ün Ay burcundan bir önceki, aynı ve bir sonraki burçtan geçtiği süredir. Kısa geri dönüşler aynı döneme sayıldı.',
    ],
    ai: [
      `Vedik: Ay yıldızı ${either(r.stars.map(starName))}${star ? ` (simge ${star.symbol})` : ' (doğum saati bilinmediği için kesin değil)'}, yıldızsal Ay burcu ${moon}`,
      r.dasha && `${lead}; ana dönem ${span(r.dasha.current)}, alan ${HOUSE_AREA[r.dasha.house]}; alt dönem ${span(r.dasha.sub)}, alan ${HOUSE_AREA[r.dasha.subHouse]}`,
      r.saturn && `Sade Sati ${r.saturn.isNow ? 'sürüyor' : 'şu an yok'}: ${dayTr(r.saturn.start, place, true)} – ${dayTr(r.saturn.end, place, true)}`,
      dossier.isTimeApproximate && 'dönemler doğum saati olmadan hesaplanamadı, tahmin yürütme',
    ].filter(Boolean).join('. '),
  };
}

function readChinese({ bazi: r }: SchoolReports, input: BirthInput, now: Date): SchoolReading {
  const place = input.location;
  const master = `${r.dayMaster.yang ? 'Yang' : 'Yin'} ${r.dayMaster.phase}`;
  const guide = DAY_MASTER_GUIDE[r.day.stem];
  const animal = BRANCHES[r.year.branch].animal;
  const relation = RELATION_GUIDE[relationOf(STEMS[r.now.day.stem].phase, r.dayMaster.phase)];
  const clash = animalBond(r.now.day.branch, r.day.branch) === 'clash';
  const ranked = Object.entries(r.phaseCounts).sort((a, b) => b[1] - a[1]);
  const most = ranked.filter(([, n]) => n === ranked[0][1]).map(([p]) => p);
  const pillars = [r.year, r.month, r.day, ...(r.hour ? [r.hour] : [])];
  const bondYear = (branch: number) => YEAR_BOND_GUIDE[animalBond(branch, r.year.branch)];
  const starts = dayTr(r.now.nextYearStarts, place, true);
  return {
    result: `${master}, ${animal} yılı`,
    line: guide.text,
    today: {
      text: `${relation.text}${clash ? ' Günün hayvanı doğum gününün hayvanına karşı; tartışmayı büyütme.' : ''}`,
      basis: `Bugün ${pillarTr(r.now.day)} günü. ${STEMS[r.now.day.stem].phase}, ${relation.how}${STEMS[r.now.day.stem].phase === r.dayMaster.phase ? '' : ` (${r.dayMaster.phase})`}.`,
    },
    sections: [
      {
        title: 'Sen hangi unsursun?',
        facts: [
          { term: 'Öz unsurun', value: master, text: `Simgesi ${guide.image}. ${guide.text}` },
          { term: 'Yıl hayvanın', value: pillarTr(r.year), text: 'Çevrenin seni nasıl gördüğünü anlatır. Asıl seni gün sütunun, yani öz unsurun gösterir.' },
          {
            term: 'En çok olan', value: most.join(', '), text: `Haritanda en çok ${most.map((p) => `${PHASE_MEANING[p]}`).join(', ')} var. Zorlanınca ilk buna yaslanırsın.`,
          },
          r.missing.length
            ? { term: 'Hiç olmayan', value: r.missing.join(', '), text: `${capital(r.missing.map((p) => PHASE_MEANING[p]).join(', '))} kendiliğinden gelmez. ${r.hour ? 'Bunu bilen insanlarla çalışmak dengeni kurar.' : 'Doğum saatin eklenirse bu unsur ortaya çıkabilir.'}` }
            : { term: 'Eksik unsur', value: 'Yok', text: 'Beş unsurun beşi de var. Farklı ortamlara uyman kolaylaşır.' },
        ],
      },
      {
        title: 'Yıllar sana nasıl davranır?',
        facts: [
          { term: `${dayTr(r.now.nextYearStarts, place)} gününe kadar`, value: pillarTr(r.now.year), text: bondYear(r.now.year.branch) },
          { term: `${starts} sonrası`, value: pillarTr(r.now.nextYear), text: bondYear(r.now.nextYear.branch) },
        ],
      },
    ],
    notes: [
      ...r.notes,
      ...(r.hour ? [] : ['Doğum saatin bilinmediği için saat sütunu boş bırakıldı. Gece yarısına yakın doğduysan gün sütunu da değişebilir.']),
    ],
    steps: [
      `Sütunların: yıl ${hanzi(r.year)} ${pillarTr(r.year)}, ay ${hanzi(r.month)} ${pillarTr(r.month)}, gün ${hanzi(r.day)} ${pillarTr(r.day)}${r.hour ? `, saat ${hanzi(r.hour)} ${pillarTr(r.hour)}` : ''}.`,
      'Yıl, Güneş 315 dereceye geldiğinde (şubat başı) değişir. Aylar da Güneş’in yerine göre değişir.',
      ...(r.solarClock ? [
        `Saat sütunu güneş saatine göredir. Doğduğun yerde güneş saati ${r.solarClock} idi.${r.clockWouldDiffer ? ' Duvar saatini kullanan hesaplayıcılarda bu sütun farklı çıkar.' : ''}`,
      ] : []),
      `Görünen ${pillars.length * 2} işaretin unsurları sayıldı: ${Object.entries(r.phaseCounts).map(([p, n]) => `${p} ${n}`).join(', ')}. Dalların içindeki gizli unsurlar sayılmadı.`,
      'On yıllık şans dönemleri cinsiyete göre ileri ya da geri sayılır. Uygulama cinsiyet sormadığı için gösterilmez.',
    ],
    ai: `Çin (BaZi): öz unsur ${master} (${guide.image}), sütunlar ${pillars.map(pillarTr).join(' / ')}${r.hour ? '' : ' (saat bilinmiyor)'}, eksik unsur ${r.missing.join(', ') || 'yok'}. İçinde bulunulan yıl ${pillarTr(r.now.year)}: ${bondYear(r.now.year.branch)} ${starts} günü ${pillarTr(r.now.nextYear)} yılı başlar: ${bondYear(r.now.nextYear.branch)}`,
  };
}

function readMaya({ maya: r }: SchoolReports, input: BirthInput): SchoolReading {
  const birth = MAYA_DAYS[r.birth.sign];
  const today = MAYA_DAYS[r.today.sign];
  const pace = r.birth.number <= 4 ? 'Küçük sayı yumuşak bir güç sayılır: az ama sürekli.'
    : r.birth.number >= 10 ? 'Büyük sayı yoğun bir güç sayılır: etkisi hemen hissedilir, dengesi zaman ister.'
      : 'Ortadaki sayılar dengeli sayılır: ne çok yumuşak ne çok sert.';
  const back = r.daysToReturn === 0 ? 'Bugün' : dayTr(r.nextReturn, input.location, true);
  const own = r.today.sign === r.birth.sign;
  const opener = MAYA_DAYS[r.birth.trecena];
  return {
    result: `${r.birth.number} ${birth.name} (${birth.image})`,
    line: birth.person,
    today: {
      text: `${own ? 'Bugün senin işaretinin günü. ' : ''}${capital(today.use)} için uygun sayılan bir gün.`,
      basis: `260 günlük takvimde bugün ${r.today.number} ${today.name}, simgesi ${today.image}.`,
    },
    sections: [
      {
        title: 'Doğduğun gün',
        facts: [
          { term: 'Gün işaretin', value: birth.name, text: `Simgesi ${birth.image}. Bugünkü K’iche’ Mayaları ona ${birth.kiche} der. ${birth.person}` },
          { term: 'Sayın', value: r.birth.number, text: pace },
          { term: 'On üç günlük dönemin', value: `1 ${opener.name}`, text: `Doğduğun dönemi bu işaret açtı. Arka plandaki konun: ${opener.use}.` },
        ],
      },
      {
        title: '260 günlük doğum günün',
        facts: [{
          term: 'Aynı sayı, aynı işaret', value: back,
          text: 'Bu takvimde yaşını 260 günde bir alırsın. O günü yeni bir niyet koymak için kullan.',
        }],
      },
    ],
    notes: [],
    steps: [
      `Doğum günün uzun sayımda ${r.birth.longCount}, 365 günlük takvimde ${r.birth.haab}.`,
      'Gün, arkeologların en çok kullandığı eşlemeyle (GMT, 584283) sayıldı. Bugünkü Guatemala takvim tutucularının sayımı da buna uyar.',
      `On üç sayı ve yirmi işaret birlikte döner. Senin günün 260 günün ${r.birth.position}. günü.`,
      'Bu sayım, internette “13 Ay Takvimi” diye geçen 1990’ların Dreamspell sisteminden farklıdır; orada başka bir işaret çıkabilir.',
    ],
    ai: `Maya: doğum günü ${r.birth.number} ${birth.name} (${birth.kiche}, ${birth.image}), bugün ${r.today.number} ${today.name}. 260 günlük doğum günü: ${back}`,
  };
}

function readNucum({ nucum: r }: SchoolReports, input: BirthInput, dossier: FortuneDossier, now: Date): SchoolReading {
  const place = input.location;
  const fir = r.firdaria;
  const span = (p: LifePeriod) => `${dayTr(p.start, place, true)} – ${dayTr(p.end, place, true)}`;
  const areaOf = (lord: LordId) => HOUSE_AREA[dossier.westernChart.planets.find((p) => p.id === lord)!.house];
  const mansion = MANSION_GUIDE[r.todayMansion.index];
  const own = r.birthMansions.map((i) => MANSION_GUIDE[i]);
  // Hours of the night are no use for a visit or a signature, so the next one in daylight is named.
  const nextHour = (lord: LordId) => [...(r.hours ?? []), ...(r.hoursAfter ?? [])].find((h) => h.lord === lord && h.isDay && h.end > now);
  const hourFact = (lord: LordId, term: string): SchoolFact[] => {
    const h = nextHour(lord);
    return h ? [{ term, value: `${clockTr(h.start, place)} – ${clockTr(h.end, place)}`,
      text: `${dayTr(h.start, place) === dayTr(now, place) ? 'Bugün' : dayTr(h.start, place)}. ${capital(HOUR_USE[lord])} için seçilen saat.`, color: GOOD }] : [];
  };
  const hourFacts: SchoolFact[] = [
    ...(r.hourNow ? [{
      term: 'Şu anki saat', value: LORDS[r.hourNow.lord].nameTr,
      text: `${clockTr(r.hourNow.end, place)} saatine kadar. ${capital(HOUR_USE[r.hourNow.lord])} için uygun sayılır.`,
    }] : []),
    ...hourFact('jupiter', 'Sıradaki Jüpiter saati'),
    ...hourFact('venus', 'Sıradaki Venüs saati'),
  ];
  return {
    result: fir ? `${LORDS[fir.current.lord].nameTr} dönemi, ${own[0].name} menzili` : `${either(own.map((m) => m.name))} menzili`,
    line: fir
      ? `${dayTr(fir.current.end, place, true)} gününe kadar öne çıkan konu ${LORDS[fir.current.lord].theme}.`
      : `Doğduğunda Ay ${either(own.map((m) => m.image))} denen durakta duruyordu.`,
    today: {
      text: `${capital(mansion.good)} için uygun sayılır. Bugün uzak dur: ${mansion.avoid}.`,
      basis: `Ay ${untilTr(r.todayMansion.end, now, place)} saatine kadar ${mansion.name} menzilinde (${mansion.image}).`,
    },
    sections: [
      ...(fir ? [{
        title: 'Ömrün kimin elinde?',
        facts: [
          {
            term: 'Şimdiki dönemin', value: LORDS[fir.current.lord].nameTr,
            text: `${span(fir.current)}. Konusu ${LORDS[fir.current.lord].theme}. Haritanda en çok ${areaOf(fir.current.lord)} alanına düşer. ${LORDS[fir.current.lord].advice}`,
          },
          ...(fir.sub ? [{
            term: 'İçindeki pay', value: LORDS[fir.sub.lord].nameTr,
            text: fir.sub.lord === fir.current.lord
              ? `${span(fir.sub)}. Dönemin ilk payı, konusu şimdi en belirgin hâlinde.`
              : `${span(fir.sub)}. Bu aylarda ${LORDS[fir.sub.lord].theme} araya girer.`,
          }] : []),
          { term: 'Sonraki dönem', value: LORDS[fir.next.lord].nameTr, text: `${dayTr(fir.next.start, place, true)} günü başlar. Konusu ${LORDS[fir.next.lord].theme}.` },
        ],
      }] : []),
      ...(hourFacts.length ? [{ title: `Eşref saatin, ${place.city} için`, facts: hourFacts }] : []),
      {
        title: 'Doğduğun menzil',
        facts: [{
          term: 'Ay’ın durağı', value: either(own.map((m) => m.name)),
          text: r.nextOwnMansion
            ? `Anlamı ${own[0].image}. Ay buraya ayda bir döner. Sıradaki: ${dayTr(r.nextOwnMansion.start, place, true)} ${clockTr(r.nextOwnMansion.start, place)}, yaklaşık bir gün sürer.`
            : 'O gün Ay menzil değiştirdi. Hangisi olduğunu doğum saatin belirler.',
        }],
      },
    ],
    notes: [
      ...(fir ? [] : ['Doğum saatin bilinmediği için yaşam dönemlerin gösterilmedi. Gündüz ve gece doğanların sırası farklıdır.']),
      ...(fir?.nearHorizon ? ['Güneş doğarken ya da batarken doğmuşsun. Saatin birkaç dakika farklıysa dönem sıran da değişir.'] : []),
      ...(r.hours ? [] : ['Bu yerde bugün Güneş doğmuyor ya da batmıyor, bu yüzden gezegen saatleri hesaplanamadı.']),
    ],
    steps: [
      ...(fir ? [
        `${fir.isDay ? 'Gündüz' : 'Gece'} doğdun, bu yüzden sıra ${fir.isDay ? 'Güneş' : 'Ay'} ile başlar. Güneş 10, Venüs 8, Merkür 13, Ay 9, Satürn 11, Jüpiter 12, Mars 7, Ay Düğümleri 3 ve 2 yıl yönetir; toplam 75 yıl.`,
        'Düğümler sona kondu. Ebû Ma’şer ve Bîrûnî böyle yapar; Bonatti’yi izleyenler gece doğumlarında farklı sıralar.',
      ] : []),
      'Gökyüzü 28 eşit menzile bölündü, her biri 12° 51′. Menzillerin ne işe uygun sayıldığı eski kaynaklarda yer yer farklıdır; burada çelişmeyenler alındı.',
      ...(r.hours ? [`Gündüz ve gece on ikişer parçaya bölündü. ${place.city} için Güneş ${clockTr(r.hours[0].start, place)} doğdu, ${clockTr(r.hours[12].start, place)} battı.`] : []),
    ],
    ai: [
      fir && `Müneccim geleneği: firdaria dönemi ${LORDS[fir.current.lord].nameTr} (${span(fir.current)}), alan ${areaOf(fir.current.lord)}${fir.sub ? `, içindeki pay ${LORDS[fir.sub.lord].nameTr} (${span(fir.sub)})` : ''}`,
      `${fir ? 'B' : 'Müneccim geleneği: b'}ugün Ay ${mansion.name} menzilinde; uygun: ${mansion.good}; uzak dur: ${mansion.avoid}`,
      !fir && 'yaşam dönemleri doğum saati olmadan hesaplanamadı, tahmin yürütme',
    ].filter(Boolean).join('. '),
  };
}

export function readSchools(
  input: BirthInput,
  dossier: FortuneDossier,
  now = new Date(),
  reports = buildSchoolReports(input, dossier, now)
): Record<SchoolId, SchoolReading> {
  return {
    vedic: readVedic(reports, input, dossier, now),
    chinese: readChinese(reports, input, now),
    maya: readMaya(reports, input),
    nucum: readNucum(reports, input, dossier, now),
  };
}

/** The same question put to three traditions: which planet rules this time of life? */
export interface RulersNow {
  rows: { tradition: string; lord: string; until: Date }[];
  shared: string | null;
  text: string;
}

export function readRulersNow({ jyotish, nucum }: SchoolReports, dossier: FortuneDossier, input: BirthInput, now = new Date()): RulersNow | null {
  if (!jyotish.dasha || !nucum.firdaria) return null;
  const { profection } = dossier.hellenisticProfile;
  const [, m, d] = input.birthDate.split('-').map(Number);
  const birthday = new Date(now.getFullYear(), m - 1, d, 12);
  if (birthday <= now) birthday.setFullYear(birthday.getFullYear() + 1);
  const rows = [
    { tradition: 'Hint, ana dönem', lord: LORDS[jyotish.dasha.current.lord].nameTr, until: jyotish.dasha.current.end },
    { tradition: 'Müneccim, firdaria', lord: LORDS[nucum.firdaria.current.lord].nameTr, until: nucum.firdaria.current.end },
    { tradition: 'Helenistik, yılın yöneticisi', lord: profection.lordOfYearTr, until: birthday },
  ];
  const shared = rows.map((r) => r.lord).find((lord, i, all) => all.indexOf(lord) !== i) ?? null;
  const theme = shared && Object.values(LORDS).find((l) => l.nameTr === shared);
  return {
    rows,
    shared,
    text: theme
      ? `${rows.filter((r) => r.lord === shared).length} gelenek aynı gezegeni gösteriyor: ${shared}. Bu dönemin konusu ${theme.theme}. ${theme.advice}`
      : 'Üç gelenek üç ayrı gezegen gösteriyor. Tek bir büyük konu yok; her biri hayatının başka bir yanını anlatıyor.',
  };
}
