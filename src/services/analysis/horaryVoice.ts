import type { FortuneDossier } from '../../types';
import type { HoraryLean, HoraryTopicId } from './horary';
import { rulerIdOf } from './lifeAreas';

/** Everyday words for a question chart. Every line is picked by a calculated planet, house or leaning. */

type Classical = 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn';
/** What it looks like, what it means, the first step. */
type Voice = [headline: string, plain: string, step: string];

export const TOPIC_VOICE: Record<HoraryTopicId, Record<HoraryLean, Voice>> = {
  love: {
    for: ['Yakınlaşma ihtimali güçlü', 'İki tarafı birleştiren işaretler ağır basıyor.', 'İlk mesajı sen at. Kısa ve sıcak olsun.'],
    mixed: ['İlgi var, netlik yok', 'Bir yan yaklaşıyor, bir yan bekliyor.', 'Tahmin etme. Ne istediğini tek cümleyle sor.'],
    against: ['Şu an mesafe ağır basıyor', 'Haritada araya giren işaretler daha çok.', 'Israr etme. Bir süre kendine dön, sonra yeniden bak.'],
  },
  work: {
    for: ['İşte yol açık görünüyor', 'Seninle bu iş arasındaki işaretler destekliyor.', 'Başvurunu ya da teklifini takip et. Kendini hatırlat.'],
    mixed: ['İş henüz karara bağlanmamış', 'Destek de var, engel de. Eksik bir bilgi olabilir.', 'Karar verecek kişiye tek net soru sor.'],
    against: ['Bu iş şu hâliyle zorluyor', 'Zorlayan işaretler daha çok. Kapanmış demek değil.', 'Şartını ya da zamanını değiştir. İkinci seçeneğini hazırla.'],
  },
  money: {
    for: ['Para tarafı destek görüyor', 'Kazancını anlatan işaretler ağır basıyor.', 'Alacağını iste. Gelen parayı hemen harcama.'],
    mixed: ['Para var, akışı düzensiz', 'Kolaylaştıran da var, sızdıran da.', 'Önce bir haftalık giderini yaz. Kararı sonra ver.'],
    against: ['Parada temkin zamanı', 'Zorlayan işaretler daha çok. Şimdi korumak, büyütmekten kolay.', 'Büyük harcamayı beklet. Önce açığını kapat.'],
  },
  home: {
    for: ['Ev konusu yoluna giriyor', 'Seninle ev arasındaki işaretler destekliyor.', 'Yeri bir kez daha gör. Şartları yazılı iste.'],
    mixed: ['Ev konusunda eksik bir parça var', 'İstek var, ama bir şart henüz oturmamış.', 'Masrafı ve süreyi netleştir. Sonra karar ver.'],
    against: ['Bu ev şu an zorluyor', 'Engelleyen işaretler daha çok.', 'Acele kapora verme. Bir seçenek daha bak.'],
  },
  study: {
    for: ['Emeğin karşılık bulabilir', 'Öğrenme tarafındaki işaretler destekliyor.', 'En zayıf konuna bugün yarım saat ayır.'],
    mixed: ['Sonuç emeğine bakıyor', 'Olur da, olmaz da. Belirleyen hazırlığın.', 'Eksiğini tek maddeyle yaz. Oradan başla.'],
    against: ['Bu yol şimdilik dik', 'Zorlayan işaretler daha çok. Hazırlık ya da yöntem değişmeli.', 'Bilen birinden yardım iste. Yedek tercihini belirle.'],
  },
  travel: {
    for: ['Yolun açık görünüyor', 'Yolculuğu destekleyen işaretler ağır basıyor.', 'Belgelerini ve saatini bugünden kontrol et.'],
    mixed: ['Yol var, plan değişebilir', 'Bir kısmı akıyor, bir kısmı takılıyor.', 'İptal edilebilir bilet seç. Araya boş zaman koy.'],
    against: ['Bu plan şu an zorluyor', 'Geciktiren işaretler daha çok.', 'Tarihi esnet ya da rotayı sadeleştir.'],
  },
  deal: {
    for: ['Ortak zemin var', 'İki tarafı birleştiren işaretler ağır basıyor.', 'Kimin ne yapacağını yazıya dökün.'],
    mixed: ['Anlaşma var, şartlar eksik', 'Niyet görünüyor. Ayrıntı henüz oturmamış.', 'Para, süre ve ayrılma şartını baştan konuş.'],
    against: ['Beklentiler aynı yerde değil', 'Zorlayan işaretler daha çok.', 'İmzayı beklet. Önce küçük bir işle dene.'],
  },
  lost: {
    for: ['Bulma ihtimalin yüksek', 'Seninle eşyan arasındaki işaretler destekliyor.', 'Son kullandığın yere dön. Oradan başla.'],
    mixed: ['İz var, ama silik', 'İşaretler ne tam destekliyor ne kapatıyor.', 'O günü saat saat yaz. Boş kalan saate bak.'],
    against: ['Hemen çıkmayabilir', 'Zorlayan işaretler daha çok.', 'Birine sor, haber bırak. Önemliyse yedeğini hazırla.'],
  },
  child: {
    for: ['Çocuğun için destek var', 'Kolaylaştıran işaretler ağır basıyor.', 'Attığı küçük adımı fark et ve ona söyle.'],
    mixed: ['Zamana ihtiyacı var', 'Kolay gelen de var, zorlayan da.', 'Ona ne istediğini sor. Cevabını sonuna kadar dinle.'],
    against: ['Şu an ona ağır gelebilir', 'Zorlayan işaretler daha çok.', 'Beklentiyi küçült. Yanında olduğunu göster.'],
  },
  friend: {
    for: ['Aranız ısınabilir', 'Yakınlaştıran işaretler ağır basıyor.', 'Bir kahve teklif et. Eski konuyu hemen açma.'],
    mixed: ['Araya bir yanlış anlama girmiş olabilir', 'Bağ duruyor, söz eksik kalmış.', 'Kırıldığın tek şeyi suçlamadan söyle.'],
    against: ['Şu an mesafe var', 'Uzaklaştıran işaretler daha çok.', 'Zorlama. Kapını açık bırak, gerisini zamana ver.'],
  },
};

/** The planet that stands for the asker describes how they come to the question. */
export const ASKER_MOOD: Record<Classical, string> = {
  sun: 'Net bir cevap istiyorsun.',
  moon: 'Bu konuya aklınla değil, duygunla bakıyorsun.',
  mercury: 'Konuyu zihninde tekrar tekrar tartıyorsun.',
  venus: 'Kimse kırılmadan çözülsün istiyorsun.',
  mars: 'Beklemek sana zor geliyor.',
  jupiter: 'Umudun yüksek, büyük düşünüyorsun.',
  saturn: 'Temkinlisin, kötü ihtimali de hesaplıyorsun.',
};
export const ASKER_PLACE: Record<number, string> = {
  1: 'Karar senin elinde.', 2: 'Aklının bir köşesinde para ve güvence var.', 3: 'Bir haber ya da konuşma bekliyorsun.',
  4: 'Evin ve ailen bu kararda ağır basıyor.', 5: 'Bunu gönlünle istiyorsun.', 6: 'Günlük yükün seni yoruyor olabilir.',
  7: 'Gözün karşı tarafta. Kendi isteğini unutma.', 8: 'Güven ya da ortak para seni düşündürüyor.', 9: 'Büyük resme bakıyorsun, ayrıntıyı atlama.',
  10: 'Sonucun nasıl görüneceği senin için önemli.', 11: 'Çevrenin fikri seni etkiliyor.', 12: 'Söylemediğin bir çekincen olabilir.',
};
/** Where the planet of the matter stands says where the knot is. */
export const MATTER_PLACE: Record<number, string> = {
  1: 'Konu sana doğru geliyor. İlk söz sende.', 2: 'Düğüm parada ya da değer biçmede.', 3: 'Cevap bir mesajda, evrakta ya da konuşmada.',
  4: 'Konunun kökü evde, ailede ya da geçmişte.', 5: 'İşin içinde gönül ve biraz risk var.', 6: 'Önce günlük emek ve ayrıntı istiyor.',
  7: 'Karar büyük ölçüde karşındaki kişide.', 8: 'İşin içinde ortak para, borç ya da güven var.', 9: 'Uzak bir yer, eğitim ya da bir uzman işe karışıyor.',
  10: 'Yetkili birinin sözü önemli.', 11: 'Bir arkadaş ya da çevren yardımcı olabilir.', 12: 'Henüz görmediğin bir yanı var. Acele etme.',
};
export const MOON_EVENT: Record<Exclude<Classical, 'moon'>, string> = {
  sun: 'net bir karar ya da yetkili biri', mercury: 'bir haber, mesaj ya da evrak', venus: 'güzel bir söz ya da uzlaşma',
  mars: 'bir tartışma ya da acele', jupiter: 'bir destek ya da fırsat', saturn: 'bir gecikme ya da sorumluluk',
};

const WAY: Record<number, string> = {
  1: 'kendi girişiminden', 2: 'düzenli kazançtan ve sabırdan', 3: 'konuşmaktan ve öğrenmekten', 4: 'evinden ve ailenden',
  5: 'yaratıcılığından ve cesaretinden', 6: 'her gün verdiğin emekten', 7: 'doğru kişiyle ortaklıktan', 8: 'paylaşmaktan ve güvenden',
  9: 'eğitimden ve uzaklardan', 10: 'mesleğinden ve adından', 11: 'çevrenden ve dostlarından', 12: 'geri planda sakince çalışmaktan',
};

export interface NatalView {
  text: string;
  basis: string;
}

/** What the person's own birth chart says about the subject; needs houses, so a known birth time. */
export function natalViewOf(dossier: FortuneDossier, house: number): NatalView | null {
  if (dossier.isTimeApproximate) return null;
  const { houses, planets } = dossier.westernChart;
  const sign = houses.find((h) => h.house === house)!.sign;
  const ruler = planets.find((p) => p.id === rulerIdOf(sign.ruler))!;
  const strong = ruler.dignity === 'Yönetici' || ruler.dignity === 'Yücelim';
  const weak = ruler.dignity === 'Düşüş' || ruler.dignity === 'Zararlı';
  return {
    text: `Bu konuda gücünü ${WAY[ruler.house]} alıyorsun.${strong ? ' Bu yanın güçlü, ona güven.' : weak ? ' Bu yanın emek istiyor, acele etme.' : ''}`,
    basis: `Doğum haritanda ${house}. ev ${sign.nameTr} burcunda, yöneticisi ${ruler.nameTr} ${ruler.house}. evde`,
  };
}
