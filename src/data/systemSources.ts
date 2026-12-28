import type { SystemId } from './systemGuides';

/** Where the rules come from. Every address was opened while the rules were being checked. */
export interface Source {
  title: string;
  url: string;
}

export const SYSTEM_SOURCES: Record<SystemId, Source[]> = {
  western: [
    { title: 'Batlamyus, Tetrabiblos (Robbins çevirisi)', url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Ptolemy/Tetrabiblos/' },
  ],
  vedic: [
    { title: '27 Ay yıldızı: simge, koruyucu, yönetici', url: 'https://en.wikipedia.org/wiki/List_of_Nakshatras' },
    { title: 'Vimshottari dönemleri (Phaladeepika’ya dayanır)', url: 'https://en.wikipedia.org/wiki/Dasha_(astrology)' },
    { title: 'Sade Sati', url: 'https://en.wikipedia.org/wiki/Sade_Sati' },
    { title: 'Ev yöneticisinin on iki evdeki anlamı', url: 'https://vedicmarga.com/lagna-lord-in-12-houses/' },
    { title: 'Ruh gezegeni ve öteki göstergeler (Jaimini)', url: 'https://jagannathhora.com/chara-karakas-jaimini-complete-guide/' },
    { title: 'Beş büyük bağ: kuralları ve zayıflatan durumlar', url: 'https://satyori.com/jyotish/articles/pancha-mahapurusha-yoga/' },
    { title: 'Gajakesari bağı', url: 'https://dekhopanchang.com/en/learn/yoga/gajakesari' },
    { title: 'Tara Bala, dokuz yıldız adımı', url: 'https://jagannathhora.com/tara-bala-chandra-bala/' },
  ],
  chinese: [
    { title: 'Hong Kong Gözlemevi, 2027 güneş terimleri', url: 'https://www.hko.gov.hk/tc/gts/astron2027/files/HKO_almanac_2027.pdf' },
    { title: 'Dört Sütun hesabının adımları', url: 'https://h4x0r.github.io/stem-branch/algorithms/four-pillars' },
    { title: 'On gün ustasının simgeleri', url: 'https://www.masterseanchan.com/bazi-day-masters/' },
    { title: 'On tanrı: öz unsurla bağları', url: 'https://www.masterseanchan.com/bazi-ten-gods/' },
    { title: 'On tanrının anlamları', url: 'https://zodiaczen.pages.dev/learn/bazi/ten-gods/' },
    { title: 'Dalların içindeki gizli işaretler', url: 'https://zodiaczen.pages.dev/learn/bazi/twelve-earthly-branches/' },
    { title: 'Öz unsurun gücü nasıl ölçülür', url: 'https://zodiaczen.pages.dev/learn/bazi/strong-weak-day-master/' },
  ],
  maya: [
    { title: 'Smithsonian, Maya takvim sistemi', url: 'https://maya.nmai.si.edu/calendar/calendar-system' },
    { title: 'Smithsonian, günlerin anlamı', url: 'https://maya.nmai.si.edu/sites/default/files/resources/The%20Meaning%20of%20the%20Days%20in%20the%20Maya%20Sacred%20Calendar.pdf' },
  ],
  nucum: [
    { title: 'TDV İslâm Ansiklopedisi, Ay ve menzilleri', url: 'https://islamansiklopedisi.org.tr/ay-2' },
    { title: 'Salim Aydüz, Osmanlı Devleti’nde Müneccimbaşılık (Belleten)', url: 'https://belleten.gov.tr/tam-metin/46/tur' },
    { title: 'Firdaria: kaynakların karşılaştırması', url: 'https://stellium.readthedocs.io/en/stable/methodology/research/firdaria.html' },
    { title: 'Menzillerin kullanımı', url: 'https://lunarium.co.uk/articles/lunar-mansions' },
    { title: 'Agrippa’nın menzil listesi', url: 'https://www.yeatsvision.com/Mansions.html' },
  ],
  numerology: [{ title: 'Numeroloji: yöntemler ve eleştiriler', url: 'https://en.wikipedia.org/wiki/Numerology' }],
  hd: [{ title: 'Human Design: kökeni ve parçaları', url: 'https://en.wikipedia.org/wiki/Human_Design' }],
  enneagram: [
    { title: 'Hook ve arkadaşları, 104 çalışmanın derlemesi (2021)', url: 'https://pubmed.ncbi.nlm.nih.gov/33332604/' },
    { title: 'Enneagram Institute: merkezler, kanatlar ve oklar', url: 'https://enneagraminstitute.com/how-the-enneagram-system-works' },
    { title: 'Karıştırılan üçlü gruplar', url: 'https://finch-carrot-453p.squarespace.com/articles/the-harmonic-and-hornavian-triads' },
    { title: 'İlişki kurma üçlüleri', url: 'https://voice2live.substack.com/p/intro-object-relations' },
    { title: 'Kişilik Enneagramı: tarihçe ve eleştiriler', url: 'https://en.wikipedia.org/wiki/Enneagram_of_Personality' },
  ],
  ebced: [{ title: 'TDV İslâm Ansiklopedisi, Ebced', url: 'https://islamansiklopedisi.org.tr/ebced' }],
  iching: [
    { title: 'Üç para yöntemi ve olasılıkları', url: 'https://en.wikipedia.org/wiki/I_Ching_divination' },
    { title: 'Zhu Xi’nin okuma kuralları', url: 'https://russellcottrell.com/VirtualYarrowStalks/ChuHsiRules.htm' },
    { title: 'Altı çizginin yerleri', url: 'https://www.yijing.nl/structures/lines-2.htm' },
    { title: 'Ekrandaki para: Kaiyuan Tongbao', url: 'https://en.wikipedia.org/wiki/Kaiyuan_Tongbao' },
  ],
};

export const SCIENCE_SOURCE: Source = {
  title: 'Carlson, “A double-blind test of astrology”, Nature 1985',
  url: 'https://ui.adsabs.harvard.edu/abs/1985Natur.318..419C/abstract',
};
