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

const DASHA_NARRATIVE: Record<
  string,
  {
    tone: string;
    pastStory: string;
    presentStory: string;
    futureStory: string;
    loveCue: string;
    careerCue: string;
  }
> = {
  Sun: {
    tone: 'Güneş’in taç giydiren, görünür kılan ve gururu sınayan ışığı',
    pastStory:
      'Geçtiğimiz dönemde seni gölgede bırakan ne varsa yüzüne vuruldu; kendi adını, duruşunu ve sınırlarını ortaya koymak zorunda kaldığın sahneler yaşadın.',
    presentStory:
      'Şu sıralar hayat sahnesinde spot ışıkları üzerine çevrili; sözünün ağırlığı artıyor ama egonu yumuşatıp bilgelikle parladığın anlarda kapılar kendiliğinden açılıyor.',
    futureStory:
      'Önündeki süreçte otorite kuracağın, kendi işinin veya kararlarının patronu olacağın gurur verici bir sahne hazırlanıyor.',
    loveCue: 'İlişkilerde saygı ve takdir görmeden asla tatmin olmazsın; kalbin seni yücelten bir eşlik arar.',
    careerCue: 'Liderlik, yöneticilik ve kendi imzanı attığın işler hızla yükselişe geçiyor.',
  },
  Moon: {
    tone: 'Ay’ın duyguları kabartan, yuvayı ve iç sesi büyüten gelgiti',
    pastStory:
      'Son bir yılda kalbin hiç susmadı; ev, aile, taşınma ya da çok yakındaki insanların duygusal yükleri seni derin düşüncelere sürükledi.',
    presentStory:
      'Bugünlerde sezgilerin adeta bir radar gibi çalışıyor; bir odaya girdiğinde kimsenin söylemediğini bile kalbinde hissediyorsun.',
    futureStory:
      'Yaklaşan dönemde ruhuna iyi gelen yeni bir düzen, sıcak bir yuva atmosferi ve duygusal huzur dalgası seni bekliyor.',
    loveCue: 'Kalbin güven, şefkat ve anlaşılmak istiyor; soğuk ve mesafeli tavırlar seni hemen geri çeker.',
    careerCue: 'İnsanlara dokunan, empati, tasarım, bakım veya iletişim gerektiren işlerde yıldızın parlar.',
  },
  Mars: {
    tone: 'Mars’ın cesaret veren, bekleyen işleri kesip atan ateşi',
    pastStory:
      'Geçen yıl içinde biriken öfkeyi veya ertelenen kararları pat diye masaya koyduğun, belki ani bir kopuş ya da büyük bir mücadele verdiğin anlar oldu.',
    presentStory:
      'Şimdi damarlarında hızlı bir hareket enerjisi dolaşıyor; beklemekten sıkıldığın her konuda harekete geçmek üzeresin.',
    futureStory:
      'Önümüzdeki aylarda cesur bir hamle, yeni bir mülk veya girişim ve rakiplerini geride bırakan hızlı bir zafer görünüyor.',
    loveCue: 'Tutkun yüksek ama sabırsız sözler kıvılcımı yangına çevirebilir; tutkuyu tatlı bir oyuna dönüştürmek elinde.',
    careerCue: 'Rekabetçi alanlarda, cesaret ve hız gerektiren projelerde önüne kimse geçemez.',
  },
  Mercury: {
    tone: 'Merkür’ün zihni açan, haber ve anlaşma getiren rüzgarı',
    pastStory:
      'Geçen yıl bolca konuşma, yazışma, eğitim, kafa karışıklığı ve "hangisini seçsem?" dediğin ikili yollar arasında mekik dokudun.',
    presentStory:
      'Şu an zihnin çok kıvrak; bir telefon, beklenen bir mesaj veya akıllıca kurduğun tek bir cümle taşları yerinden oynatabilir.',
    futureStory:
      'Gelecekte imzalar, yeni eğitimler, seyahatler ve bereketli ticari ya da zihinsel anlaşmalar kapında sıralanıyor.',
    loveCue: 'Zihinsel uyum olmadan kalbin ısınmaz; seninle sabaha kadar sohbet edebilen kişi kalbini çalar.',
    careerCue: 'Yazı, ticaret, teknoloji, pazarlama ve ikna gücü isteyen işlerde bereket dönemi.',
  },
  Jupiter: {
    tone: 'Jüpiter’in koruyan, büyüten ve umudu yeşerten bereketi',
    pastStory:
      'Zorlandığın anlarda bile görünmez bir el seni tuttu; geçen yıl bakış açını genişleten bir insan, bir yolculuk veya büyük bir ders hayatına girdi.',
    presentStory:
      'Üzerinde koruyucu bir gökyüzü şemsiyesi var; niyetini temiz tuttuğun işlerde beklenmedik destekler seni buluyor.',
    futureStory:
      'Önündeki dönemde bereket, yükselme, belki kutlanacak bir birleşme ya da ufuk açıcı bir yolculuk müjdeleniyor.',
    loveCue: 'Kalbin hem dostluk hem bilgelik arıyor; sana ufkunu daraltan değil büyüten bir partner yakışır.',
    careerCue: 'Eğitim, danışmanlık, hukuk, uluslararası işler ve uzun vadeli yatırımlarda şans senden yana.',
  },
  Venus: {
    tone: 'Venüs’ün kalbi yumuşatan, güzellik ve kısmet çeken büyüsü',
    pastStory:
      'Geçtiğimiz yıl kalp meseleleri, kendi değerini sorgulama ve zevklerinle sorumlulukların arasında denge kurma temaları ön plandaydı.',
    presentStory:
      'Şimdi çekiciliğin ve zarafetin belirginleşiyor; keyif aldığın insanları ve güzel fırsatları mıknatıs gibi kendine çekiyorsun.',
    futureStory:
      'Yakında romantik bir çiçeklenme, maddi rahatlama ve hayatın tadını çıkaracağın keyifli bir dönem başlıyor.',
    loveCue: 'Aşk hayatın uyanıyor; nezaket, romantizm ve küçük sürprizler kalp kapılarını sonuna kadar açar.',
    careerCue: 'Sanat, estetik, moda, lüks, diplomasi ve iş birlikleri üzerinden kazanç kapısı aralanıyor.',
  },
  Saturn: {
    tone: 'Satürn’ün sabırla sınayan ama kalıcı temel atan ağırbaşlı eli',
    pastStory:
      'Geçen yıl omuzlarına ağır sorumluluklar bindi; belki yalnız hissettin, belki geç kalan bir sonuç yüzünden sabrın taştı ama seni kimsenin yıkamayacağı kadar pişirdi.',
    presentStory:
      'Şu dönem gösterişten uzak, emek isteyen bir inşa süreci; bugün attığın sessiz ve dürüst adımlar yıllarca sarsılmayacak.',
    futureStory:
      'Sabrettiğin o büyük konunun meyvesi nihayet olgunlaşıyor; hak ettiğin kalıcı statü ve düzen ağır ağır yerine oturuyor.',
    loveCue: 'Ciddiyet ve sadakat arıyorsun; gelip geçici hevesler yerine omzunu yaslayacağın sağlam bir bağ istersin.',
    careerCue: 'Disiplin, ustalık ve uzun soluklu projelerde geç ama çok kalıcı ve güçlü başarı gelir.',
  },
  Rahu: {
    tone: 'Rahu’nun alışılmışı kıran, büyük arzu ve sürpriz sıçrama rüzgarı',
    pastStory:
      'Geçtiğimiz yıl alışkanlıklarını altüst eden, aklının ucundan geçmeyen beklenmedik bir olay veya yeni bir çevre seni bambaşka bir yola savurdu.',
    presentStory:
      'İçinde büyük bir açlık ve değişim isteği var; eski kalıplar sana dar geliyor, sıradışı ve cesur olana çekiliyorsun.',
    futureStory:
      'Önünde ani bir yükselme, yabancı bağlantılar, teknoloji veya bambaşka bir şehirden gelecek şaşırtıcı bir fırsat beliriyor.',
    loveCue: 'Sıradan aşklar seni kesmez; mıknatıs gibi çeken ama bazen baş döndüren tutkulu karşılaşmalar mümkün.',
    careerCue: 'Geleneksel kalıpların dışına çıktığında, dijital dünya ve yenilikçi fikirlerle büyük sıçrama yaparsın.',
  },
  Ketu: {
    tone: 'Ketu’nun fazlalıkları döken, sezgiyi keskinleştiren derin sessizliği',
    pastStory:
      'Geçen yıl bir şeylerden ya da birilerinden sessizce soğudun; "artık eskisi gibi değilim" dediğin, içe kapandığın bir arınma yaşadın.',
    presentStory:
      'Bugünlerde yüzeysel kalabalıklar seni yoruyor; gereksiz maskeleri bırakıp özüne dönme ihtiyacındasın.',
    futureStory:
      'Eski bir karmik defter tamamen kapanıyor; o yükten kurtulduğun an ruhunun ve sezgilerinin ne kadar hafiflediğini göreceksin.',
    loveCue: 'Ruhsal bağ arıyorsun; yüzeysellikten kaçıp kelimesiz anlaşabileceğin derin bir sessizliğe çekilirsin.',
    careerCue: 'Araştırma, şifa, analiz, perde arkası strateji ve yaratıcı inziva işlerinde derin bir ustalık doğar.',
  },
};

const HOUSE_LIFE_DOMAIN: Record<number, { past: string; present: string; future: string }> = {
  1: {
    past: 'kimliğin, sağlığın ve hayata bakışın kökten bir tazelenme sınavından geçti',
    present: 'kendini ortaya koyma, dış görünüş ve kişisel duruşun öne çıkıyor',
    future: 'hayatında yepyeni bir benlik ve başlangıç sayfası açılıyor',
  },
  2: {
    past: 'maddi kaynakların, kazanç düzenin ve aile içi sözler gündemini meşgul etti',
    present: 'gelirini koruma ve kendi öz değerini fark etme zamanı',
    future: 'cüzdanını rahatlatacak yeni bir kazanç ve birikim düzeni kuruluyor',
  },
  3: {
    past: 'yakın çevre, kardeşler, kısa yolculuklar ve yoğun haber trafiği yaşandı',
    present: 'cesur konuşmalar, yazışmalar ve merak ettiğin bir girişim kıpırdanıyor',
    future: 'beklenen bir haber, kısa bir seyahat veya yeni bir beceri kapını çalacak',
  },
  4: {
    past: 'ev düzeni, aile bağları, taşınma ya da iç huzur konuları seni epey düşündürdü',
    present: 'yuvanda dinginlik kurmak ve kalbini güvende hissetmek istiyor',
    future: 'ev, mülk veya aile hayatında köklü ve rahatlatıcı bir değişim geliyor',
  },
  5: {
    past: 'aşk, yaratıcılık, kalbini hızlandıran heyecanlar veya çocuklarla ilgili konular öne çıktı',
    present: 'kalbinde neşe, ilham ve romantik kıvılcımlar canlanıyor',
    future: 'aşkta yüzünü güldürecek, yaratıcılığını parlatacak tatlı bir şans beliriyor',
  },
  6: {
    past: 'günlük koşturmaca, iş yükü, rakipler veya beden yorgunluğu seni epey terletti',
    present: 'dağınık işleri toparlayıp bedenine ve rutinine çeki düzen verme günü',
    future: 'seni yoran pürüzler çözülüyor, iş düzenin ve enerjin güçleniyor',
  },
  7: {
    past: 'ikili ilişkiler, evlilik veya önemli ortaklıklarda netleşme ve yüzleşmeler yaşandı',
    present: 'karşındaki insanın gerçek niyeti ve dengeli ortaklıklar mercek altında',
    future: 'ciddi bir bağın güçlenmesi ya da hayatına dengini getiren bir karşılaşma kapıda',
  },
  8: {
    past: 'gizli kalan gerçekler, ortak paralar ve seni derinden dönüştüren krizler atlatıldı',
    present: 'yüzeyin altındakini görüyorsun; eski bir korkuyu geride bırakma eşiğindesin',
    future: 'ortak bir kaynak, miras/prim ya da derin bir içsel küllerinden doğuş görünüyor',
  },
  9: {
    past: 'uzaklar, hukuk, eğitim ya da inançlarını sorgulatan ufkunu genişleten olaylar oldu',
    present: 'uzaklardan gelecek bir ilham veya bilgece bir tavsiye yolunu aydınlatıyor',
    future: 'uzun bir yolculuk, resmi bir zafer veya büyük bir vizyon açılımı seni bekliyor',
  },
  10: {
    past: 'kariyerin, toplumdaki yerin ve üstlerinle olan dengen önemli sınavlar verdi',
    present: 'emeğinin görülmesi ve iş hayatında saygınlık kazanman için sahne hazır',
    future: 'mesleki anlamda terfi, yeni bir unvan veya herkesin takdir edeceği bir yükseliş geliyor',
  },
  11: {
    past: 'arkadaş çevren elendi; kim gerçek dost, kim değil acı ya da tatlı şekilde gördün',
    present: 'sosyal çevreden gelen destek ve umutlarını besleyen bir davet ön planda',
    future: 'hayalini kurduğun bir hedefin gerçekleşmesi ve kalabalıkların bereketi kapıda',
  },
  12: {
    past: 'içe çekilme, uykusuz geceler, gizli kaygılar veya perde arkasında dönen işler oldu',
    present: 'gürültüden biraz uzaklaşıp ruhunu dinlendirme ve sezgini dinleme vakti',
    future: 'gizli engeller kalkıyor; geçmişin yüklerini bırakıp berrak bir sabaha uyanıyorsun',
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

function describeDayWindow(moonRelHouse: number, isWaxing: boolean): string {
  switch (moonRelHouse) {
    case 1:
      return 'Bugün Ay kendi harita ruhunla el ele yürüyor; yüzüne ayrı bir canlılık ve sezgisel çekicilik geliyor.';
    case 2:
      return 'Bugün dilinden çıkacak sözler altın değerinde; aile sohbetleri ve cüzdanını ilgilendiren bir karar öne çıkabilir.';
    case 3:
      return 'Kısa bir haber, ani bir mesaj veya hareketli bir buluşma günün ritmini hızlandıracak.';
    case 4:
      return 'Evinin sıcaklığına, kalbini yumuşatan sevdiklerine veya kendi köşene çekilmek isteyeceğin bir gün.';
    case 5:
      return 'Kalbinin ritmi hızlanabilir; küçük bir flört, yaratıcı bir fikir veya güzel bir iltifat keyfini yerine getirir.';
    case 6:
      return 'Yarım kalmış işleri toparlamak ve ufak tefek aksilikleri soğukkanlılıkla çözmek sana zafer getirecek.';
    case 7:
      return 'İkili görüşmeler, karşılıklı anlaşmalar ve kalp meseleleri için yüz yüze konuşma günü.';
    case 8:
      return 'Bugün sezgilerin keskin ama duyguların biraz derin ve hassas olabilir; büyük kararları aceleye getirme, perde arkasını izle.';
    case 9:
      return 'Ufkunu açacak bir sohbet, uzaklardan gelen bir haber veya içini ferahlatan bir şans kapısı aralanıyor.';
    case 10:
      return 'İş ve sorumluluk alanında dikkatlerin üzerinde; sakin ama kendinden emin duruşun takdir toplayacak.';
    case 11:
      return isWaxing
        ? 'Arkadaş çevrenden sürpriz bir destek, tatlı bir davet ya da yüzünü güldürecek bir haber kapıda!'
        : 'Sosyal çevrenden gelecek bir haber uzun süredir düşündüğün bir düğümü çözebilir.';
    case 12:
      return 'Biraz yavaşlamak, gizli niyetlerini kendine saklamak ve ruhunu dinlendirmek bugün sana en iyi gelen şey olacak.';
    default:
      return 'Gökyüzü dengeli akıyor; kalbinin sesini dinlediğin küçük adımlar büyük kapılar açar.';
  }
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

function describeNatalAspectProjection(asp: AspectData): string {
  const h1 = HOUSE_DOMAIN_TITLES[asp.planet1.house] || 'Harita Alanı';
  const h2 = HOUSE_DOMAIN_TITLES[asp.planet2.house] || 'Harita Alanı';
  const pair = `${asp.planet1.nameTr} (${h1}) — ${asp.planet2.nameTr} (${h2})`;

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

function describeTransitFlavor(transitName: string, natalName: string, natalHouse: number, nature: string): string {
  const domain = HOUSE_DOMAIN_TITLES[natalHouse] || 'yaşam alanı';
  if (nature === 'Uyumlu') {
    return `${transitName} enerjisi doğuştan gelen ${natalName} (${domain}) yönünle uyumlu akıyor; doğru adımlarda fırsat kapısı açılır.`;
  }
  if (nature === 'Zorlayıcı') {
    return `UYARI — ${transitName}, doğum haritandaki ${natalName} (${domain}) noktasına sert temas kuruyor; ertelenen pürüz, gerilim, kayıp riski veya sabır taşması çıkarabilir.`;
  }
  return `${transitName} tam da senin ${natalName} (${domain}) noktanın üzerinden geçiyor; bu konuda kaçınılmaz bir yüzleşme ve yeni döngü başlıyor.`;
}

function getSignAura(element: string): string {
  if (element === 'Ateş') return 'içinde çabuk parlayan ama samimi bir yaşam kıvılcımı taşıyan';
  if (element === 'Toprak') return 'ayakları yere sağlam basan, sabırla gerçeği dokuyan';
  if (element === 'Hava') return 'zihni durmadan çalışan, kelimelerle bağ kuran ve merakla kanatlanan';
  return 'sezgisi derin, hissettiklerini kolay unutmayan ve kalbiyle gören';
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
  vedic: VedicChartResult
): KarmicProfile {
  const ketu = findPlanet(western.planets, 'ketu')!;
  const rahu = findPlanet(western.planets, 'rahu')!;
  const saturn = findPlanet(western.planets, 'saturn')!;

  const ketuSignDebt = SOUTH_NODE_SIGN_DEBT[ketu.tropicalSign.id];
  const ketuHouseDebt = SOUTH_NODE_HOUSE_DEBT[ketu.house] || '';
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

  const pastLifeDebtNarrative = `Güney Ay Düğümün ${ketu.tropicalSign.nameTr} burcunda ve ${HOUSE_DOMAIN_TITLES[ketu.house]} içinde (${ketu.nakshatraName} yıldızında) mühürlenmiş. ${ketuSignDebt} ${ketuHouseDebt}${ketuAspectNote}`;

  const saturnSignExam = SATURN_SIGN_TEST[saturn.tropicalSign.id];
  const saturnHouseExam = SATURN_HOUSE_TEST[saturn.house] || '';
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

  const mainLifeExamNarrative = `Bu yaşamdaki ana öğretmenin Satürn, ${saturn.tropicalSign.nameTr} burcunda ve ${HOUSE_DOMAIN_TITLES[saturn.house]} içinde bekliyor. ${saturnSignExam} ${saturnHouseExam} ${saturnDignityText}${saturnRetroText}${saturnAspectText}`;

  const soulCompassNarrative = `Çıkış kapın ise ${rahu.tropicalSign.nameTr} burcundaki Kuzey Ay Düğümünün işaret ettiği ${HOUSE_DOMAIN_TITLES[rahu.house]} yönünde: konforlu eski kalıpları bırakıp korktuğun o yeni role cesurca adım attığında düğüm çözülecek.`;

  const karmicTraps: string[] = [
    `Geçmiş alışkanlık tuzağı (${ketu.tropicalSign.nameTr} Güney Düğümü): Sıkıştığın anda eski bildiğin yanlış reflekse dönüp kendini tekrar sabote etme riskin var.`,
    `Satürn sınav tuzağı (${HOUSE_DOMAIN_TITLES[saturn.house]}): Sabır isteyen bu alanda kestirme yol veya duygusal duvar örersen gecikme ve hayal kırıklığı büyür.`,
  ];

  if (ketu.house === 7 || saturn.house === 7) {
    karmicTraps.push('İlişki karması: Yanlış kişiyi düzeltmeye çalışmak ya da soğuk mesafeyle kalbi kilitlemek seni yıllarca oyalayabilir.');
  } else if (ketu.house === 10 || saturn.house === 10) {
    karmicTraps.push('Statü/Otorite karması: Dışarıya güçlü görünme hırsı yüzünden özel hayatını ve ruh sağlığını yıpratma riski yüksek.');
  }

  const satVedicNote = vedic.doshas.some((d) => d.isPresent && !d.isCancelled)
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

export function buildFortuneDossier(input: BirthInput, isTimeApproximate = false): FortuneDossier {
  const western = generateWesternChart(input);
  const vedic = generateVedicChart(input);

  const now = new Date();
  const lastYearDate = new Date(now.getTime() - 365 * 86400000);
  const sixMonthsFuture = new Date(now.getTime() + 180 * 86400000);
  const nextYearDate = new Date(now.getTime() + 365 * 86400000);

  const weatherPast = getCosmicWeatherForDate(
    lastYearDate,
    input.location.latitude,
    input.location.longitude,
    input.location.timezone,
    input.ayanamsa
  );
  const weatherToday = getCosmicWeatherForDate(
    now,
    input.location.latitude,
    input.location.longitude,
    input.location.timezone,
    input.ayanamsa
  );
  const weatherHalfYear = getCosmicWeatherForDate(
    sixMonthsFuture,
    input.location.latitude,
    input.location.longitude,
    input.location.timezone,
    input.ayanamsa
  );
  const weatherFuture = getCosmicWeatherForDate(
    nextYearDate,
    input.location.latitude,
    input.location.longitude,
    input.location.timezone,
    input.ayanamsa
  );

  const sunNatal = findPlanet(western.planets, 'sun')!;
  const moonNatal = findPlanet(western.planets, 'moon')!;
  const venusNatal = findPlanet(western.planets, 'venus')!;
  const jupiterNatal = findPlanet(western.planets, 'jupiter')!;
  const findNatalHouse = (planetNameTr: string) =>
    western.planets.find((p) => p.nameTr === planetNameTr)?.house || 1;

  const moonSidIdx = moonNatal.siderealSign.index;
  const lagnaSidIdx = vedic.lagna.siderealSign.index;

  const dashaPast = findDashaAtDate(vedic.vimshottariDasa, lastYearDate);
  const dashaNow = findDashaAtDate(vedic.vimshottariDasa, now);
  const dashaFuture = findDashaAtDate(vedic.vimshottariDasa, nextYearDate);

  // Shadbala strongest & most sensitive planet (qualitative only!)
  const sortedBala = [...vedic.shadbala].sort((a, b) => b.strengthPercentage - a.strengthPercentage);
  const strongestPlanet = sortedBala[0];
  const sensitivePlanet = sortedBala[sortedBala.length - 1];

  // Active Yogas & Doshas
  const activeYogas = vedic.yogas.filter((y) => y.isPresent);
  const activeDoshas = vedic.doshas.filter((d) => d.isPresent);

  // Saturn / Jupiter / Rahu Gochar relative to Moon Rasi & Lagna
  const pastSat = findPlanet(weatherPast.dailyTransits, 'saturn')!;
  const pastJup = findPlanet(weatherPast.dailyTransits, 'jupiter')!;
  const nowSat = findPlanet(weatherToday.dailyTransits, 'saturn')!;
  const nowMoon = findPlanet(weatherToday.dailyTransits, 'moon')!;
  const futSat = findPlanet(weatherFuture.dailyTransits, 'saturn')!;
  const futJup = findPlanet(weatherFuture.dailyTransits, 'jupiter')!;
  const halfJup = findPlanet(weatherHalfYear.dailyTransits, 'jupiter')!;

  const satPastFromMoon = houseRelative(pastSat.siderealSign.index, moonSidIdx);
  const satNowFromMoon = houseRelative(nowSat.siderealSign.index, moonSidIdx);
  const satPastFromLagna = houseRelative(pastSat.siderealSign.index, lagnaSidIdx);
  const jupPastFromLagna = houseRelative(pastJup.siderealSign.index, lagnaSidIdx);

  const moonNowFromMoon = houseRelative(nowMoon.siderealSign.index, moonSidIdx);
  const jupHalfFromLagna = houseRelative(halfJup.siderealSign.index, lagnaSidIdx);
  const jupFutFromLagna = houseRelative(futJup.siderealSign.index, lagnaSidIdx);
  const satFutFromLagna = houseRelative(futSat.siderealSign.index, lagnaSidIdx);

  const pastTransits = computePersonalTransits(western.planets, weatherPast.dailyTransits);
  const todayTransits = computePersonalTransits(western.planets, weatherToday.dailyTransits);
  const futureTransits = computePersonalTransits(western.planets, weatherFuture.dailyTransits);

  // Dominant element
  const elMap = western.elementDistribution;
  const domEl = (Object.entries(elMap) as [string, number][]).sort((a, b) => b[1] - a[1])[0]?.[0] || 'fire';
  const domElTr = domEl === 'fire' ? 'Ateş' : domEl === 'earth' ? 'Toprak' : domEl === 'air' ? 'Hava' : 'Su';

  const coreAuraTitle = `${sunNatal.tropicalSign.nameTr} Güneşi, ${moonNatal.tropicalSign.nameTr} Kalbi`;
  const coreAuraSummary = `İç dünyanda ${getSignAura(moonNatal.tropicalSign.element)} bir ruh taşıyorsun; dışarıya ise ${western.ascendant.sign.nameTr} duruşuyla çıkıyorsun. Haritanda ${strongestPlanet?.planetTr || 'Jüpiter'} ışığı çok gür yanıyor${
    activeYogas.length > 0 ? ` ve ${activeYogas[0].name.split('(')[0].trim()} senin yolunu kendiliğinden açan özel bir talih işareti bırakıyor` : ''
  }.`;

  const currentPeriodTitle = `${dashaNow.mahaLordTr} Ana Akışı içinde ${dashaNow.bhuktiLordTr} Mevsimi`;
  const currentPeriodTheme =
    (DASHA_NARRATIVE[dashaNow.mahaLord]?.presentStory || '') +
    ' ' +
    (DASHA_NARRATIVE[dashaNow.bhuktiLord]?.tone
      ? `Üstelik bu dönemde ara sahnede ${DASHA_NARRATIVE[dashaNow.bhuktiLord].tone} renkleri ağır basıyor.`
      : '');

  // ==================== PAST YEAR CHAPTERS ====================
  const isPastSadeSati = [12, 1, 2].includes(satPastFromMoon);
  const isNowSadeSati = [12, 1, 2].includes(satNowFromMoon);
  const pastDashaChanged =
    dashaPast.mahaLord !== dashaNow.mahaLord || dashaPast.bhuktiLord !== dashaNow.bhuktiLord;

  const pastYearThemes: AstrologicalChapterFact[] = [
    {
      id: 'past_dasha',
      horizon: 'past',
      kicker: 'Geçmişin Ana Rüzgarı',
      title: pastDashaChanged
        ? 'Eski bir dönem kapanıp direksiyon başka bir ele geçti'
        : `${dashaPast.bhuktiLordTr} atmosferinde yaşanan sınanma`,
      story:
        (DASHA_NARRATIVE[dashaPast.bhuktiLord]?.pastStory ||
          DASHA_NARRATIVE[dashaPast.mahaLord]?.pastStory ||
          'Geçen yıl hayatında önemli bir iç muhasebe yaşandı.') +
        (pastDashaChanged
          ? ` Ardından rüzgar yön değiştirerek seni bugün içinde bulunduğun ${dashaNow.bhuktiLordTr} atmosferine taşıdı.`
          : ''),
      astrologicalBasis: `${dashaPast.mahaLordTr} / ${dashaPast.bhuktiLordTr} dönemi`,
      advice: 'Geçen senenin seni yoran kısmı aslında sırtındaki gereksiz yükü atman içindi.',
      vibe: pastDashaChanged ? 'dönüştürücü' : 'akışkan',
    },
    {
      id: 'past_saturn_life',
      horizon: 'past',
      kicker: 'Ağırbaşlı Öğretmenin İzi',
      title: isPastSadeSati
        ? 'Kalbi ve sabrı terbiye eden o meşhur Sade Sati eşiği'
        : 'Hayatının belirli bir alanını ciddiyetle yeniden kurdun',
      story: isPastSadeSati
        ? 'Geçtiğimiz yıl ruhsal olarak kendini zaman zaman anlaşılmamış veya ağır bir sorumluluğun altında sıkışmış hissetmiş olabilirsin. Sadakatini ve sabrını ölçen, sahte destekleri eleyen bir dönemdi.'
        : `Geçen yıl hayatında ${HOUSE_LIFE_DOMAIN[satPastFromLagna]?.past || 'önemli sorumluluk alanların yeniden şekillendi'}. Kolay yoldan değil, alnının teriyle öğrendiğin bir süreçti.`,
      astrologicalBasis: isPastSadeSati ? 'Ay burcuna göre Sade Sati geçişi' : 'Satürn yaşam alanı geçişi',
      advice: 'O günlerde "neden bu kadar yavaş?" dediğin her şeyin aslında seni sağlamlaştırdığını şimdi fark ediyorsun.',
      vibe: 'dikkat',
    },
    {
      id: 'past_jupiter_gift',
      horizon: 'past',
      kicker: 'Geçen Senenin Görünmez Hediyesi',
      title: 'Zorluğun ortasında sana açılan nefes penceresi',
      story: `Her şeye rağmen geçen yıl ${HOUSE_LIFE_DOMAIN[jupPastFromLagna]?.past || 'sana umut veren bir destek kapısı aralandı'}. ${
        pastTransits[0]
          ? describeTransitFlavor(
              pastTransits[0].transitPlanetTr,
              pastTransits[0].natalPlanetTr,
              findNatalHouse(pastTransits[0].natalPlanetTr),
              pastTransits[0].nature
            )
          : 'İçindeki iyi niyet seni beklenmedik bir krizden zararsız çıkardı.'
      }`,
      astrologicalBasis: 'Jüpiter koruyucu geçişi ve geçmiş yıl açıları',
      advice: 'Geçmişte seni kurtaran o sezgiye bundan sonra da güven.',
      vibe: 'fırsat',
    },
  ];

  // ==================== TODAY CHAPTERS ====================
  const isWaxing = weatherToday.moonPhaseAngle <= 180;
  const todayTopTransit = todayTransits[0];
  const todaySecondTransit = todayTransits[1];

  const todayThemes: AstrologicalChapterFact[] = [
    {
      id: 'today_moon_pulse',
      horizon: 'today',
      kicker: 'Bugünün Ruh Hali',
      title: `${weatherToday.moonPhaseName.split('·')[0].trim()} ışığında kalbinin sesi`,
      story: `${describeDayWindow(moonNowFromMoon, isWaxing)} Bugün gökyüzünde ${weatherToday.dominantElement} havası baskın; ${
        weatherToday.retrogradePlanets.length > 0
          ? `bazı gezegenlerin geri viteste olması (${weatherToday.retrogradePlanets.join(', ')}) eski bir hatayı, yarım kalmış bir pürüzü veya aksayan iletişimi yeniden önüne getirebilir.`
          : 'gezegenlerin ileri akışı yeni adımlar atmak için önünü açık tutuyor.'
      }`,
      astrologicalBasis: `${weatherToday.moonSign} Ayı ve ${weatherToday.moonNakshatra.split('(')[0].trim()}`,
      advice:
        moonNowFromMoon === 8 || moonNowFromMoon === 12
          ? 'Bugün kimseyle inatlaşma; gözlemci kalırsan akşamüstü her şey kendiliğinden çözülür.'
          : 'Öğle saatlerine doğru kalbinden geçen samimi adımı at; akşam saatleri daha dingin akıyor.',
      vibe: moonNowFromMoon === 8 ? 'dikkat' : 'akışkan',
    },
    {
      id: 'today_personal_hit',
      horizon: 'today',
      kicker: 'Sana Özel Günlük İşaret',
      title: todayTopTransit
        ? `${todayTopTransit.transitPlanetTr} bugün senin ${todayTopTransit.natalPlanetTr} kapını çalıyor`
        : 'İçsel dengeni bulma günü',
      story: todayTopTransit
        ? `${describeTransitFlavor(
            todayTopTransit.transitPlanetTr,
            todayTopTransit.natalPlanetTr,
            findNatalHouse(todayTopTransit.natalPlanetTr),
            todayTopTransit.nature
          )} ${
            todaySecondTransit
              ? `Buna ek olarak ${describeTransitFlavor(
                  todaySecondTransit.transitPlanetTr,
                  todaySecondTransit.natalPlanetTr,
                  findNatalHouse(todaySecondTransit.natalPlanetTr),
                  todaySecondTransit.nature
                )}`
              : ''
          }`
        : `Bugün haritanla gökyüzü arasında sert bir çarpışma yok; kendi ritminde kalarak gününü bereketlendirebilirsin.`,
      astrologicalBasis: 'Bugünkü kişisel gezegen etkileşimleri',
      advice: 'Günün en verimli vakti öğle güneşi tepedeyken; ikindi ortasında ise ani sözlerden biraz geri dur.',
      vibe: todayTopTransit?.nature === 'Zorlayıcı' ? 'dikkat' : 'fırsat',
    },
  ];

  // ==================== FUTURE CHAPTERS ====================
  const futureDashaChanged =
    dashaFuture.mahaLord !== dashaNow.mahaLord || dashaFuture.bhuktiLord !== dashaNow.bhuktiLord;
  const futureTopTransit = futureTransits[0];

  const futureThemes: AstrologicalChapterFact[] = [
    {
      id: 'future_dasha_shift',
      horizon: 'future',
      kicker: 'Önümüzdeki Dönemin Büyük Sahnesi',
      title: futureDashaChanged
        ? `Yolun yönü değişiyor: ${dashaFuture.bhuktiLordTr} mevsimi kapıda!`
        : `${dashaNow.bhuktiLordTr} etkisinin meyve verme zamanı`,
      story: futureDashaChanged
        ? `Yakın gelecekte hayatının başrolü el değiştiriyor! ${
            DASHA_NARRATIVE[dashaFuture.bhuktiLord]?.futureStory ||
            'Yepyeni bir yaşam ritmi ve taze fırsatlar kapını çalıyor.'
          } Eski endişelerinin anlamını yitirdiği bir dönem başlıyor.`
        : DASHA_NARRATIVE[dashaNow.bhuktiLord]?.futureStory ||
          DASHA_NARRATIVE[dashaNow.mahaLord]?.futureStory ||
          'Önümüzdeki aylar istikrarlı bir büyüme vadediyor.',
      astrologicalBasis: `${dashaFuture.mahaLordTr} / ${dashaFuture.bhuktiLordTr} gelecek dönemi`,
      advice: 'Eski düzene tutunmaya çalışma; kapı aralandığında cesaretle içeri adım at.',
      vibe: 'fırsat',
    },
    {
      id: 'future_jupiter_blessing',
      horizon: 'future',
      kicker: 'Kısmet ve Genişleme Kapısı',
      title: 'Bereketin ve şansın yöneleceği alan',
      story: `Önümüzdeki aylarda önce ${HOUSE_LIFE_DOMAIN[jupHalfFromLagna]?.future || 'hayatında tatlı bir genişleme olacak'}, ardından yılın ilerleyen kısmında ${HOUSE_LIFE_DOMAIN[jupFutFromLagna]?.future || 'yepyeni bir fırsat penceresi açılacak'}. ${
        futureTopTransit
          ? describeTransitFlavor(
              futureTopTransit.transitPlanetTr,
              futureTopTransit.natalPlanetTr,
              findNatalHouse(futureTopTransit.natalPlanetTr),
              futureTopTransit.nature
            )
          : ''
      }`,
      astrologicalBasis: 'Gelecek aylardaki Jüpiter geçişi',
      advice: 'Özellikle mevsim dönümlerinde önüne gelen davet ve teklifleri hafife alma.',
      vibe: 'fırsat',
    },
    {
      id: 'future_saturn_anchor',
      horizon: 'future',
      kicker: 'Kalıcı İnşa ve Olgunlaşma',
      title: isNowSadeSati
        ? 'Sade Sati fırtınasının ardından gelen sarsılmaz olgunluk'
        : 'Emeklerinin kalıcı bir şekle bürünmesi',
      story: `Gelecekte ${HOUSE_LIFE_DOMAIN[satFutFromLagna]?.future || 'hayatının ana sütunu sağlamlaşacak'}. ${
        isNowSadeSati
          ? 'Şu sıralar seni zorlayan sorumluluklar seni öyle bir güçlendirecek ki, bir daha küçük meselelere takılmayacaksın.'
          : 'Bugün sabırla ektiğin tohumlar kısa süreli heves değil, uzun ömürlü bir düzen getirecek.'
      }`,
      astrologicalBasis: 'İlerleyen dönem Satürn yerleşimi',
      advice: 'Acele edenlerle yarışma; kalıcı olan her zaman senin tarafında kuruluyor.',
      vibe: 'dönüştürücü',
    },
  ];

  // ==================== LOVE & CAREER ====================
  const d9MarriageSign = vedic.d9LagnaSign.nameTr;
  const d10CareerSign = vedic.d10LagnaSign.nameTr;

  const loveThemes: AstrologicalChapterFact[] = [
    {
      id: 'love_core',
      horizon: 'love',
      kicker: 'Kalbinin Şifresi',
      title: `${venusNatal.tropicalSign.nameTr} zarafeti ve ${moonNatal.tropicalSign.nameTr} derinliği`,
      story: `Kalbinin derinliklerinde ${DASHA_NARRATIVE[dashaNow.bhuktiLord]?.loveCue || 'samimi ve güven veren bir bağ özlemi var.'} Evlilik ve uzun ömürlü ortaklık aynan olan derin haritanda ${d9MarriageSign} dokusu hakim; yani kalıcı bağında ruhsal olgunluk ve karşılıklı saygı belirleyici olur.${
        activeDoshas.some((d) => d.id === 'manglik' && !d.isCancelled)
          ? ' İçinde tutkulu ama zaman zaman keskin tepkiler verebilen bir ateş var; öfkeyi değil heyecanı paylaşan eş seni dengeler.'
          : ''
      }`,
      astrologicalBasis: 'Venüs, Ay ve Navamsa derin harita dokusu',
      advice: 'Kalbinden geçenleri susarak karşı tarafın tahmin etmesini bekleme; açık bir söz bağı mucize gibi yumuşatır.',
      vibe: 'akışkan',
    },
  ];

  const careerThemes: AstrologicalChapterFact[] = [
    {
      id: 'career_core',
      horizon: 'career',
      kicker: 'Kısmet ve İş Kapısı',
      title: `${d10CareerSign} mizacıyla çizilen meslek yolu`,
      story: `Kariyer haritanda ${d10CareerSign} karakteri baskın; bu da senin ${DASHA_NARRATIVE[dashaNow.mahaLord]?.careerCue || 'kendi alanında söz sahibi olma potansiyelini büyütüyor.'} ${
        jupiterNatal.house === 10 || jupiterNatal.house === 11 || jupiterNatal.house === 2
          ? 'Haritandaki Jüpiter konumu maddi genişleme ve saygınlık kapısını doğal olarak destekliyor.'
          : `${strongestPlanet?.planetTr || 'Güneş'} gücün iş hayatında en güvenilir silahın.`
      }${
        sensitivePlanet ? ` Yalnız ${sensitivePlanet.planetTr} alanındaki işlerde aşırı mükemmeliyetçilik ya da acelecilik yapmamaya özen göster.` : ''
      }`,
      astrologicalBasis: 'Dasamsa kariyer dokusu ve gezegen güç dengesi',
      advice: 'Kendi değerini ucuza satma; masaya oturduğunda emeğinin karşılığını net iste.',
      vibe: 'fırsat',
    },
  ];

  const numerology = buildNumerologyDossier(input.name || 'Misafir', input.birthDate);
  const karmicProfile = buildKarmicProfile(western, vedic);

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
    .filter((p) => p.id !== 'chiron')
    .map((p) => {
      const domain = HOUSE_DOMAIN_TITLES[p.house] || 'Yaşam Alanı';
      const dignityNote =
        p.dignity === 'Düşüş' || p.dignity === 'Zararlı'
          ? `${p.dignity} (zorlanan/yaralı konum — bu alanda sınanma ve hayal kırıklığı riski yüksek)`
          : p.dignity === 'Yönetici' || p.dignity === 'Yücelim'
          ? `${p.dignity} (çok güçlü konum)`
          : 'Dengeli';
      const retroNote = p.isRetrograde ? ', DOĞUMDA GERİ HAREKETTE (gecikme ve içe dönüklük)' : '';
      return `- ${p.nameTr}: ${p.tropicalSign.nameTr} burcunda | ${domain} | Durum: ${dignityNote}${retroNote}`;
    })
    .join('\n');

  const tightAspects = western.aspects.slice(0, 10);
  const hardAspects = tightAspects.filter((a) => a.nature === 'Zorlayıcı');
  const flowAspects = tightAspects.filter((a) => a.nature !== 'Zorlayıcı');
  const aspectsProjectionText = tightAspects
    .map((asp) => `- ${describeNatalAspectProjection(asp)}`)
    .join('\n');

  const shadowWarnings: string[] = [];
  if (hardAspects.length > 0) {
    hardAspects.slice(0, 3).forEach((a) => {
      shadowWarnings.push(
        `${a.planet1.nameTr} (${HOUSE_DOMAIN_TITLES[a.planet1.house]}) ile ${a.planet2.nameTr} (${HOUSE_DOMAIN_TITLES[a.planet2.house]}) arasında sert ${a.typeTr.split(' ')[0].toLowerCase()} gerilimi var.`
      );
    });
  }
  western.planets
    .filter((p) => p.dignity === 'Düşüş' || p.dignity === 'Zararlı')
    .forEach((p) => {
      shadowWarnings.push(
        `${p.nameTr}, ${p.tropicalSign.nameTr} burcunda ve ${HOUSE_DOMAIN_TITLES[p.house]} içinde zayıf/yaralı durumda (${p.dignity}).`
      );
    });
  if (isNowSadeSati) {
    shadowWarnings.push('Ay burcuna göre Satürn Sade Sati baskısı aktif: yalnızlık, gecikme ve sabır taşması riski veriyor.');
  }
  activeDoshas.forEach((d) => {
    if (!d.isCancelled) {
      shadowWarnings.push(`${d.name}: ${d.description.replace(/\d+\./g, 'ilgili')}`);
    }
  });
  const fragileHouses = houseStrengths.filter((h) => h.band === 'Kırılgan');
  if (fragileHouses.length > 0) {
    shadowWarnings.push(
      `Haritanın en kırılgan ve emek/dikkat isteyen yaşam alanları: ${fragileHouses
        .map((h) => `${h.domainTitle} (${h.signTr} kapısı)`)
        .join(', ')}.`
    );
  }
  const hardFutureTransits = futureTransits.filter((t) => t.nature === 'Zorlayıcı');
  if (hardFutureTransits.length > 0) {
    hardFutureTransits.slice(0, 2).forEach((t) => {
      shadowWarnings.push(
        `Gelecek dönem uyarısı: ${t.transitPlanetTr}, haritandaki ${t.natalPlanetTr} (${HOUSE_DOMAIN_TITLES[findNatalHouse(t.natalPlanetTr)]}) noktasına sert ${t.aspectNameTr} yapıyor.`
      );
    });
  }
  if (shadowWarnings.length === 0 && sensitivePlanet) {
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
    astroNumerologyBridge = `SENTEZ KÖPRÜSÜ (Numeroloji x Harita): ${numerology.numerologyShadowWarning} Haritandaki ${
      fragileHouses[0] ? fragileHouses[0].domainTitle : 'hassas evler'
    } bu yıl ekstra dikkat ve net sınır istiyor.`;
  }

  const todayHardHits = todayTransits
    .filter((t) => t.nature === 'Zorlayıcı')
    .map((t) => describeTransitFlavor(t.transitPlanetTr, t.natalPlanetTr, findNatalHouse(t.natalPlanetTr), t.nature));
  const futureHardHits = futureTransits
    .filter((t) => t.nature === 'Zorlayıcı')
    .map((t) => describeTransitFlavor(t.transitPlanetTr, t.natalPlanetTr, findNatalHouse(t.natalPlanetTr), t.nature));

  const locationLabel = input.location.district
    ? `${input.location.district}, ${input.location.city}`
    : input.location.city;

  const hellenisticProfile = buildHellenisticProfile(input, western);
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
  if (hardProgHit) {
    shadowWarnings.push(hardProgHit.meaning);
  }
  const hardMidHit = stellium.midpointHits.find((m) =>
    ['saturn', 'mars', 'pluto', 'uranus', 'ketu'].includes(m.hitPlanetId)
  );
  if (hardMidHit) {
    shadowWarnings.push(hardMidHit.bluntMeaning);
  }

  const promptDossierText = [
    `DANIŞAN TAM ADI: ${input.name || 'Misafir'} (Doğum yeri: ${locationLabel}${isTimeApproximate ? ', saat yaklaşık öğlen kabul edildi' : ''})`,
    `ASTROLOJİ KİMLİĞİ: Güneş ${sunNatal.tropicalSign.nameTr} (${HOUSE_DOMAIN_TITLES[sunNatal.house]}), Ay ${moonNatal.tropicalSign.nameTr} (${HOUSE_DOMAIN_TITLES[moonNatal.house]} · ${vedic.panchanga.nakshatraName}), Yükselen ${western.ascendant.sign.nameTr}, Tepe Noktası ${western.midheaven.sign.nameTr}, Baskın Element ${domElTr}.`,
    hellenisticProfile.promptSummary,
    stellium.promptSummary,
    karmicProfile.promptSummary,
    humanDesign.promptSummary,
    enneagram.promptSummary,
    ebced.promptSummary,
    `EV KAPILARI VE ALAN GÜCÜ (ASHTAKAVARGA):\n${houseStrengths
      .map((h) => `- ${h.domainTitle} (${h.signTr} burcunda): ${h.band}`)
      .join('\n')}`,
    `DOĞUM HARİTASI GEZEGEN YERLEŞİMLERİ (GERÇEK EVLER):\n${planetHousePlacementsText}`,
    `GERÇEK HARİTA İZDÜŞÜMLERİ (DOĞUMSAL AÇILAR — SERT VE DESTEKLEYİCİ):\n${aspectsProjectionText || '- Belirgin sıkı açı yok'}\n(Uyumlu akış sayısı: ${flowAspects.length > 0 ? 'mevcut' : 'az'}, Sert gerilim sayısı: ${hardAspects.length > 0 ? 'belirgin' : 'az'})`,
    `HARİTANIN GÖLGE, RİSK VE OLUMSUZ UYARILARI (ASLA SAKLAMA, DÜRÜSTÇE SÖYLE!):\n${shadowWarnings.map((w) => `- ${w}`).join('\n')}`,
    numerology.promptSummary,
    astroNumerologyBridge,
    `AKTİF VEDİK DÖNEM: ${dashaNow.mahaLordTr} ana döneminde, ${dashaNow.bhuktiLordTr} alt dönemi yaşanıyor. (${currentPeriodTheme})`,
    `AKTİF VEDİK İŞARETLER: ${activeYogas.map((y) => y.name).join(', ') || 'Özel koruyucu yoga yok; kendi emeğiyle ilerler.'} ${isNowSadeSati ? 'Ay burcuna göre Sade Sati sınavı aktif.' : ''}`,
    `GEÇEN YIL YAŞANAN GERÇEK GÖKYÜZÜ OLAYLARI:
- Numerolojik Geçen Yıl Döngüsü: ${numerology.pastPersonalYearStory}
${pastYearThemes.map((t) => `- ${t.title}: ${t.story}`).join('\n')}`,
    `BUGÜNÜN GERÇEK GÖKYÜZÜ OLAYLARI VE RİSKLERİ:
- Numerolojik Bu Yıl Döngüsü: ${numerology.currentPersonalYearStory}
${todayThemes.map((t) => `- ${t.title}: ${t.story} (Bugün enerjisi: ${weatherToday.dominantElement}, Ay fazı: ${weatherToday.moonPhaseName})`).join('\n')}
${todayHardHits.length > 0 ? `- BUGÜNÜN SERT UYARILARI:\n${todayHardHits.map((h) => `  * ${h}`).join('\n')}` : ''}`,
    `GELECEK DÖNEM GERÇEK GÖKYÜZÜ OLAYLARI VE RİSKLERİ (HEM FIRSAT HEM TEHLİKE):
- Numerolojik Gelecek Yıl Döngüsü: ${numerology.futurePersonalYearStory}
${futureThemes.map((t) => `- ${t.title}: ${t.story}`).join('\n')}
${futureHardHits.length > 0 ? `- GELECEĞİN SERT TRANSİT RİSKLERİ (OLUMLAMA YAPMA, UYAR!):\n${futureHardHits.map((h) => `  * ${h}`).join('\n')}` : `- GELECEKTE DİKKAT EDİLECEK ALAN: Satürn ${HOUSE_LIFE_DOMAIN[satFutFromLagna]?.future || 'sorumluluk alanında sınanma'} ve ${fragileHouses[0]?.domainTitle || 'hassas alan'}.`}`,
    `AŞK VE İLİŞKİ OKUMASI: ${loveThemes[0].story} | Ruh Dürtüsü: ${numerology.soulUrgeStory}`,
    `KARİYER VE KISMET OKUMASI: ${careerThemes[0].story}`,
  ].join('\n\n');

  return {
    personName: input.name || 'Misafir',
    isTimeApproximate,
    sunSignTr: sunNatal.tropicalSign.nameTr,
    moonSignTr: moonNatal.tropicalSign.nameTr,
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
    astroNumerologyBridge,
    pastYearThemes,
    todayThemes,
    futureThemes,
    loveThemes,
    careerThemes,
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
    watchOuts.push('Aradaki akış rahat görünse de Satürn/Plüton temasları yüzünden suskun kırgınlık biriktirme riskine dikkat edin.');
  }

  const karmicBonds =
    res.karmicBonds.length > 0
      ? res.karmicBonds
      : ['Haritalar arasında keskin bir Ay Düğümü/Satürn karmik kilidi görünmüyor; ilişki geçmiş borçtan çok bugünkü özgür seçiminize bağlı.'];

  const houseOverlays = res.crossOverlays.slice(0, 4).map((o) => o.meaning);

  const chemistrySummary = `${res.personAName} (${res.personAChart.planets.find((p) => p.id === 'sun')?.tropicalSign.nameTr} Güneşi, ${res.personAChart.planets.find((p) => p.id === 'moon')?.tropicalSign.nameTr} Ayı) ile ${res.personBName} (${res.personBChart.planets.find((p) => p.id === 'sun')?.tropicalSign.nameTr} Güneşi, ${res.personBChart.planets.find((p) => p.id === 'moon')?.tropicalSign.nameTr} Ayı) arasındaki Vedik uyum ${res.ashtakoota.verdict.toLowerCase()} seviyesinde. Ancak haritalar arası sert gerilim sayısı ${hardCount > 4 ? 'dikkat çekecek kadar yüksek' : 'yönetilebilir düzeyde'}.`;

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
