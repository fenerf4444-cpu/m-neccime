import {
  AspectData,
  AstrologicalChapterFact,
  BirthInput,
  FortuneDossier,
  HouseStrengthInsight,
  KarmicProfile,
  PlanetPosition,
  SynastryResult,
  VedicChartResult,
  VimshottariPeriod,
  WesternChartResult,
  ZodiacSignId,
} from '../types';
import { generateWesternChart } from './astronomyEngine';
import { generateVedicChart } from './vedicEngine';
import { computePersonalTransits, getCosmicWeatherForDate } from './dailyTransits';
import { computeSynastryResult } from './synastryEngine';
import { buildNumerologyDossier } from './numerologyEngine';
import {
  buildHellenisticProfile,
  computeLiveMysticSky,
} from './hellenisticEngine';
import { buildStelliumSynthesis } from './stelliumEngine';
import { buildHumanDesignDossier } from './humanDesignEngine';
import { calculateEbced } from './ebcedEngine';
import { buildEnneagramDossier } from './enneagramEngine';
import { buildPersonalSignals } from './personalSignalEngine';
import { buildPersonalChapters } from './personalChapterEngine';

const DASHA_NARRATIVE: Record<
  string,
  {
    tone: string;
    presentStory: string;
  }
> = {
  Sun: {
    tone: 'Güneş’in taç giydiren, görünür kılan ve gururu sınayan ışığı',
    presentStory:
      'Şu sıralar hayat sahnesinde spot ışıkları üzerine çevrili; sözünün ağırlığı artıyor ama egonu yumuşatıp bilgelikle parladığın anlarda kapılar kendiliğinden açılıyor.',
  },
  Moon: {
    tone: 'Ay’ın duyguları kabartan, yuvayı ve iç sesi büyüten gelgiti',
    presentStory:
      'Bugünlerde sezgilerin adeta bir radar gibi çalışıyor; bir odaya girdiğinde kimsenin söylemediğini bile kalbinde hissediyorsun.',
  },
  Mars: {
    tone: 'Mars’ın cesaret veren, bekleyen işleri kesip atan ateşi',
    presentStory:
      'Şimdi damarlarında hızlı bir hareket enerjisi dolaşıyor; beklemekten sıkıldığın her konuda harekete geçmek üzeresin.',
  },
  Mercury: {
    tone: 'Merkür’ün zihni açan, haber ve anlaşma getiren rüzgarı',
    presentStory:
      'Şu an zihnin çok kıvrak; bir telefon, beklenen bir mesaj veya akıllıca kurduğun tek bir cümle taşları yerinden oynatabilir.',
  },
  Jupiter: {
    tone: 'Jüpiter’in koruyan, büyüten ve umudu yeşerten bereketi',
    presentStory:
      'Üzerinde koruyucu bir gökyüzü şemsiyesi var; niyetini temiz tuttuğun işlerde beklenmedik destekler seni buluyor.',
  },
  Venus: {
    tone: 'Venüs’ün kalbi yumuşatan, güzellik ve kısmet çeken büyüsü',
    presentStory:
      'Şimdi çekiciliğin ve zarafetin belirginleşiyor; keyif aldığın insanları ve güzel fırsatları mıknatıs gibi kendine çekiyorsun.',
  },
  Saturn: {
    tone: 'Satürn’ün sabırla sınayan ama kalıcı temel atan ağırbaşlı eli',
    presentStory:
      'Şu dönem gösterişten uzak, emek isteyen bir inşa süreci; bugün attığın sessiz ve dürüst adımlar yıllarca sarsılmayacak.',
  },
  Rahu: {
    tone: 'Rahu’nun alışılmışı kıran, büyük arzu ve sürpriz sıçrama rüzgarı',
    presentStory:
      'İçinde büyük bir açlık ve değişim isteği var; eski kalıplar sana dar geliyor, sıradışı ve cesur olana çekiliyorsun.',
  },
  Ketu: {
    tone: 'Ketu’nun fazlalıkları döken, sezgiyi keskinleştiren derin sessizliği',
    presentStory:
      'Bugünlerde yüzeysel kalabalıklar seni yoruyor; gereksiz maskeleri bırakıp özüne dönme ihtiyacındasın.',
  },
};

function houseRelative(targetSignIdx: number, baseSignIdx: number): number {
  return ((targetSignIdx - baseSignIdx + 12) % 12) + 1;
}

function findDashaAtDate(periods: VimshottariPeriod[], targetDate: Date): {
  mahaLord: string;
  mahaLordTr: string;
  bhuktiLord: string;
  bhuktiLordTr: string;
} {
  const iso = targetDate.toISOString().split('T')[0];
  for (const p of periods) {
    if (iso >= p.startDate && iso < p.endDate) {
      const sub = p.subPeriods.find((s) => iso >= s.startDate && iso < s.endDate) || p.subPeriods[0];
      return {
        mahaLord: p.lord,
        mahaLordTr: p.lordTr,
        bhuktiLord: sub?.bhuktiLord || p.lord,
        bhuktiLordTr: sub?.bhuktiLordTr || p.lordTr,
      };
    }
  }
  const active = periods.find((p) => p.isActive) || periods[0];
  const sub = active.subPeriods.find((s) => s.isActive) || active.subPeriods[0];
  return {
    mahaLord: active.lord,
    mahaLordTr: active.lordTr,
    bhuktiLord: sub?.bhuktiLord || active.lord,
    bhuktiLordTr: sub?.bhuktiLordTr || active.lordTr,
  };
}

const HOUSE_DOMAIN_TITLES: Record<number, string> = {
  1: 'Kimlik ve Dış Duruş Alanı',
  2: 'Para, Kazanç ve Özdeğer Alanı',
  3: 'İletişim, Kardeş ve Yakın Çevre Alanı',
  4: 'Yuva, Aile ve İç Huzur Alanı',
  5: 'Aşk, Tutku ve Yaratıcılık Alanı',
  6: 'Günlük İş, Sağlık ve Rakipler Alanı',
  7: 'Evlilik, Ortaklık ve Açık Karşılaşma Alanı',
  8: 'Kriz, Ortak Para, Borç ve Gizli Sırlar Alanı',
  9: 'Uzaklar, Hukuk, Eğitim ve İnanç Alanı',
  10: 'Kariyer, İtibar ve Otorite Alanı',
  11: 'Sosyal Çevre, Dostlar ve Büyük Hedefler Alanı',
  12: 'Bilinçaltı, Kayıplar, Gizli Düşmanlar ve Arınma Alanı',
};

function describeNatalAspectProjection(asp: AspectData, timeUnknown: boolean): string {
  const label = (p: PlanetPosition) =>
    timeUnknown ? p.nameTr : `${p.nameTr} (${HOUSE_DOMAIN_TITLES[p.house]})`;
  const pair = `${label(asp.planet1)} — ${label(asp.planet2)}`;

  if (asp.type === 'square') {
    return `SERT KARE İZDÜŞÜM [${pair}]: İki alan arasında sürekli sürtüşme, sabırsızlık, dış engeller ve kriz anlarında ani kopuş ya da çatışma üretir.`;
  }
  if (asp.type === 'opposition') {
    return `KARŞIT GERİLİM İZDÜŞÜMÜ [${pair}]: Karşındaki kişiler veya olaylarla iki uç arasında gidip gelme, güç çekişmesi ve yüzleşme yaratır.`;
  }
  if (asp.type === 'conjunction') {
    return `YOĞUN KAVUŞUM İZDÜŞÜMÜ [${pair}]: İki gezegen enerjisini tek noktaya yığar; gölgesi abartılıysa kriz, doğru yönetilirse büyük odak gücü verir.`;
  }
  if (asp.type === 'trine') {
    return `ÜÇGEN AKIŞ İZDÜŞÜMÜ [${pair}]: Bu iki yaşam alanı birbirini doğal ve zahmetsiz destekler, bazen aşırı rahatlığa bile itebilir.`;
  }
  return `SEKSTİL FIRSAT İZDÜŞÜMÜ [${pair}]: Doğru hamle yapıldığında iki alan arasında pratik çıkış kapısı açar.`;
}

function describeTransitFlavor(
  transitName: string,
  natalName: string,
  natalArea: string,
  nature: string
): string {
  if (nature === 'Uyumlu') {
    return `${transitName} enerjisi doğuştan gelen ${natalName}${natalArea} yönünle uyumlu akıyor; doğru adımlarda fırsat kapısı açılır.`;
  }
  if (nature === 'Zorlayıcı') {
    return `UYARI — ${transitName}, doğum haritandaki ${natalName}${natalArea} noktasına sert temas kuruyor; ertelenen pürüz, gerilim, kayıp riski veya sabır taşması çıkarabilir.`;
  }
  return `${transitName} tam da senin ${natalName}${natalArea} noktanın üzerinden geçiyor; bu konuda kaçınılmaz bir yüzleşme ve yeni döngü başlıyor.`;
}

function findPlanet(planets: PlanetPosition[], id: string): PlanetPosition | undefined {
  return planets.find((p) => p.id === id);
}

const SOUTH_NODE_SIGN_DEBT: Record<ZodiacSignId, string> = {
  aries: 'Geçmiş yaşam veya ruhsal hafızandan gelen sabırsız benmerkezcilik, tek başına savaşma inadı ve başkalarının sınırını hiçe sayma borcu taşıyorsun.',
  taurus: 'Aşırı konfor, maddi güvence takıntısı ve değişimden korkup çürümüş düzene saplanıp kalma borcu taşıyorsun.',
  gemini: 'Yüzeyde kalma, her şeye dağılıp hiçbirinde derinleşememe, dedikodu ve kararsızlık yüzünden güven kırma gölgesi taşıyorsun.',
  cancer: 'Aşırı duygusal bağımlılık, geçmişe saplanma, kurban rolüne sığınma ve ailenin yükünü sırtlanıp kendi ayakların üzerinde durmaktan kaçma borcu taşıyorsun.',
  leo: 'Alışılmış ego, alkış ve onay bağımlılığı, gurur uğruna gerçek sevgiyi veya uyumu feda etme karması taşıyorsun.',
  virgo: 'Kusursuzluk takıntısı, hem kendini hem çevreni acımasızca eleştirme, küçük ayrıntılarda boğulup büyük resme güvenememe borcu taşıyorsun.',
  libra: 'Başkalarının rızasını almak için kendi omurgandan vazgeçme, "hayır" diyememe, sahte uyum uğruna kendini feda etme veya toksik ortaklığa yapışma karması taşıyorsun.',
  scorpio: 'Kriz ve gizlilik bağımlılığı, güvensizlik, intikam/kontrol arzusu ve geçmişin karanlık şüphelerini bugüne taşıma borcu taşıyorsun.',
  sagittarius: 'Her şeyi bildiğine inanma, fanatizm, sorumluluktan kaçıp sürekli yeni ufuklara kaçma veya verdiğin sözü yarıda bırakma borcu taşıyorsun.',
  capricorn: 'Duyguları bastırıp her şeyi kontrolle ve statüyle ölçme, soğuk otorite kurma ve sevdiklerini iş/görev uğruna ihmal etme karması taşıyorsun.',
  aquarius: 'Kalbini kapatıp her şeye mesafeli entelektüel gözle bakma, aykırı görünmek uğruna gerçek yakınlıktan ve sıcaklıktan kaçma borcu taşıyorsun.',
  pisces: 'Gerçeklerden kaçış, sınır koyamama, yanlış kişileri kurtarmaya çalışıp kendini kurban etme ve hayal kırıklıklarına davetiye çıkarma karması taşıyorsun.',
};

const SOUTH_NODE_HOUSE_DEBT: Record<number, string> = {
  1: 'Benlik ve Duruş Alanında yerleştiği için tek taraflı davranıp partneri veya ortakları unutma eğilimin çok keskin; bu yaşamın sınavı "ben" kadar "biz" diyebilmek.',
  2: 'Kazanç ve Özdeğer Alanında olduğu için sahip olduklarını kaybetme korkusuyla sıkı tutunuyor veya değerini sadece maddi güçle ölçüyorsun; paylaşmayı öğrenmeden rahatlayamazsın.',
  3: 'Yakın Çevre ve İletişim Alanında durduğu için zihnin fazla gürültülü, yakınlarla bitmeyen sürtüşmeler ve söz yaraları üzerinden karma ödersin.',
  4: 'Yuva ve Kökler Alanında durduğu için aile geçmişinin yükü, ev içi gerilimler veya geçmişe aşırı bağlılık senin dış dünyada parlamanı frenliyor.',
  5: 'Aşk ve Gurur Alanında olduğu için kalp meselelerinde dramatik gurur, riskli hevesler veya karşılıksız ilgi bekleme alışkanlığı seni yoruyor.',
  6: 'İş, Sağlık ve Rakipler Alanında olduğu için sürekli başkalarına hizmet edip yorulma, kendini ihmal edip bedensel/sinirsel tükenişe sürüklenme borcun var.',
  7: 'Evlilik ve Ortaklık Alanında olduğu için tek başına ayakta durmaktan korkup yanlış kişilere tutunma veya eşlerin gölgesinde ezilme sınavın var.',
  8: 'Kriz ve Ortak Para Alanında durduğu için başkalarının kaynağına, borca veya gizli krizlere çekilme; acı ve kayıp yaşamadan değerini anlamama tuzağın var.',
  9: 'İnanç ve Uzaklar Alanında durduğu için katı doğrulara saplanıp gündelik gerçeği ve yakın çevrendeki sinyalleri küçümseme eğilimi taşırsın.',
  10: 'Kariyer ve İtibar Alanında olduğu için statü kaybı korkusuyla sürekli dışarıya güçlü görünmeye çalışıp özel hayatını ve iç huzurunu kurban etme riskin yüksek.',
  11: 'Sosyal Çevre ve Hedefler Alanında durduğu için kalabalıklara uyacağım diye kendi kalp sesini ve üretkenliğini bastırma borcun bulunuyor.',
  12: 'Bilinçaltı ve Gizli Düşmanlar Alanında olduğu için nedensiz suçluluk, uyku kaçıran iç korkular ve görünmez kayıplar üzerinden ağır bir arınma borcu taşıyorsun.',
};

const SATURN_SIGN_TEST: Record<ZodiacSignId, string> = {
  aries: 'Sabırsız öfkeni dizginlemeden ve aceleci kararlarının bedelini ödemeden olgunlaşmana izin vermez; yanlış hızda hareket ettiğin her işte duvara çarparsın.',
  taurus: 'Maddi güvenliğini sıfırdan ve alnının teriyle kurdurur; konfora yaslandığın an cüzdanını ve rahatını sarsarak seni gerçek üretime zorlar.',
  gemini: 'Boş konuşmayı ve kararsızlığı affetmez; söylediklerinin arkasında durmadığında iletişim kazaları ve yalnızlıkla terbiye eder.',
  cancer: 'Aile yükü, duygusal mesafe ve güven açlığı üzerinden sınar; başkalarından beklediğin şefkati önce kendi içinde inşa etmedikçe kalbin doymaz.',
  leo: 'Gurununu ve takdir beklentini kırarak seni sınar; alkış almadığın yerde bile dik durmayı öğrenene kadar ışığını geciktirir.',
  virgo: 'Aşırı kaygı, mükemmeliyetçilik ve beden sağlığı üzerinden zorlar; kusur aramayı bırakıp düzenli emeğe geçince önünü açar.',
  libra: 'Adaletsiz ilişkileri, sahte dengeleri ve "hayır" diyemediğin ortaklıkları sertçe bozar; gerçek omurgayı kurduğunda kalıcı bağ verir.',
  scorpio: 'Güven, ortak para, kıskançlık ve kaybetme korkularını en dibine kadar deşer; kontrol saplantını bırakana dek krizleri büyütür.',
  sagittarius: 'Kuru iyimserliği ve temelsiz vaatleri yıkar; gerçekçi plan ve ahlaki tutarlılık olmadan hiçbir yolculukta veya hukuki işte koruma vermez.',
  capricorn: 'Ağır sorumluluklar yükler ama hakkını verir; yalnızlık veya soğukluk pahasına da olsa sabreden kişiyi sonunda zirveye taşır.',
  aquarius: 'Kendi doğrularında aşırı inat edersen çevrenden koparır; bireysel özgürlüğü topluma yararlı somut bir düzene çevirmeni şart koşar.',
  pisces: 'Belirsizlik, kaçış ve hayal kırıklığı sisini yüzüne vurur; sınır koymayı öğrenmeyen ve gerçeklerden kaçan adımları acı tecrübeyle uyandırır.',
};

const SATURN_HOUSE_TEST: Record<number, string> = {
  1: 'Hayata geç ısınma, ağır omuz yükü ve kendine aşırı sert davranma sınavı verir; erken yaşta olgunlaşmak zorunda kalırsın.',
  2: 'Para biriktirmede engeller, aile içi maddi sorumluluk ve özdeğer eksikliğiyle sınar; emek vermeden gelen para elde durmaz.',
  3: 'İfade çekincesi, yakın çevreyle soğukluk ve kararlarında aşırı kuşku yaratır; her adımı iki kez düşünüp yazıya dökmelisin.',
  4: 'Ev ve aile içinde soğukluk, taşınma zorlukları veya erken sorumluluk yükler; huzuru kendi emeğinle kuracağın yuvada bulursun.',
  5: 'Aşkta mesafe, geç açılan kalp ve keyif alırken bile suçluluk hissetme sınavı verir; yüzeysel flörtler sana yaramaz.',
  6: 'Ağır iş yükü, nankörlük veya stres kaynaklı sağlık hassasiyetleriyle sınar; düzen ve sınır kurduğunda rakiplerini elersin.',
  7: 'Evlilikte gecikme, yaş veya olgunluk farkı ya da eş üzerinde aşırı ciddiyet/eleştiri yükü getirir; kolay ortaklık kurdurmaz.',
  8: 'Kriz anlarında yalnız kalma, borç/miras düğümleri ve derin güven korkularıyla sınar; gizli korkularla yüzleşen güçlenir.',
  9: 'Eğitim, uzaklar veya resmi işlerde gecikme çıkarır; kestirme yola saparsan pürüz büyür, dürüst emekle kalıcı statü gelir.',
  10: 'Kariyerde yavaş tırmanış, otorite figürleriyle sert çarpışma ve itibar sınavı verir; hata yaparsan affetmez ama hak edeni tahta oturtur.',
  11: 'Dost çevresini daraltır, kalabalıklarda bile yalnız hissettirir; sahte arkadaşları eleyip birkaç sağlam destek bırakır.',
  12: 'Gizli kaygılar, uyku/iç huzur sınavı ve perde arkası engeller çıkarır; ruhsal disiplin ve yalnızlıkla baş etmeyi öğretir.',
};

function buildKarmicProfile(
  western: WesternChartResult,
  vedic: VedicChartResult,
  timeUnknown: boolean
): KarmicProfile {
  const ketu = findPlanet(western.planets, 'ketu')!;
  const rahu = findPlanet(western.planets, 'rahu')!;
  const saturn = findPlanet(western.planets, 'saturn')!;

  const ketuSignDebt = SOUTH_NODE_SIGN_DEBT[ketu.tropicalSign.id];
  const ketuHouseDebt = timeUnknown ? '' : SOUTH_NODE_HOUSE_DEBT[ketu.house] || '';
  const inHouse = (house: number) => (timeUnknown ? '' : ` ve ${HOUSE_DOMAIN_TITLES[house]} içinde`);
  const ketuTightAspects = western.aspects
    .filter((a) => (a.planet1.id === 'ketu' || a.planet2.id === 'ketu') && a.orb <= 6)
    .slice(0, 2);

  const ketuAspectNote =
    ketuTightAspects.length > 0
      ? ` Üstelik Güney Ay Düğümüne temas eden ${ketuTightAspects
          .map((a) => {
            const other = a.planet1.id === 'ketu' ? a.planet2 : a.planet1;
            return `${other.nameTr} (${a.typeTr.split(' ')[0]})`;
          })
          .join(' ve ')} bağlantısı, geçmiş yaşam alışkanlıklarını bugün ilişkiler ve kararlar üzerinden tekrar tekrar önüne çıkarıyor.`
      : '';

  const pastLifeDebtNarrative = `${ketu.tropicalSign.nameTr} burcundaki Güney Ay Düğümün${timeUnknown ? '' : ` ${HOUSE_DOMAIN_TITLES[ketu.house]} içinde`} şunu anlatıyor: ${ketuSignDebt} ${ketuHouseDebt}${ketuAspectNote}`;

  const saturnSignExam = SATURN_SIGN_TEST[saturn.tropicalSign.id];
  const saturnHouseExam = timeUnknown ? '' : SATURN_HOUSE_TEST[saturn.house] || '';
  const saturnDignityText =
    saturn.dignity === 'Düşüş' || saturn.dignity === 'Zararlı'
      ? `Satürn haritanda ${saturn.dignity} konumda olduğu için bu sınav diğerlerinden daha sert ve kırıcı çalışabilir; otorite veya özgüven yarası kanayabilir.`
      : saturn.dignity === 'Yönetici' || saturn.dignity === 'Yücelim'
      ? `Satürn ${saturn.dignity} konumunda güçlü durduğu için sınavı ağır olsa da pes etmediğin takdirde seni sarsılmaz bir ustalığa taşır.`
      : 'Satürn nötr konumda, emeğin kadar karşılık veren gerçekçi bir terazi kuruyor.';

  const saturnRetroText = saturn.isRetrograde
    ? ' Doğumda geri harekette olan Satürn, dışarıya belli etmesen de içinde sürekli kendini suçlayan veya otoriteden yarım kalmış bir onay arayan ses yaratır.'
    : '';

  const saturnHardAspects = western.aspects
    .filter((a) => (a.planet1.id === 'saturn' || a.planet2.id === 'saturn') && a.nature === 'Zorlayıcı')
    .slice(0, 2);
  const saturnAspectText =
    saturnHardAspects.length > 0
      ? ` Satürn’ün ${saturnHardAspects
          .map((a) => {
            const other = a.planet1.id === 'saturn' ? a.planet2 : a.planet1;
            return `${other.nameTr} ile sert ${a.typeTr.split(' ')[0]} çatışması`;
          })
          .join(' ve ')} bu yaşamda cesaretinle korkularının sürekli çarpıştığını gösteriyor.`
      : '';

  const mainLifeExamNarrative = `Bu yaşamdaki ana öğretmenin Satürn, ${saturn.tropicalSign.nameTr} burcunda${inHouse(saturn.house)} bekliyor. ${saturnSignExam} ${saturnHouseExam} ${saturnDignityText}${saturnRetroText}${saturnAspectText}`;

  const soulCompassNarrative = `Çıkış kapın ise ${rahu.tropicalSign.nameTr} burcundaki Kuzey Ay Düğümünün işaret ettiği ${timeUnknown ? '' : `${HOUSE_DOMAIN_TITLES[rahu.house]} `}yönünde: konforlu eski kalıpları bırakıp korktuğun o yeni role cesurca adım attığında düğüm çözülecek.`;

  const karmicTraps: string[] = [
    `Geçmiş alışkanlık tuzağı (${ketu.tropicalSign.nameTr} Güney Düğümü): Sıkıştığın anda eski bildiğin yanlış reflekse dönüp kendini tekrar sabote etme riskin var.`,
    `Satürn sınav tuzağı (${timeUnknown ? saturn.tropicalSign.nameTr : HOUSE_DOMAIN_TITLES[saturn.house]}): Sabır isteyen bu alanda kestirme yol veya duygusal duvar örersen gecikme ve hayal kırıklığı büyür.`,
  ];

  if (timeUnknown) {
    // House based traps need a birth time.
  } else if (ketu.house === 7 || saturn.house === 7) {
    karmicTraps.push('İlişki karması: Yanlış kişiyi düzeltmeye çalışmak ya da soğuk mesafeyle kalbi kilitlemek seni yıllarca oyalayabilir.');
  } else if (ketu.house === 10 || saturn.house === 10) {
    karmicTraps.push('Statü/Otorite karması: Dışarıya güçlü görünme hırsı yüzünden özel hayatını ve ruh sağlığını yıpratma riski yüksek.');
  }

  const satVedicNote = !timeUnknown && vedic.doshas.some((d) => d.isPresent && !d.isCancelled)
    ? ' Vedik haritada aktif karma düğümleri de bu sorumluluğu derinleştiriyor.'
    : '';

  const promptSummary = `GEÇMİŞ YAŞAM KARMİK BORCU VE ANA YAŞAM SINAVI (GÜNEY AY DÜĞÜMÜ & SATÜRN):
- Geçmiş Yaşam Karmik Borcu (Güney Ay Düğümü): ${pastLifeDebtNarrative}
- Bu Yaşamdaki Ana Sınav (Satürn): ${mainLifeExamNarrative}${satVedicNote}
- Ruhsal Çıkış Pusulası (Kuzey Ay Düğümü): ${soulCompassNarrative}
- Tekrar Eden Karmik Tuzaklar: ${karmicTraps.join(' | ')}`;

  return {
    southNodeSignTr: ketu.tropicalSign.nameTr,
    southNodeHouse: ketu.house,
    southNodeHouseTitle: HOUSE_DOMAIN_TITLES[ketu.house] || 'Yaşam Alanı',
    southNodeNakshatra: ketu.nakshatraName,
    northNodeSignTr: rahu.tropicalSign.nameTr,
    northNodeHouse: rahu.house,
    northNodeHouseTitle: HOUSE_DOMAIN_TITLES[rahu.house] || 'Yaşam Alanı',
    saturnSignTr: saturn.tropicalSign.nameTr,
    saturnHouse: saturn.house,
    saturnHouseTitle: HOUSE_DOMAIN_TITLES[saturn.house] || 'Yaşam Alanı',
    saturnDignity: saturn.dignity,
    saturnIsRetrograde: saturn.isRetrograde,
    pastLifeDebtNarrative,
    mainLifeExamNarrative,
    soulCompassNarrative,
    karmicTraps,
    promptSummary,
  };
}

export function buildFortuneDossier(
  input: BirthInput,
  isTimeApproximate = Boolean(input.timeUnknown)
): FortuneDossier {
  const western = generateWesternChart(input);
  const vedic = generateVedicChart(input);

  const now = new Date();
  const weatherToday = getCosmicWeatherForDate(
    now,
    input.location.latitude,
    input.location.longitude,
    input.location.timezone,
    input.ayanamsa
  );

  const sunNatal = findPlanet(western.planets, 'sun')!;
  const moonNatal = findPlanet(western.planets, 'moon')!;
  const jupiterNatal = findPlanet(western.planets, 'jupiter')!;
  /** " (area)" suffix of a house, left out when the birth time is unknown. */
  const areaNote = (house: number) =>
    isTimeApproximate ? '' : ` (${HOUSE_DOMAIN_TITLES[house] || 'Yaşam Alanı'})`;
  const findNatalHouse = (planetNameTr: string) =>
    western.planets.find((p) => p.nameTr === planetNameTr)?.house || 1;

  const moonSidIdx = moonNatal.siderealSign.index;

  const dashaNow = findDashaAtDate(vedic.vimshottariDasa, now);

  // Shadbala strongest & most sensitive planet (qualitative only!)
  const sortedBala = [...vedic.shadbala].sort((a, b) => b.strengthPercentage - a.strengthPercentage);
  const sensitivePlanet = sortedBala[sortedBala.length - 1];

  // Active Yogas & Doshas
  const activeYogas = vedic.yogas.filter((y) => y.isPresent);
  const activeDoshas = vedic.doshas.filter((d) => d.isPresent);

  const nowSat = findPlanet(weatherToday.dailyTransits, 'saturn')!;
  // Without a birth time the Moon sign can be one sign off, so this Moon-based test is skipped.
  const isNowSadeSati =
    !isTimeApproximate && [12, 1, 2].includes(houseRelative(nowSat.siderealSign.index, moonSidIdx));
  const todayTransits = computePersonalTransits(
    isTimeApproximate ? western.planets.filter((p) => p.id !== 'moon') : western.planets,
    weatherToday.dailyTransits
  );

  // Dominant element
  const elMap = western.elementDistribution;
  const domEl = (Object.entries(elMap) as [string, number][]).sort((a, b) => b[1] - a[1])[0]?.[0] || 'fire';
  const domElTr = domEl === 'fire' ? 'Ateş' : domEl === 'earth' ? 'Toprak' : domEl === 'air' ? 'Hava' : 'Su';

  // The Moon crosses at most about 7.7 degrees between noon and either end of the day.
  const moonDegree = moonNatal.tropicalLongitude % 30;
  const moonSignCertain = !isTimeApproximate || (moonDegree > 7.7 && moonDegree < 22.3);

  const coreAuraTitle = moonSignCertain
    ? `${sunNatal.tropicalSign.nameTr} Güneşi, ${moonNatal.tropicalSign.nameTr} Kalbi`
    : `${sunNatal.tropicalSign.nameTr} Güneşi`;
  const numerology = buildNumerologyDossier(input.name || 'Misafir', input.birthDate, now);
  const hellenisticProfile = buildHellenisticProfile(input, western);
  const signals = buildPersonalSignals({
    input,
    western,
    numerology,
    profection: hellenisticProfile.profection,
    timeUnknown: isTimeApproximate,
    now,
  });
  const chapters = buildPersonalChapters({
    western,
    numerology,
    report: signals,
    timeUnknown: isTimeApproximate,
    now,
  });
  const coreAuraSummary = signals.lead.story;

  const currentPeriodTitle = `${dashaNow.mahaLordTr} Ana Akışı içinde ${dashaNow.bhuktiLordTr} Mevsimi`;
  const currentPeriodTheme =
    (DASHA_NARRATIVE[dashaNow.mahaLord]?.presentStory || '') +
    ' ' +
    (DASHA_NARRATIVE[dashaNow.bhuktiLord]?.tone
      ? `Üstelik bu dönemde ara sahnede ${DASHA_NARRATIVE[dashaNow.bhuktiLord].tone} renkleri ağır basıyor.`
      : '');

  const karmicProfile = buildKarmicProfile(western, vedic, isTimeApproximate);

  // ==================== REAL HOUSE STRENGTHS, SHADOWS & ASPECT PROJECTIONS ====================
  const houseStrengths: HouseStrengthInsight[] = western.houses.map((cusp, idx) => {
    const score = vedic.ashtakavarga.sarvashtakavarga[idx] ?? 28;
    const band: HouseStrengthInsight['band'] =
      score >= 30 ? 'Güçlü' : score <= 24 ? 'Kırılgan' : 'Dengeli';
    return {
      house: cusp.house,
      domainTitle: HOUSE_DOMAIN_TITLES[cusp.house] || 'Yaşam Alanı',
      band,
      signTr: cusp.sign.nameTr,
    };
  });

  const planetHousePlacementsText = western.planets
    .filter((p) => p.id !== 'chiron' && (p.id !== 'moon' || moonSignCertain))
    .map((p) => {
      const domain = HOUSE_DOMAIN_TITLES[p.house] || 'Yaşam Alanı';
      const dignityNote =
        p.dignity === 'Düşüş' || p.dignity === 'Zararlı'
          ? `${p.dignity} (zorlanan/yaralı konum — bu alanda sınanma ve hayal kırıklığı riski yüksek)`
          : p.dignity === 'Yönetici' || p.dignity === 'Yücelim'
          ? `${p.dignity} (çok güçlü konum)`
          : 'Dengeli';
      const retroNote = p.isRetrograde ? ', DOĞUMDA GERİ HAREKETTE (gecikme ve içe dönüklük)' : '';
      return `- ${p.nameTr}: ${p.tropicalSign.nameTr} burcunda${isTimeApproximate ? '' : ` | ${domain}`} | Durum: ${dignityNote}${retroNote}`;
    })
    .join('\n');

  // Only the Moon moves far enough in a day to make its aspects unknown.
  const tightAspects = western.aspects
    .filter((a) => !isTimeApproximate || (a.planet1.id !== 'moon' && a.planet2.id !== 'moon'))
    .slice(0, 10);
  const hardAspects = tightAspects.filter((a) => a.nature === 'Zorlayıcı');
  const aspectsProjectionText = tightAspects
    .map((asp) => `- ${describeNatalAspectProjection(asp, isTimeApproximate)}`)
    .join('\n');

  const shadowWarnings: string[] = [];
  if (hardAspects.length > 0) {
    hardAspects.slice(0, 3).forEach((a) => {
      shadowWarnings.push(
        `${a.planet1.nameTr}${areaNote(a.planet1.house)} ile ${a.planet2.nameTr}${areaNote(a.planet2.house)} arasında sert ${a.typeTr.split(' ')[0].toLowerCase()} gerilimi var.`
      );
    });
  }
  western.planets
    .filter((p) => p.dignity === 'Düşüş' || p.dignity === 'Zararlı')
    .forEach((p) => {
      shadowWarnings.push(
        `${p.nameTr}, ${p.tropicalSign.nameTr} burcunda${areaNote(p.house)} zayıf/yaralı durumda (${p.dignity}).`
      );
    });
  if (isNowSadeSati) {
    shadowWarnings.push('Ay burcuna göre Satürn Sade Sati baskısı aktif: yalnızlık, gecikme ve sabır taşması riski veriyor.');
  }
  activeDoshas.forEach((d) => {
    if (!d.isCancelled && !isTimeApproximate) {
      shadowWarnings.push(`${d.name}: ${d.description.replace(/\d+\./g, 'ilgili')}`);
    }
  });
  const fragileHouses = isTimeApproximate
    ? []
    : houseStrengths.filter((h) => h.band === 'Kırılgan');
  if (fragileHouses.length > 0) {
    shadowWarnings.push(
      `Haritanın en kırılgan ve emek/dikkat isteyen yaşam alanları: ${fragileHouses
        .map((h) => `${h.domainTitle} (${h.signTr} kapısı)`)
        .join(', ')}.`
    );
  }
  signals.upcoming
    .filter((s) => s.window?.kind === 'hard')
    .slice(0, 2)
    .forEach((s) => shadowWarnings.push(`Önündeki dönem uyarısı: ${s.story}`));
  if (shadowWarnings.length === 0 && sensitivePlanet && !isTimeApproximate) {
    shadowWarnings.push(
      `Haritada ${sensitivePlanet.planetTr} gücü düşük; bu gezegenin dokunduğu konularda kararsızlık veya yanlış güven tuzağına düşme riski var.`
    );
  }

  // Astro-Numerology Convergence / Tension Bridge
  const hasHardMarsOrSat = hardAspects.some(
    (a) =>
      a.planet1.id === 'mars' ||
      a.planet2.id === 'mars' ||
      a.planet1.id === 'saturn' ||
      a.planet2.id === 'saturn'
  );
  let astroNumerologyBridge = '';
  if (numerology.currentCycleNature === 'değişimfırtınası' && (hasHardMarsOrSat || isNowSadeSati)) {
    astroNumerologyBridge =
      'KRİTİK ÇARPIŞMA (Numeroloji x Harita): Numerolojik dönemin ani sıçrama ve özgürlük dürtüsü pompalarken haritandaki Satürn/Mars sertliği düşüncesiz ayrılık veya iş değişikliğinde seni yarı yolda bırakma riski taşıyor.';
  } else if (numerology.currentCycleNature === 'kapanışveeleme') {
    astroNumerologyBridge =
      'BİTİŞ VE TEMİZLİK SENTEZİ (Numeroloji x Harita): Hem numerolojik kapanış döngün hem harita geçişlerin miadı dolmuş insan ve işleri eliyor; tutunmaya çalıştığın her şey seni daha çok yorabilir.';
  } else if (numerology.currentCycleNature === 'hasatvegüç' && (jupiterNatal.house === 10 || jupiterNatal.house === 2)) {
    astroNumerologyBridge =
      'GÜÇLÜ HASAT SENTEZİ (Numeroloji x Harita): Maddi güç döngün haritandaki Jüpiter desteğiyle birleşiyor; ama güç savaşlarında kibre kapılırsan kazandığını sürtüşmede kaybedebilirsin.';
  } else if (numerology.currentCycleNature === 'sabırbekleyiş' && domElTr === 'Ateş') {
    astroNumerologyBridge =
      'İÇSEL ÇATIŞMA (Numeroloji x Harita): Ateş doğan hemen sonuç istiyor ama numerolojik yılın bekleme ve diplomasi gerektiriyor; acele ettiğin yerde ret veya sürtüşme yaşarsın.';
  } else {
    astroNumerologyBridge = `SENTEZ KÖPRÜSÜ (Numeroloji x Harita): ${numerology.numerologyShadowWarning}${
      fragileHouses[0]
        ? ` Haritandaki ${fragileHouses[0].domainTitle} bu yıl ekstra dikkat ve net sınır istiyor.`
        : ''
    }`;
  }

  const todayHardHits = todayTransits
    .filter((t) => t.nature === 'Zorlayıcı')
    .map((t) => describeTransitFlavor(t.transitPlanetTr, t.natalPlanetTr, areaNote(findNatalHouse(t.natalPlanetTr)), t.nature));
  const locationLabel = input.location.district
    ? `${input.location.district}, ${input.location.city}`
    : input.location.city;

  const stellium = buildStelliumSynthesis(
    input,
    western,
    hellenisticProfile.sect === 'Gündüz Haritası'
  );
  const liveSky = computeLiveMysticSky(weatherToday.dailyTransits);

  const humanDesign = buildHumanDesignDossier(input);
  const ebced = calculateEbced(input.name || 'Misafir');
  const enneagram = buildEnneagramDossier(input, western);

  // Append Stellium midpoint/progressed hard warnings to shadowWarnings when present
  const hardProgHit = stellium.progressions.progressedAspects.find((a) => a.nature === 'Zorlayıcı');
  if (hardProgHit && !isTimeApproximate) {
    shadowWarnings.push(hardProgHit.meaning);
  }
  const hardMidHit = stellium.midpointHits.find((m) =>
    ['saturn', 'mars', 'pluto', 'uranus', 'ketu'].includes(m.hitPlanetId)
  );
  if (hardMidHit && !isTimeApproximate) {
    shadowWarnings.push(hardMidHit.bluntMeaning);
  }

  const chapterLines = (list: AstrologicalChapterFact[]) =>
    list.map((c) => `- ${c.title}: ${c.story} (Dayanak: ${c.astrologicalBasis})`).join('\n');

  const promptDossierText = [
    `DANIŞAN TAM ADI: ${input.name || 'Misafir'} (Doğum yeri: ${locationLabel}${isTimeApproximate ? ', doğum saati bilinmiyor' : ''})`,
    signals.promptBlock,
    isTimeApproximate
      ? `ASTROLOJİ KİMLİĞİ: Güneş ${sunNatal.tropicalSign.nameTr}${moonSignCertain ? `, Ay ${moonNatal.tropicalSign.nameTr}` : ''}, Baskın Element ${domElTr}.`
      : `ASTROLOJİ KİMLİĞİ: Güneş ${sunNatal.tropicalSign.nameTr} (${HOUSE_DOMAIN_TITLES[sunNatal.house]}), Ay ${moonNatal.tropicalSign.nameTr} (${HOUSE_DOMAIN_TITLES[moonNatal.house]} · ${vedic.panchanga.nakshatraName}), Yükselen ${western.ascendant.sign.nameTr}, Tepe Noktası ${western.midheaven.sign.nameTr}, Baskın Element ${domElTr}.`,
    numerology.promptSummary,
    astroNumerologyBridge,
    `BUGÜNÜN GÖKYÜZÜ (Ay fazı: ${weatherToday.moonPhaseName}, Ay burcu: ${weatherToday.moonSign}):\n${chapterLines(chapters.today.filter((c) => c.id.startsWith('today_')))}${
      todayHardHits.length > 0 ? `\n- BUGÜNÜN SERT UYARILARI:\n${todayHardHits.map((h) => `  * ${h}`).join('\n')}` : ''
    }`,
    `AŞK VE İLİŞKİ VERİSİ:\n${chapterLines(chapters.love)}`,
    `KARİYER VE KISMET VERİSİ:\n${chapterLines(chapters.career)}`,
    `DOĞUM HARİTASI GEZEGEN YERLEŞİMLERİ:\n${planetHousePlacementsText}`,
    `DOĞUMSAL AÇILAR (SERT VE DESTEKLEYİCİ):\n${aspectsProjectionText || '- Belirgin sıkı açı yok'}`,
    `HARİTANIN GÖLGE, RİSK VE OLUMSUZ UYARILARI (ASLA SAKLAMA, DÜRÜSTÇE SÖYLE!):\n${shadowWarnings.map((w) => `- ${w}`).join('\n')}`,
    karmicProfile.promptSummary,
    ebced.promptSummary,
    // Everything below is built from the ascendant, houses or the exact Moon.
    ...(isTimeApproximate
      ? []
      : [
          `EV KAPILARI VE ALAN GÜCÜ (ASHTAKAVARGA):\n${houseStrengths
            .map((h) => `- ${h.domainTitle} (${h.signTr} burcunda): ${h.band}`)
            .join('\n')}`,
          `AKTİF VEDİK DÖNEM: ${dashaNow.mahaLordTr} ana döneminde, ${dashaNow.bhuktiLordTr} alt dönemi yaşanıyor. (${currentPeriodTheme})`,
          `AKTİF VEDİK İŞARETLER: ${activeYogas.map((y) => y.name).join(', ') || 'Özel koruyucu yoga yok.'} ${isNowSadeSati ? 'Ay burcuna göre Sade Sati sınavı aktif.' : ''}`,
          hellenisticProfile.promptSummary,
          stellium.promptSummary,
          humanDesign.promptSummary,
        ]),
    enneagram.promptSummary,
  ].join('\n\n');

  return {
    personName: input.name || 'Misafir',
    isTimeApproximate,
    sunSignTr: sunNatal.tropicalSign.nameTr,
    moonSignTr: moonSignCertain ? moonNatal.tropicalSign.nameTr : 'Belirsiz',
    ascendantSignTr: western.ascendant.sign.nameTr,
    moonNakshatraName: vedic.panchanga.nakshatraName,
    dominantElement: domElTr,
    numerologyArchetype: numerology.lifePathArchetype,
    numerologySummary: `${numerology.lifePathStory} ${numerology.nameExpressionStory}`,
    numerology,
    humanDesign,
    ebced,
    enneagram,
    coreAuraTitle,
    coreAuraSummary,
    currentPeriodTitle,
    currentPeriodTheme,
    westernChart: western,
    vedicChart: vedic,
    todayTransits: weatherToday.dailyTransits,
    personalTransits: todayTransits,
    houseStrengths,
    karmicProfile,
    hellenisticProfile,
    stellium,
    liveSky,
    shadowWarnings,
    signals,
    astroNumerologyBridge,
    pastYearThemes: chapters.past,
    todayThemes: chapters.today,
    futureThemes: chapters.future,
    loveThemes: chapters.love,
    careerThemes: chapters.career,
    promptDossierText,
  };
}

export interface SynastryNarrativeReport {
  personAName: string;
  personBName: string;
  headline: string;
  chemistrySummary: string;
  strengths: string[];
  watchOuts: string[];
  karmicBonds: string[];
  houseOverlays: string[];
  fateMessage: string;
  promptSummary: string;
  rawResult: SynastryResult;
}

export function buildSynastryNarrative(primary: BirthInput, partner: BirthInput): SynastryNarrativeReport {
  const res = computeSynastryResult(primary, partner);
  const ratio = res.ashtakoota.totalPoints / res.ashtakoota.maxPoints;
  const hardCount = res.crossAspects.filter((a) => a.nature === 'Zorlayıcı').length;
  const karmicCount = res.karmicBonds.length;

  let headline = 'İki Kalbin Ahenkli Ama Sınavlı Dansı';
  if (hardCount >= 6 && ratio < 0.45) {
    headline = 'Yüksek Çekim Ama Ağır Çarpışma Riski Taşıyan Bağ';
  } else if (karmicCount >= 2 && ratio < 0.55) {
    headline = 'Kapanmamış Karmik Hesap ve Zorlu Satürn/Düğüm Sınavı';
  } else if (ratio >= 0.72 && hardCount <= 4) {
    headline = 'Güçlü Doğal Uyum ve Destekleyici Kader Bağı';
  } else if (ratio >= 0.55) {
    headline = 'Çekimi Kuvvetli, İletişimle Büyüyen İlişki';
  } else {
    headline = 'Zıt Kutupların Sabır ve Yüzleşme Sınavı';
  }

  const strengths = res.supportivePatterns.length > 0
    ? res.supportivePatterns.slice(0, 4)
    : ['Birbirinizin konfor alanını zorlayıp büyütme potansiyeliniz öne çıkıyor; kolay uyum ise kendiliğinden akmıyor.'];

  const watchOuts: string[] = [...res.challengingPatterns.slice(0, 4)];
  if (res.ashtakoota.nadiDoshaPresent) {
    watchOuts.push('İkinizin de sinir ve duygu nabzı aynı noktada kitleniyor (Nadi çakışması): aynı anda küsüp aynı yerden tükenme riskiniz çok yüksek.');
  }
  if (res.ashtakoota.bhakootDoshaPresent) {
    watchOuts.push('Ay burçlarınız arasında yaşam önceliği ve maddi/duygusal huzur uyumsuzluğu (Bhakoot sürtüşmesi) var: biri hız ve risk isterken diğeri güvensizlik duyuyor.');
  }
  if (watchOuts.length === 0) {
    watchOuts.push('İki harita arasında öne çıkan sert bir açı hesaplanmadı; zorluk daha çok günlük alışkanlık farklarından çıkabilir.');
  }

  const karmicBonds =
    res.karmicBonds.length > 0
      ? res.karmicBonds
      : ['Haritalar arasında keskin bir Ay Düğümü/Satürn karmik kilidi görünmüyor; ilişki geçmiş borçtan çok bugünkü özgür seçiminize bağlı.'];

  // House contacts need both ascendants, so one missing birth time leaves them out.
  const missingTime = [primary, partner].filter((p) => p.timeUnknown);
  const houseOverlays = missingTime.length > 0 ? [] : res.crossOverlays.slice(0, 4).map((o) => o.meaning);

  const chemistrySummary = `${res.personAName} (${res.personAChart.planets.find((p) => p.id === 'sun')?.tropicalSign.nameTr} Güneşi, ${res.personAChart.planets.find((p) => p.id === 'moon')?.tropicalSign.nameTr} Ayı) ile ${res.personBName} (${res.personBChart.planets.find((p) => p.id === 'sun')?.tropicalSign.nameTr} Güneşi, ${res.personBChart.planets.find((p) => p.id === 'moon')?.tropicalSign.nameTr} Ayı) arasındaki Vedik uyum ${res.ashtakoota.verdict.toLowerCase()} seviyesinde. Ancak haritalar arası sert gerilim sayısı ${hardCount > 4 ? 'dikkat çekecek kadar yüksek' : 'yönetilebilir düzeyde'} (${hardCount} sert açı).${
    missingTime.length > 0
      ? ` ${missingTime.map((p) => p.name || 'Misafir').join(' ve ')} için doğum saati bilinmediğinden Ay’a dayanan uyum puanı yaklaşıktır, ev etkileşimleri hesaba katılmadı.`
      : ''
  }`;

  const fateMessage =
    hardCount > 5 || res.ashtakoota.nadiDoshaPresent
      ? 'Gerçekçi olalım: bu bağ büyük tutku veya karmik aşinalık verse de ego savaşı ve yıpranma riski çok yüksek; açık sınır konmazsa yorar.'
      : ratio >= 0.62
      ? 'İyi yönü baskın: farklılıklar krize çevrilmezse birbirini tamamlayan uzun soluklu bir yol arkadaşlığı çıkabilir.'
      : 'Bu bağda çekim var ama kalıcılık otomatik gelmiyor; taraflardan biri sürekli fedakarlık yapmak zorunda kalabilir.';

  const promptSummary = `${res.personAName} VE ${res.personBName} KAPSAMLI SYNASTRY (İLİŞKİ, KARMİK BAĞLAR VE ZORLU AÇILAR) DÖKÜMÜ:
- Başlık: ${headline}
- Genel Kimya ve Gerçekçi Tablo: ${chemistrySummary}
- Karmik Bağlar (Satürn / Kuzey-Güney Ay Düğümleri): ${karmicBonds.join(' | ')}
- Ev Etkileşimleri (Kim Kimin Hangi Alanını Tetikliyor): ${houseOverlays.join(' | ') || 'Belirgin ev bindirmesi sınırlı'}
- Sert ve Zorlu Açılar (Asla Gizleme, Dürüstçe Uyar!): ${watchOuts.join(' | ')}
- Destekleyici ve Güçlü Akışlar: ${strengths.join(' | ')}
- Net Hüküm: ${fateMessage}`;

  return {
    personAName: res.personAName,
    personBName: res.personBName,
    headline,
    chemistrySummary,
    strengths,
    watchOuts,
    karmicBonds,
    houseOverlays,
    fateMessage,
    promptSummary,
    rawResult: res,
  };
}
