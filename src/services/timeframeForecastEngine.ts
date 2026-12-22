import { BirthInput, FortuneDossier, PersonalTransitAspect } from '../types';
import { computePersonalTransits, getCosmicWeatherForDate } from './dailyTransits';
import { buildNumerologyDossier } from './numerologyEngine';

export type TimeframeForecastId = 'today' | 'week' | 'month' | 'year';

export interface TimeframeForecast {
  id: TimeframeForecastId;
  label: string;
  dateRangeLabel: string;
  energyTone: 'akışkan' | 'dikkat' | 'dönüşüm' | 'fırsat';
  headline: string;
  everydayMeaning: string;
  opportunity: string;
  watchOut: string;
  luckyWindow: string;
  trackablePrediction: string;
  suggestedDaysAhead: number;
  askPrompt: string;
}

const HOUSE_LIFE_DOMAINS: Record<number, { topic: string; moneyOrLove: string }> = {
  1: { topic: 'dış görünüşün, özgüvenin ve tek başına alacağın kararlar', moneyOrLove: 'senin duruşun ve ilk izlenimin' },
  2: { topic: 'cebindeki para, maaşın, alacak verecek ve öz değerin', moneyOrLove: 'maddi kazanç ve harcama dengesi' },
  3: { topic: 'yakın çevren, kardeşlerin, kısa yolculuklar ve beklediğin mesajlar', moneyOrLove: 'kritik konuşmalar, imzalar ve haberler' },
  4: { topic: 'evin, ailen, yaşadığın yer ve iç huzurun', moneyOrLove: 'ev içi meseleler ve aile bağları' },
  5: { topic: 'aşk heyecanı, flört, yaratıcılık ve kalbini kıpırdatan işler', moneyOrLove: 'kalp atışı ve romantik çekim' },
  6: { topic: 'günlük iş temposu, çalışma ortamın, sağlığın ve yorucu angaryalar', moneyOrLove: 'iş düzenin ve beden sağlığın' },
  7: { topic: 'evlilik, ciddi ilişki, ortaklık ve karşı tarafın açık hamlesi', moneyOrLove: 'ikili ilişki ve yüzleşme' },
  8: { topic: 'ortak paralar, borçlar, gizli meseleler ve büyük ruhsal değişim', moneyOrLove: 'beklenmedik para veya derin bağlar' },
  9: { topic: 'uzak yollar, eğitim, hukuk ve ufkunu açan büyük kararlar', moneyOrLove: 'resmi işler, yolculuk ve yeni vizyon' },
  10: { topic: 'kariyerin, statün, patronlarla ilişkin ve toplum önündeki adın', moneyOrLove: 'terfi, itibar ve iş kapısı' },
  11: { topic: 'arkadaş grubun, sosyal çevren, büyük hayallerin ve destekçilerin', moneyOrLove: 'çevreden gelecek destek ve yeni hedefler' },
  12: { topic: 'perde arkası olaylar, rüyaların, gizli düşmanlıklar ve dinlenme ihtiyacı', moneyOrLove: 'arka planda dönenler ve iç sesin' },
};

function getEverydayTransitAction(aspect: PersonalTransitAspect): {
  support: string;
  risk: string;
} {
  const trPlanet = aspect.transitPlanetTr;
  const natPlanet = aspect.natalPlanetTr;

  const targetTopic =
    natPlanet === 'Venüs'
      ? 'aşk hayatında, sevgi görme beklentinde ve keyif harcamalarında'
      : natPlanet === 'Mars'
      ? 'öfkeni tutmakta, cesaretinde ve harekete geçme hızında'
      : natPlanet === 'Merkür'
      ? 'yazışmalarında, sözlerinde ve kafandaki hesaplarda'
      : natPlanet === 'Ay'
      ? 'duygusal tepkilerinde, uyku düzeninde ve ev huzurunda'
      : natPlanet === 'Jüpiter'
      ? 'şans, büyüme ve maddi beklentilerinde'
      : natPlanet === 'Satürn'
      ? 'sabır gerektiren sorumluluklarında ve otoriteyle ilişkinde'
      : 'temel kararlarında ve kendi özgüveninde';

  const triggerMood =
    trPlanet === 'Ay'
      ? 'anlık ruh halin ve iç sesin hızla değişiyor'
      : trPlanet === 'Merkür'
      ? 'beklenmedik bir telefon, mesaj veya dedikodu trafiği açılıyor'
      : trPlanet === 'Venüs'
      ? 'gönül işleri, ilgi görme ve para akışı hareketleniyor'
      : trPlanet === 'Mars'
      ? 'sabırsızlık, tartışma kıvılcımı veya ani bir hamle enerjisi yükseliyor'
      : trPlanet === 'Jüpiter'
      ? 'büyütücü bir fırsat ve cesaret rüzgarı esiyor'
      : trPlanet === 'Satürn'
      ? 'ciddi bir gerçekle yüzleşme ve gecikmeli ama kalıcı sınav çalışıyor'
      : 'beklenmedik bir dönemeç ve köklü karar kapısı aralanıyor';

  return {
    support: `Şu ara ${targetTopic} önün açılıyor; çünkü ${triggerMood}.`,
    risk: `Özellikle ${targetTopic} aceleci ya da kırıcı davranırsan pürüz çıkabilir.`,
  };
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

function formatShortTr(d: Date): string {
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
}

export function buildTimeframeForecasts(
  birthInput: BirthInput,
  dossier: FortuneDossier
): TimeframeForecast[] {
  const now = new Date();
  const { latitude, longitude, timezone } = birthInput.location;
  const numerology = buildNumerologyDossier(birthInput.name, birthInput.birthDate);

  // 1. TODAY
  const todayWeather = getCosmicWeatherForDate(now, latitude, longitude, timezone, birthInput.ayanamsa);
  const todayHits = computePersonalTransits(dossier.westernChart.planets, todayWeather.dailyTransits);
  const todayGood = todayHits.find((h) => h.nature === 'Uyumlu');
  const todayHard = todayHits.find((h) => h.nature === 'Zorlayıcı');
  const todayCore = todayGood || todayHard || todayHits[0];

  const todaySupport = todayGood
    ? getEverydayTransitAction(todayGood).support
    : `Bugün ${todayWeather.moonPhaseName.split('·')[0].trim()} enerjisi senin doğal ${dossier.dominantElement.toLowerCase()} mizacınla el sıkışıyor; yarım kalan bir konuşmayı toparlamak kolaylaşır.`;
  const todayWatch = todayHard
    ? getEverydayTransitAction(todayHard).risk
    : todayWeather.retrogradePlanets.length > 0
    ? 'Eski bir meseleyi kurcalayıp öfkeyle kesin söz vermemeye dikkat et; söylenen söz büyüyebilir.'
    : 'Gün içinde dikkatin dağılıp gereksiz harcama ya da yorgunluk üstüne binebilir; akşamı sakin tut.';

  const todayHeadline = todayHard && !todayGood
    ? 'Bugün Sözüne ve Sabrına Dikkat Etme Günü'
    : todayGood
    ? 'Bugün Beklediğin Bir Kapının Aralanma İhtimali Yüksek'
    : 'Bugün İç Sesini Dinleyip Küçük Pürüzleri Temizleme Günü';

  const todayForecast: TimeframeForecast = {
    id: 'today',
    label: 'Bugün',
    dateRangeLabel: todayWeather.currentDate,
    energyTone: todayHard && !todayGood ? 'dikkat' : todayGood ? 'fırsat' : 'akışkan',
    headline: todayHeadline,
    everydayMeaning: todayCore
      ? `${todaySupport} ${todayWeather.moonPhaseName.includes('Dolunay') ? 'Duyguların bugün normalden daha görünür ve taşmaya müsait.' : 'Küçük bir detay bugün büyük bir gerçeği ele verebilir.'}`
      : `Bugün ruh halin dışarıya olduğundan daha sakin görünse de kafanın içinde tarttığın bir konu netleşmek istiyor.`,
    opportunity: todaySupport,
    watchOut: todayWatch,
    luckyWindow: `En rahat saatler: ${todayWeather.muhurtas.abhijit} arası · Dikkat saatleri: ${todayWeather.muhurtas.rahuKalam}`,
    trackablePrediction:
      todayGood
        ? 'Bugün gün bitmeden aklındaki bir kişiden ya da işten olumlu, yumuşatıcı bir işaret veya mesaj alabilirsin.'
        : 'Bugün gün içinde küçük bir yanlış anlaşılma ya da sabır testi yaşayıp bunu sakince yönetmen gerekebilir.',
    suggestedDaysAhead: 1,
    askPrompt: `Bugünkü gerçek gökyüzüne göre (${todayWeather.currentDate}) gün bitmeden başıma ne gelebilir, kime veya hangi işime dikkat etmeliyim?`,
  };

  // 2. THIS WEEK (+1..+7 days)
  const weekSamples = [1, 2, 3, 4, 5, 6, 7].map((offset) => {
    const d = addDays(now, offset);
    const w = getCosmicWeatherForDate(d, latitude, longitude, timezone, birthInput.ayanamsa);
    const hits = computePersonalTransits(dossier.westernChart.planets, w.dailyTransits);
    const goodCount = hits.filter((h) => h.nature === 'Uyumlu').length;
    const hardCount = hits.filter((h) => h.nature === 'Zorlayıcı').length;
    return { d, w, hits, score: goodCount * 2 - hardCount };
  });

  const bestWeekDay = [...weekSamples].sort((a, b) => b.score - a.score)[0];
  const tenseWeekDay = [...weekSamples].sort((a, b) => a.score - b.score)[0];
  const weekEnd = addDays(now, 7);

  const bestWeekHit = bestWeekDay.hits.find((h) => h.nature === 'Uyumlu') || bestWeekDay.hits[0];
  const tenseWeekHit = tenseWeekDay.hits.find((h) => h.nature === 'Zorlayıcı') || tenseWeekDay.hits[0];

  const weekForecast: TimeframeForecast = {
    id: 'week',
    label: 'Bu Hafta',
    dateRangeLabel: `${formatShortTr(now)} – ${formatShortTr(weekEnd)}`,
    energyTone: bestWeekDay.score >= 1 ? 'fırsat' : 'dönüşüm',
    headline: `${formatShortTr(bestWeekDay.d)} Civarı Haftanın Kırılma Anı`,
    everydayMeaning: `Önümüzdeki 7 günde tempo sabit kalmıyor: ${formatShortTr(tenseWeekDay.d)} günü sabrın ve sinirlerin biraz gerilebilir, ama ${formatShortTr(bestWeekDay.d)} civarında beklediğin bir konuşma ya da iş akışı hızla lehinize dönmeye başlıyor.`,
    opportunity: bestWeekHit
      ? `${formatShortTr(bestWeekDay.d)} günü en şanslı penceren: ${getEverydayTransitAction(bestWeekHit).support}`
      : `${formatShortTr(bestWeekDay.d)} günü bekleyen bir telefon, teklif veya barışma hamlesi için en uygun gün.`,
    watchOut: tenseWeekHit
      ? `${formatShortTr(tenseWeekDay.d)} civarı riskli: ${getEverydayTransitAction(tenseWeekHit).risk}`
      : `${formatShortTr(tenseWeekDay.d)} günü gereksiz alınganlık ve sert mesajlardan uzak dur.`,
    luckyWindow: `Haftanın en açık günü: ${formatShortTr(bestWeekDay.d)} · Kritik gün: ${formatShortTr(tenseWeekDay.d)}`,
    trackablePrediction: `Bu hafta bitmeden (${formatShortTr(weekEnd)} tarihine kadar) ertelenmiş bir konuşma netleşecek ya da iş/para tarafında beklediğin somut bir haber gelecek.`,
    suggestedDaysAhead: 7,
    askPrompt: `Önümüzdeki 7 gün içinde (${formatShortTr(now)} - ${formatShortTr(weekEnd)}) aşk, para ve iş tarafında başıma tam olarak ne geleceğini gün vererek açıkça söyle.`,
  };

  // 3. THIS MONTH (+10, +18, +26, +30 days)
  const monthSamples = [10, 18, 25, 30].map((offset) => {
    const d = addDays(now, offset);
    const w = getCosmicWeatherForDate(d, latitude, longitude, timezone, birthInput.ayanamsa);
    const hits = computePersonalTransits(dossier.westernChart.planets, w.dailyTransits);
    const goodCount = hits.filter((h) => h.nature === 'Uyumlu').length;
    const hardCount = hits.filter((h) => h.nature === 'Zorlayıcı').length;
    return { d, w, hits, score: goodCount * 2 - hardCount };
  });

  const bestMonthPeak = [...monthSamples].sort((a, b) => b.score - a.score)[0];
  const hardMonthPeak = [...monthSamples].sort((a, b) => a.score - b.score)[0];
  const monthEnd = addDays(now, 30);

  const monthHouseNum = dossier.hellenisticProfile.profection.profectedHouse || 1;
  const monthHouseDomain = HOUSE_LIFE_DOMAINS[monthHouseNum] || HOUSE_LIFE_DOMAINS[10];

  const monthForecast: TimeframeForecast = {
    id: 'month',
    label: 'Bu Ay',
    dateRangeLabel: `Önümüzdeki 30 Gün (${formatShortTr(monthEnd)}’a kadar)`,
    energyTone: hardMonthPeak.score < -1 ? 'dönüşüm' : 'akışkan',
    headline: 'Eski Bir Düğüm Çözülüyor, Önün Açılıyor',
    everydayMeaning: `Önümüzdeki 30 gün boyunca hayatında en çok "${monthHouseDomain.topic}" alanı hareketlenecek. İç dünyanda bir süredir sessizce taşıdığın kararsızlık, ${formatShortTr(bestMonthPeak.d)} civarında artık saklanamayacak kadar net bir karara dönüşüyor.`,
    opportunity: `Ayın ortasından sonra ${monthHouseDomain.moneyOrLove} konusunda eline somut bir fırsat geçiyor. Özellikle ${formatShortTr(bestMonthPeak.d)} civarında atacağın cesur adım karşılık bulur.`,
    watchOut: `${formatShortTr(hardMonthPeak.d)} civarında geçmişten yarım kalmış bir konu ya da güven testi tekrar önüne düşebilir. Eski hatalara geri dönme tuzağına düşme.`,
    luckyWindow: `Ayın zirve günleri: ${formatShortTr(bestMonthPeak.d)} civarı · Dikkat eşiği: ${formatShortTr(hardMonthPeak.d)}`,
    trackablePrediction: `Önümüzdeki 30 gün içinde (${formatShortTr(monthEnd)} tarihine kadar) ${monthHouseDomain.moneyOrLove} alanında net bir karar verip uzun süren bir belirsizliği bitireceksin.`,
    suggestedDaysAhead: 30,
    askPrompt: `Bu ay bitmeden önümüzdeki 30 günde beni bekleyen en büyük fırsat ve başıma dert açabilecek tuzak ne? Dürüstçe anlat.`,
  };

  // 4. THIS YEAR (Profection Life Domain + Saturn Exam + Numerology Personal Year)
  const yearHouseNum = dossier.hellenisticProfile.profection.profectedHouse || 1;
  const yearDomain = HOUSE_LIFE_DOMAINS[yearHouseNum] || HOUSE_LIFE_DOMAINS[10];
  const saturnDomain = HOUSE_LIFE_DOMAINS[dossier.karmicProfile.saturnHouse] || HOUSE_LIFE_DOMAINS[10];
  const fragileArea = dossier.houseStrengths.find((h) => h.band === 'Kırılgan');
  const yearEnd = addDays(now, 180);

  const yearForecast: TimeframeForecast = {
    id: 'year',
    label: 'Bu Yıl',
    dateRangeLabel: `${now.getFullYear()} Yılı Ana Kader Rotası`,
    energyTone: numerology.currentCycleNature === 'sınavvedüzen' || numerology.currentCycleNature === 'değişimfırtınası' ? 'dönüşüm' : 'fırsat',
    headline: 'Hayatının Ana Sahnesi Değişiyor',
    everydayMeaning: `${numerology.currentPersonalYearStory} Bu yıl kaderin tüm ışığı "${yearDomain.topic}" üzerine düşüyor. Küçük oyalanmaları bırakıp seni gerçekten büyütecek hamleleri yapman bekleniyor.`,
    opportunity: `Bu yıl en büyük kazancın ${yearDomain.moneyOrLove} tarafından gelecek. Kendi çizginden şaşmazsan yılın ikinci yarısında hem itibarın hem elin güçlenir.`,
    watchOut: `${numerology.numerologyShadowWarning} Ayrıca "${saturnDomain.topic}" alanında yarım yamalak yapılan hiçbir işi hayat bu yıl kabul etmeyecek.${fragileArea ? ` Özellikle ${fragileArea.domainTitle.toLowerCase()} konusunda sınırlarını net çizmelisin.` : ''}`,
    luckyWindow: `Yılın ödül kapısı: Emek verdiğin ve ertelemediğin işlerde kalıcı yükseliş · İlk büyük kontrol noktası: ${formatShortTr(yearEnd)}`,
    trackablePrediction: `Bu yıl içinde "${yearDomain.moneyOrLove}" konusunda hayat düzenini değiştiren büyük bir adım atacak ve sana yük olan bir alışkanlığı/bağı geride bırakacaksın.`,
    suggestedDaysAhead: 90,
    askPrompt: `${now.getFullYear()} yılı boyunca başıma gelecek en büyük kırılma, büyük şans kapısı ve asla yapmamam gereken hata nedir?`,
  };

  return [todayForecast, weekForecast, monthForecast, yearForecast];
}
