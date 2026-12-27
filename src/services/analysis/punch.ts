import type { AspectKind, NatalPointId, SkyPlanet, TransitWindow } from '../personalSignalEngine';

/** Everyday words for a calculated contact: what it is about, what happens, what to do. */

const TOPIC: Record<NatalPointId, string> = {
  sun: 'Özgüven', moon: 'Duygular', mercury: 'İletişim', venus: 'Aşk ve para', mars: 'Enerji',
  jupiter: 'Hedefler', saturn: 'Sorumluluk', asc: 'Duruşun', mc: 'İş',
};

const EFFECT: Record<SkyPlanet, Record<AspectKind, [string, string]>> = {
  sun: { soft: ['Işık sende.', 'Kendini göster.'], hard: ['Yüzleşme var.', 'Net konuş, kırma.'], conj: ['Sahne senin.', 'Ne istediğini söyle.'] },
  moon: { soft: ['İçin rahatlıyor.', 'Sevdiklerine zaman ayır.'], hard: ['Kolay kırılabilirsin.', 'Önce dinlen, sonra konuş.'], conj: ['Duyguların yükseliyor.', 'Hissettiğini saklama.'] },
  mercury: { soft: ['İyi bir konuşma yakın.', 'O mesajı yaz.'], hard: ['Yanlış anlaşılabilirsin.', 'Göndermeden bir daha oku.'], conj: ['Konuşma zamanı.', 'Aklındakini söyle.'] },
  venus: { soft: ['Kalpler yumuşuyor.', 'Gönül al.'], hard: ['Beklentiler çatışıyor.', 'Ne istediğini açıkça söyle.'], conj: ['Sevgi öne çıkıyor.', 'Keyfe yer aç.'] },
  mars: { soft: ['Hızlanıyorsun.', 'İlk adımı at.'], hard: ['Sinirler geriliyor.', 'Cevap vermeden önce bekle.'], conj: ['İçinde ateş yanıyor.', 'Gücünü tek işe ver.'] },
  jupiter: { soft: ['Kapı açılıyor.', 'İstediğini söyle.'], hard: ['Fazlası zarar.', 'Söz vermeden önce hesapla.'], conj: ['Büyüme zamanı.', 'Tek hedef seç, ona yüklen.'] },
  saturn: { soft: ['Emeğin karşılık buluyor.', 'Düzenini bozma.'], hard: ['Yük artıyor.', 'Bir işi bırak.'], conj: ['Temel yeniden atılıyor.', 'Acele etme, sağlam kur.'] },
  uranus: { soft: ['Yeni bir yol açılıyor.', 'Farklı olanı dene.'], hard: ['Sürprize hazır ol.', 'Yedek planın olsun.'], conj: ['Eski düzen değişiyor.', 'Neyin kalacağını sen seç.'] },
  neptune: { soft: ['Sezgin güçlü.', 'Aklına geleni yaz.'], hard: ['Ortalık sisli.', 'İmzadan önce iki kez oku.'], conj: ['Netlik azalıyor.', 'Büyük kararı beklet.'] },
  pluto: { soft: ['Güçleniyorsun.', 'Ertelediğin işi başlat.'], hard: ['İnatlaşma büyüyebilir.', 'Her savaşa girme.'], conj: ['Bir devir kapanıyor.', 'Biteni bırak.'] },
};

export interface Punch {
  topic: string;
  what: string;
  act: string;
}

export function punchOf(w: Pick<TransitWindow, 'transitId' | 'natalId' | 'kind'>): Punch {
  const [what, act] = EFFECT[w.transitId][w.kind];
  return { topic: TOPIC[w.natalId], what, act };
}
