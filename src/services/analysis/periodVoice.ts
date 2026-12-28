import type { NatalPointId, SkyPlanet } from '../personalSignalEngine';

/**
 * Everyday words for the week and month readings. Each line belongs to one subject and one
 * planet, so the same contact reads differently for love and for money. Everything that lies
 * ahead is told as a possibility.
 */

export type PeriodAreaId = 'mood' | 'circle' | 'love' | 'money' | 'work' | 'body';

/** What may happen and what to do: first when the planet helps, then when it asks for care. */
type Voice = [easy: string, easyAct: string, hard: string, hardAct: string];

export const PERIOD_VOICE: Record<PeriodAreaId, Record<SkyPlanet, Voice>> = {
  mood: {
    sun: ['Kendine güvenin artabilir.', 'Ne istediğini söyle.', 'Görülmediğini hissedebilirsin.', 'Onay bekleme. Kendine bir iyilik yap.'],
    moon: ['İçin rahatlayabilir.', 'Sevdiğin birine vakit ayır.', 'Çabuk kırılabilirsin.', 'Bugün hissettiğine yarın karar ver.'],
    mercury: ['Kafan berraklaşabilir.', 'Aklındakileri yaz.', 'Düşünceler başını şişirebilir.', 'Akşam telefonu erken bırak.'],
    venus: ['Keyfin yerine gelebilir.', 'Güzel bir şeye yer aç.', 'İlgi bekleyip bulamayabilirsin.', 'Beklediğini açıkça iste.'],
    mars: ['İsteğin ve hızın artabilir.', 'Ertelediğin işe başla.', 'Sabrın azalabilir.', 'Cevap vermeden önce biraz yürü.'],
    jupiter: ['Umudun tazelenebilir.', 'Bir plan yap.', 'Fazla hevesle söz verebilirsin.', 'Söz vermeden önce bir gece bekle.'],
    saturn: ['Daha sakin ve kararlı hissedebilirsin.', 'Bir düzen kur ve koru.', 'Üstünde bir ağırlık olabilir.', 'Listeden bir işi sil.'],
    uranus: ['Sıkıntın birden dağılabilir.', 'Alıştığından farklı bir şey dene.', 'İçin içine sığmayabilir.', 'Ani kararı bir gün beklet.'],
    neptune: ['Hayal gücün ve sezgin açılabilir.', 'Müziğe, suya, sessizliğe yer aç.', 'Ne hissettiğini seçmek zorlaşabilir.', 'Kendini suçlama. Uyku ve sessizlik iyi gelir.'],
    pluto: ['İçindeki gücü fark edebilirsin.', 'Seni tutan bir şeyi bırak.', 'Bir konu aklından çıkmayabilir.', 'Güvendiğin birine anlat.'],
  },
  circle: {
    sun: ['Çevren seni fark edebilir.', 'Davete git.', 'Biri seninle yarışabilir.', 'Haklı çıkmaya çalışma.'],
    moon: ['Yakınların sana iyi gelebilir.', 'Birini ara.', 'Birinin sözüne alınabilirsin.', 'Ne demek istediğini sor.'],
    mercury: ['Haber ve mesaj çoğalabilir.', 'Beklettiğin mesajı yaz.', 'Bir söz yanlış anlaşılabilir.', 'Göndermeden bir daha oku.'],
    venus: ['Yeni ya da eski bir dost yaklaşabilir.', 'Buluşma teklifini sen yap.', 'Hatır için evet diyebilirsin.', 'Nazikçe hayır de.'],
    mars: ['Birlikte iş çıkarmak kolaylaşabilir.', 'Ekibi sen topla.', 'Komşu, kardeş ya da arkadaşla atışabilirsin.', 'Mesajla değil, yüz yüze konuş.'],
    jupiter: ['Yardım eden biri çıkabilir.', 'Yardım iste.', 'Çok kişiye yetişmeye çalışabilirsin.', 'Bu dönem iki kişiyi seç.'],
    saturn: ['Eski dostluklar sağlamlaşabilir.', 'Sözünü tut.', 'Biri uzak durabilir.', 'Zorlama. Kapıyı açık bırak.'],
    uranus: ['Beklemediğin biriyle tanışabilirsin.', 'Farklı bir ortama gir.', 'Bir plan son anda bozulabilir.', 'Yedek planın olsun.'],
    neptune: ['Birinin derdini söylemeden anlayabilirsin.', 'Dinle, öğüt verme.', 'Birini olduğundan iyi görebilirsin.', 'Söze değil, yaptığına bak.'],
    pluto: ['Sözün daha çok dinlenebilir.', 'Önemli konuyu şimdi aç.', 'Biri seni yönlendirmeye çalışabilir.', 'Sırrını az kişiyle paylaş.'],
  },
  love: {
    sun: ['İlgi sana dönebilir.', 'Kendini gizleme.', 'Kim haklı tartışması çıkabilir.', 'Kazanmayı değil, anlaşmayı seç.'],
    moon: ['Yakınlık kolaylaşabilir.', 'Sarıl, teşekkür et.', 'Küçük bir söz büyüyebilir.', 'Yorgunken konu açma.'],
    mercury: ['Güzel bir konuşma olabilir.', 'Merak ettiğini sor.', 'Aynı şeyi farklı anlayabilirsiniz.', 'Duyduğunu ona tekrar et.'],
    venus: ['Sevgi göstermek ve görmek kolaylaşabilir.', 'İlk adımı at.', 'Beklentiler çarpışabilir.', 'Ne istediğini kırmadan söyle.'],
    mars: ['Çekim artabilir.', 'Birlikte hareketli bir şey yapın.', 'Kıskançlık ya da öfke çıkabilir.', 'Ses yükselirse ara ver.'],
    jupiter: ['İlişkide rahat bir nefes gelebilir.', 'Birlikte bir plan yapın.', 'Büyük sözler havada kalabilir.', 'Sözden çok yapılana bak.'],
    saturn: ['Güven derinleşebilir.', 'Uzun vadeli konuyu konuş.', 'Aranıza mesafe girebilir.', 'Soğukluğu sor, tahmin etme.'],
    uranus: ['Beklenmedik bir yakınlık doğabilir.', 'Yeni bir şey deneyin.', 'Biriniz daha çok alan isteyebilir.', 'Alan ver, hesabını sorma.'],
    neptune: ['Romantik bir hava olabilir.', 'Küçük bir jest yap.', 'Gördüğün, olmasını istediğin olabilir.', 'Açık konuş, işaret arama.'],
    pluto: ['Bağınız derinleşebilir.', 'Sakladığın bir duyguyu paylaş.', 'Kontrol etmek isteyebilirsin.', 'Telefonuna değil, kendisine sor.'],
  },
  money: {
    sun: ['Emeğin fark edilebilir.', 'Karşılığını iste.', 'Gösteriş için harcayabilirsin.', 'Sepette bir gece beklet.'],
    moon: ['Ev için iyi bir alışveriş denk gelebilir.', 'Liste yap, öyle çık.', 'Canın sıkılınca harcayabilirsin.', 'Üzgünken alışveriş yapma.'],
    mercury: ['Hesap yapmak kolaylaşabilir.', 'Aboneliklerini gözden geçir.', 'Bir rakam gözden kaçabilir.', 'Faturayı ve sözleşmeyi iki kez oku.'],
    venus: ['Küçük bir maddi rahatlık olabilir.', 'Pazarlık et.', 'Keyfe fazla gidebilir.', 'Haftalık bir sınır koy.'],
    mars: ['Kazanmak için hız bulabilirsin.', 'Teklifini gönder.', 'Aceleyle harcayabilirsin.', 'Büyük alışverişi beklet.'],
    jupiter: ['Yeni bir gelir fikri doğabilir.', 'Teklifi dinle, hesabını yap.', 'Gider sandığından büyük çıkabilir.', 'Önce üst sınırını yaz.'],
    saturn: ['Düzenli birikim kolaylaşabilir.', 'Küçük ama sabit bir tutar ayır.', 'Bütçe daralabilir.', 'Önce zorunlu olanı öde.'],
    uranus: ['Beklemediğin bir ödeme ya da indirim olabilir.', 'Geleni hemen harcama.', 'Ani bir masraf çıkabilir.', 'Kenarda bir pay bırak.'],
    neptune: ['Yaratıcı bir işin para getirebilir.', 'Fikrini birine göster.', 'Şartlar belirsiz kalabilir.', 'Anlamadığın teklife girme.'],
    pluto: ['Eski bir hesabı kapatabilirsin.', 'Borç ve alacak listesi yap.', 'Para yüzünden güç çekişmesi olabilir.', 'Ortak parayı yazıya dök.'],
  },
  work: {
    sun: ['İşin görünür olabilir.', 'Yaptığını anlat.', 'Bir üstünle fikir ayrılığı olabilir.', 'Sonucu göster, tartışma.'],
    moon: ['İş ortamı yumuşayabilir.', 'Birine yardım et.', 'Ev ile iş arasında kalabilirsin.', 'Birini bugüne, birini yarına yaz.'],
    mercury: ['Görüşme ve yazışma hızlanabilir.', 'O e-postayı gönder.', 'Ayrıntı atlanabilir.', 'Tarihi ve ekleri kontrol et.'],
    venus: ['İşte uyum artabilir.', 'Destek iste.', 'Rahatlık isteği işi geciktirebilir.', 'Zor işi sabaha koy.'],
    mars: ['İş çıkarma gücün yükselebilir.', 'En zor işle başla.', 'Gerginlik ve acele hata yaptırabilir.', 'Bir işi bitirmeden ötekine geçme.'],
    jupiter: ['Büyüme fırsatı görebilirsin.', 'Başvur, sor, öner.', 'Gereğinden fazla iş üstlenebilirsin.', 'Yeni işe karşılık bir işi bırak.'],
    saturn: ['Emeğin yerini bulabilir.', 'Düzenini bozma.', 'Sorumluluk artabilir.', 'Süreyi baştan konuş.'],
    uranus: ['Yeni bir yöntem işini kolaylaştırabilir.', 'Bir aracı ya da yolu dene.', 'Görev ya da program değişebilir.', 'Önemli dosyanı yedekle.'],
    neptune: ['Yaratıcı fikirler gelebilir.', 'Aklına geleni not al.', 'Hedef bulanık olabilir.', 'Senden ne beklendiğini yazılı iste.'],
    pluto: ['Etkin artabilir.', 'Zor konuyu sen üstlen.', 'Güç çekişmesine girebilirsin.', 'Taraf olma, işi konuş.'],
  },
  body: {
    sun: ['Canlılığın artabilir.', 'Gün ışığına çık.', 'Kendini fazla zorlayabilirsin.', 'Bir gün tam dinlen.'],
    moon: ['Uyku ve iştah düzene girebilir.', 'Aynı saatte yat.', 'Uykun ve iştahın dalgalanabilir.', 'Akşamı sade tut.'],
    mercury: ['Kısa yürüyüşler kafanı açabilir.', 'Her gün yirmi dakika yürü.', 'Zihnin geç susabilir.', 'Yatmadan aklındakileri kâğıda dök.'],
    venus: ['Dinlenmek kolaylaşabilir.', 'Kendine bakım zamanı ayır.', 'Tatlıya ve keyfe kaçabilirsin.', 'Ölçüyü baştan koy.'],
    mars: ['Hareket isteğin artabilir.', 'Spor için iyi bir zaman.', 'Aceleyle kendini incitebilirsin.', 'Isınmadan başlama, sakin sür.'],
    jupiter: ['Kendini daha dinç hissedebilirsin.', 'Yeni bir alışkanlık başlat.', 'Yemekte ve işte ölçü kaçabilir.', 'Bir azalt, bir çoğaltma.'],
    saturn: ['Düzenli alışkanlık tutabilir.', 'Küçük başla, her gün yap.', 'Yorgunluk birikebilir.', 'Erken yat. Yükü paylaş.'],
    uranus: ['Yeni bir hareket biçimi iyi gelebilir.', 'Daha önce denemediğin bir spora bak.', 'Uyku düzenin bozulabilir.', 'Kahveyi öğleden sonra kes.'],
    neptune: ['Su, müzik ve nefes iyi gelebilir.', 'Günde on dakika sessiz kal.', 'Kendini halsiz hissedebilirsin.', 'Bol dinlen. Geçmezse hekime danış.'],
    pluto: ['Kötü bir alışkanlığı bırakmak kolaylaşabilir.', 'Tek bir alışkanlık seç.', 'Gerginliği bedeninde tutabilirsin.', 'Omzunu, çeneni gevşet. Yürü.'],
  },
};

/** A quick planet that crosses the house of a subject, when no contact says more. */
export const VISITOR: Partial<Record<SkyPlanet, string>> = {
  sun: 'Dikkatin bu konuda toplanabilir.',
  mercury: 'Bu konuda konuşma ve haber çoğalabilir.',
  venus: 'Bu konuda işler yumuşayabilir.',
  mars: 'Bu konuda hızlanabilir, çabuk da kızabilirsin.',
};

/** How the Moon of one day may feel, by the point of the birth chart it meets. */
export const DAY_MOOD: Record<NatalPointId, [easy: string, hard: string]> = {
  sun: ['Kendinle barışık olabilirsin.', 'İstediğinle hissettiğin çelişebilir.'],
  moon: ['Evde ve sevdiklerinle rahat edebilirsin.', 'Alıngan olabilirsin. Kendine yavaş davran.'],
  mercury: ['Derdini kolay anlatabilirsin.', 'Kafan dağılabilir. Önemli sözü sonraya bırak.'],
  venus: ['Sevgi görmek ve göstermek kolay olabilir.', 'İlgi bekleyebilirsin. Açıkça iste.'],
  mars: ['İş bitirecek gücü bulabilirsin.', 'Çabuk parlayabilirsin. Önce nefes al.'],
  jupiter: ['Neşen ve umudun yükselebilir.', 'Ölçüyü kaçırabilirsin.'],
  saturn: ['Sakin ve düzenli olabilirsin.', 'Yalnız ya da yorgun hissedebilirsin. Erken yat.'],
  asc: ['İnsanlara sıcak gelebilirsin.', 'Yüzünden her şey okunabilir. Kalabalığı azalt.'],
  mc: ['Yaptığın iş takdir görebilir.', 'İş, keyfini kaçırabilir. Akşamı kendine ayır.'],
};
