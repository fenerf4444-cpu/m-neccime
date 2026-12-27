import type { WesternChartResult } from '../../types';

/** Suggestions that fit the child's age. Four bands: 0–2, 3–6, 7–12 and 13–17 years. */

type Element = 'Ateş' | 'Toprak' | 'Hava' | 'Su';
type ByAge = [baby: string, small: string, school: string, teen: string];
export type AgeBand = 0 | 1 | 2 | 3;

export const bandOf = (age: number): AgeBand => (age < 3 ? 0 : age < 7 ? 1 : age < 13 ? 2 : 3);

export const AGE_TIPS: Record<'feeling' | 'learning' | 'friends' | 'energy' | 'limits' | 'joy', Record<Element, ByAge>> = {
  feeling: {
    Ateş: ['Huysuzlanınca kucağında gezdir. Hareket onu yatıştırabilir.', 'Önce biraz zıplasın, sonra konuşun.', 'Kızgınlığı geçsin, sonra “Ne oldu?” diye sor.', 'Tartışmayı uzatma. Yarım saat sonra yeniden konuş.'],
    Toprak: ['Uyku ve beslenme saatini sabit tut.', 'Değişikliği bir gün önceden anlat.', 'Yeni bir durum için birlikte küçük bir plan yapın.', 'Hemen cevap bekleme. Düşünmesi için bir gün ver.'],
    Hava: ['Onunla bol bol konuş. Sesin ona iyi gelir.', 'Duyguların adını resimlerle öğretin.', '“Bugünün en komik anı neydi?” diye başla.', 'Araba yolculuğunda ya da yürürken konuşun. Göz göze olmak zor gelebilir.'],
    Su: ['Ağladığında önce sarıl, nedenini sonra ara.', 'Yatmadan önce sakin bir masal zamanı ayır.', 'Yanında sessizce otur. Anlatmasını bekle.', '“Hazır olduğunda dinlerim” de ve sözünü tut.'],
  },
  learning: {
    Ateş: ['Uzanıp alabileceği oyuncaklar koy. Hareket ederek keşfetsin.', 'Sayıları zıplayarak, renkleri koşarak öğrenin.', 'Çalışmayı 10-15 dakikalık parçalara böl.', 'Hedefi kendi koysun. Sen yalnız süreyi hatırlat.'],
    Toprak: ['Farklı dokular ver: kumaş, tahta, su.', 'Hamur, blok ve mutfak işleriyle öğretin.', 'Aynı konuyu farklı günlerde kısa kısa tekrar edin.', 'Haftalık düzenini kendisi yazsın.'],
    Hava: ['Şarkı söyle, kitap göster, adını söyleyerek nesneleri tanıt.', 'Her “neden?” sorusuna kısa bir cevap ver.', 'Öğrendiğini sana bir hikâye gibi anlatsın.', 'Konuyu bir arkadaşına anlatarak çalışsın.'],
    Su: ['Aynı ninniyi tekrarla. Tanıdık ses ona güven verir.', 'Yeni bilgiyi masal kahramanıyla anlat.', 'Konunun resmini çizmesini iste.', 'Müzik açık ya da kapalı, kendine uyan ortamı seçsin.'],
  },
  friends: {
    Ateş: ['Başka bebeklerle kısa süre yan yana oynasın.', 'Sıra bekleme oyunları oynayın.', 'Takım sporu ya da grup oyunu deneyin.', 'Arkadaşlarını eleştirmeden önce tanımaya çalış.'],
    Toprak: ['Tanıdık yüzlerle küçük buluşmalar yeter.', 'Kalabalık yerine bir arkadaşını eve çağırın.', 'Ortak bir uğraşı olan bir arkadaşla buluştur.', 'Az arkadaşı olmasını sorun gibi gösterme.'],
    Hava: ['Yüzüne bakarak konuş, sesine karşılık ver.', 'Birlikte uydurulan oyunlara alan aç.', 'Farklı gruplarla tanışacağı bir kursa bakın.', 'Çevrim içi arkadaşlıklarını merakla sor, sorgulama.'],
    Su: ['Yabancıya hemen verme. Önce senin kucağından baksın.', 'Üzüldüğünde ne olduğunu oyuncaklarla göstersin.', 'Kırıldığında ne duymak istediğini sor.', 'Anlattığını kimseye söyleme. Güveni böyle kurulur.'],
  },
  energy: {
    Ateş: ['Güvenli bir alanda bol bol emeklesin, yuvarlansın.', 'Her gün koşup oynayacağı bir zaman ayır.', 'Yarışı kendisiyle yapsın: “Dünden hızlı mısın?”', 'Haftada birkaç gün hareket edeceği bir uğraş seçsin.'],
    Toprak: ['Acele ettirmeden, kendi hızında denesin.', 'Bahçe ve mutfak gibi elle yapılan işler verin.', 'Uzun yürüyüş ya da bisiklet deneyin.', 'Dinlenmesine izin ver. Temposu yavaş ama dayanıklı.'],
    Hava: ['Çok ses ve ışık varsa sessiz bir köşeye geçin.', 'Oyunu sık sık değiştirmesine izin ver.', 'Ekransız, sakin bir mola saati belirleyin.', 'Uyku öncesi telefonu birlikte bırakın.'],
    Su: ['Ilık bir banyo ve hafif müzik deneyin.', 'Dans ederek ya da suda oynayarak hareket etsin.', 'Yüzme ya da müzikli bir spor deneyin.', 'İsteksiz gününde zorlamadan kısa bir yürüyüş teklif et.'],
  },
  limits: {
    Ateş: ['Tehlikeli şeyi kaldır, yerine başka bir şey ver.', 'İki seçenek sun: “Ayakkabı mı önce, mont mu?”', 'Kuralın nedenini tek cümleyle söyle.', 'Kuralı pazarlığa aç, ama sonucu net olsun.'],
    Toprak: ['Her gün aynı sıra: banyo, masal, uyku.', 'Aynı kuralı her gün aynı biçimde uygula.', 'Sorumluluğunu bir çizelgeye yazın.', 'Verdiğin sözü tut. Kuraldan önce buna bakar.'],
    Hava: ['Yumuşak bir “hayır” de, sonra dikkatini başka yere çek.', 'Kuralı bir oyuna ya da şarkıya çevir.', 'Bir ev kuralını birlikte yazın.', 'Karşı çıkışını dinle. Haklı olduğu yeri kabul et.'],
    Su: ['Sesini yükseltme. Tonundan etkilenir.', 'Sınırı sakin söyle, sonra sarıl.', 'Kuralı yalnızken konuş, başkasının yanında değil.', 'Önce onu anladığını söyle, sonra sınırı.'],
  },
  joy: {
    Ateş: ['Çıkardığı sese sen de karşılık ver. Birlikte gülün.', 'Küçük bir gösteri yapsın, sen de izle.', 'Bu hafta ilk kez yapacağı bir şey seçsin.', 'Bir işi baştan sona o yönetsin.'],
    Toprak: ['Birlikte dokunun, tadın, koklayın.', 'Birlikte bir tohum ekin.', 'Eliyle bir şey yapıp bitirsin, evde sergileyin.', 'Emeğinin karşılığını göreceği bir iş bulsun.'],
    Hava: ['Ce-ee oyunu oynayın.', 'Bir “merak kutusu” yapın.', 'Bir merak defteri tutsun.', 'İlgilendiği konuyu sana öğretsin.'],
    Su: ['Göz göze, sakin bir zaman ayır.', 'Birlikte hayalî bir dünya kurun.', 'Duygusuna uygun bir şarkı ya da resim seçsin.', 'Üretmesi için ona ait bir köşe bırak.'],
  },
};

export const RHYTHM_BABY = 'Yeni yere tanıdık bir oyuncak ya da battaniye götür. Önce kucağında kalsın.';

const POINT: Record<string, string> = {
  sun: 'Kendine güveni', moon: 'Duyguları', mercury: 'Düşünme ve konuşma biçimi', venus: 'Sevgisini gösterme biçimi', mars: 'Enerjisi',
};
const TOUCH: Record<string, { easy: [string, string]; hard: [string, string] }> = {
  jupiter: { easy: ['bol ve neşeli olabilir', 'Heyecanına ortak ol.'], hard: ['bazen ölçüyü aşabilir', 'Coşkusunu kesme, yalnız sınırını göster.'] },
  saturn: { easy: ['sakin ve dayanıklı olabilir', 'Sabrını fark et ve söyle.'], hard: ['zaman zaman tutuk kalabilir', 'Kendine sert davranabilir. Çabasını sık sık gör.'] },
  uranus: { easy: ['özgün ve hızlı olabilir', 'Farklı yolunu denemesine izin ver.'], hard: ['birden değişebilir', 'Ani çıkışında sakin kal. Fırtına çabuk geçer.'] },
  neptune: { easy: ['hayal gücüyle beslenir', 'Müzik, resim ve masala yer aç.'], hard: ['bazen bulanıklaşabilir', 'Tek ve net bir şey söyle. Tekrar etmekten çekinme.'] },
  pluto: { easy: ['derin ve kararlı olabilir', 'Merakının peşinden gitmesine izin ver.'], hard: ['çok yoğun yaşanabilir', 'Küçümseme. “Bu sana büyük geldi” de ve yanında kal.'] },
};

export interface ChildTrait {
  text: string;
  tip: string;
  basis: string;
}

/** The two closest contacts between a personal planet and a slower one: what sets this child apart. */
export function traitsOf(chart: WesternChartResult, timeUnknown: boolean): ChildTrait[] {
  const seen = new Set<string>();
  return chart.aspects
    .map((a) => (POINT[a.planet1.id] ? { a, own: a.planet1, other: a.planet2 } : { a, own: a.planet2, other: a.planet1 }))
    .filter(({ a, own, other }) => POINT[own.id] && TOUCH[other.id] && a.orb <= 4 && !(timeUnknown && own.id === 'moon'))
    .sort((x, y) => x.a.orb - y.a.orb)
    .filter(({ own }) => !seen.has(own.id) && seen.add(own.id))
    .slice(0, 2)
    .map(({ a, own, other }) => {
      const helps = a.nature === 'Uyumlu' || (a.nature === 'Nötr' && other.id === 'jupiter');
      const [text, tip] = TOUCH[other.id][helps ? 'easy' : 'hard'];
      return {
        text: `${POINT[own.id]} ${text}.`,
        tip,
        basis: `${own.nameTr} ile ${other.nameTr} ${a.typeTr.replace(/\s*\(.*/, '').toLocaleLowerCase('tr-TR')} (${a.orb.toFixed(1).replace('.', ',')}°)`,
      };
    });
}
