import type { ComparedBody } from '../services/magazineTwinEngine';

export interface NotableStory {
  /** The placement that stands for this side of a person. */
  about: ComparedBody;
  text: string;
}

/**
 * Two well-known facts about every notable. A fact is offered as something in common only when the
 * placement it stands for is really shared; otherwise it is told as a fact about them alone.
 *
 * Checked in December 2026 against Wikipedia and, where it was silent, news and museum pages. Check a
 * new or changed fact the same way before adding it.
 */
export const NOTABLE_STORIES: Record<string, NotableStory[]> = {
  'ataturk': [
    { about: 'saturn', text: 'Bitmiş denen bir ülkeden yeni bir cumhuriyet kurdu.' },
    { about: 'mercury', text: 'Cephede bile kitap okurdu. Binlerce kitaplık bir kütüphane bıraktı.' },
  ],
  'albert-einstein': [
    { about: 'mercury', text: 'Bir ışık huzmesine binsem ne görürüm diye merak etti. Fizik değişti.' },
    { about: 'saturn', text: 'İş bulamayınca patent ofisine girdi. En büyük fikirleri orada çıktı.' },
  ],
  'frida': [
    { about: 'moon', text: 'Kazadan sonra yatağa mahkûm kaldı. Tavana ayna astırıp kendini çizdi.' },
    { about: 'venus', text: 'Diego Rivera ile evlendi, boşandı, bir yıl sonra yine evlendi.' },
  ],
  'lionel-messi': [
    { about: 'saturn', text: 'Çocukken büyüme hormonu tedavisi gördü. Kısa dediler, dünyanın en iyisi oldu.' },
    { about: 'mars', text: 'Millî takımı bıraktım dedi, geri döndü ve Dünya Kupası\'nı aldı.' },
  ],
  'monroe': [
    { about: 'sun', text: 'Çocukluğu yetimhanede ve koruyucu ailelerde geçti. Dünyanın en ünlü yüzü oldu.' },
    { about: 'mars', text: 'Stüdyoya kafa tuttu, kendi yapım şirketini kurdu.' },
  ],
  'tesla': [
    { about: 'mercury', text: 'Makinelerini önce zihninde çalıştırır, sonra yapardı.' },
    { about: 'sun', text: 'Edison\'un yanından ayrıldı, kendi elektriğiyle dünyayı aydınlattı.' },
  ],
  'abraham-lincoln': [
    { about: 'saturn', text: 'Seçim üstüne seçim kaybetti. Sonunda başkan oldu.' },
    { about: 'mercury', text: 'Gettysburg\'da birkaç dakika konuştu. O konuşma tarihe geçti.' },
  ],
  'winston-churchill': [
    { about: 'mars', text: 'Savaşın en karanlık günlerinde "Asla teslim olmayacağız" dedi.' },
    { about: 'mercury', text: 'Hem ülke yönetti hem yazdı. Nobel Edebiyat Ödülü aldı.' },
  ],
  'franklin-d-roosevelt': [
    { about: 'saturn', text: '39 yaşında felç geçirdi. Yine de dört kez başkan seçildi.' },
    { about: 'moon', text: 'Radyodan halkla sohbet eder gibi konuştu, korkuyu dağıttı.' },
  ],
  'mahatma-gandhi': [
    { about: 'mars', text: 'Silah kullanmadan bir imparatorluğa kafa tuttu.' },
    { about: 'saturn', text: 'Tuz vergisine karşı yaklaşık 390 kilometre yürüdü.' },
  ],
  'charles-de-gaulle': [
    { about: 'mars', text: 'Ülkesi teslim oldu, o olmadı. Londra\'dan direniş çağrısı yaptı.' },
    { about: 'sun', text: 'Hep Fransa adına konuştu, kimsenin gölgesinde durmadı.' },
  ],
  'john-f-kennedy': [
    { about: 'sun', text: 'Ay\'a gideceğiz dedi. Kolay olduğu için değil, zor olduğu için.' },
    { about: 'mars', text: 'Savaşta teknesi battı. Yaralı arkadaşını yüzerek kurtardı.' },
  ],
  'nelson-mandela': [
    { about: 'saturn', text: '27 yıl hapis yattı. Çıkınca intikam değil barış istedi.' },
    { about: 'moon', text: 'Kendini hapseden düzenin insanlarıyla aynı masaya oturdu.' },
  ],
  'indira-gandhi': [
    { about: 'sun', text: 'Hindistan\'ın ilk ve tek kadın başbakanı oldu.' },
    { about: 'saturn', text: 'Seçimi ağır kaybetti, üç yıl sonra geri döndü.' },
  ],
  'margaret-thatcher': [
    { about: 'mars', text: 'Ona "Demir Leydi" lakabını Sovyetler taktı. O da sahiplendi.' },
    { about: 'saturn', text: 'Bakkal kızıydı. 11 yıl başbakan kaldı.' },
  ],
  'mikhail-gorbachev': [
    { about: 'mercury', text: 'Reagan\'la masaya oturdu. Soğuk Savaş\'ın bitmesinde payı büyük.' },
    { about: 'sun', text: 'Kimsenin dokunamadığı düzeni değiştirmeye cesaret etti.' },
  ],
  'angela-merkel': [
    { about: 'mercury', text: 'Siyasetten önce kuantum kimyası doktorası yaptı.' },
    { about: 'saturn', text: 'Acele etmedi, bağırmadı. 16 yıl Almanya\'yı yönetti.' },
  ],
  'barack-obama': [
    { about: 'mercury', text: 'Bir kongre konuşması onu bir gecede ülkeye tanıttı.' },
    { about: 'sun', text: '"Yapabiliriz" dedi, ABD\'nin ilk siyah başkanı oldu.' },
  ],
  'elizabeth-ii': [
    { about: 'saturn', text: '25 yaşında tahta çıktı. 70 yıl boyunca görevini bırakmadı.' },
    { about: 'mars', text: 'Savaşta orduya katıldı, şoförlük ve motor tamirciliği öğrendi.' },
  ],
  'diana-princess-of-wales': [
    { about: 'moon', text: 'AIDS hastasının elini eldivensiz sıktı. Hastalığa bakış değişmeye başladı.' },
    { about: 'mars', text: 'Mayın tarlasında yürüdü, bütün kameraları oraya çevirdi.' },
  ],
  'martin-luther-king-jr': [
    { about: 'mercury', text: '"Bir hayalim var" bölümü hazırladığı metinde yoktu. O an içinden geldi.' },
    { about: 'mars', text: 'Şiddete şiddetle değil, yürüyerek cevap verdi.' },
  ],
  'eva-peron': [
    { about: 'sun', text: 'Yoksul bir köyden çıktı, ülkenin first lady\'si oldu.' },
    { about: 'moon', text: 'Yoksullar ona "Evita" dedi, kendinden saydı.' },
  ],
  'benazir-bhutto': [
    { about: 'mars', text: 'Hapisten ve sürgünden geçti, yine de meydanlara döndü.' },
    { about: 'sun', text: '35 yaşında Pakistan\'ın ilk kadın başbakanı oldu.' },
  ],
  'marie-curie': [
    { about: 'saturn', text: 'Kız diye üniversiteye alınmadı. İki Nobel kazandı.' },
    { about: 'venus', text: 'Aşkını laboratuvarda buldu, ilk Nobel\'ini eşiyle paylaştı.' },
  ],
  'charles-darwin': [
    { about: 'saturn', text: 'Kuramını yaklaşık 20 yıl bekletti. Başkası aynı fikri yazınca yayımladı.' },
    { about: 'mercury', text: 'Beş yıllık gemi yolculuğunda gördüğü her şeyi not aldı.' },
  ],
  'louis-pasteur': [
    { about: 'mars', text: 'Kuduz köpeğin ısırdığı çocuğa yeni aşısını yaptı. Çocuk yaşadı.' },
    { about: 'saturn', text: '"Şans, hazır olan zihne güler" derdi.' },
  ],
  'thomas-edison': [
    { about: 'saturn', text: 'Ampulü tutturana kadar binlerce malzeme denedi.' },
    { about: 'mercury', text: 'Okulda birkaç ay kaldı. Gerisini kendi okuyup öğrendi.' },
  ],
  'alexander-fleming': [
    { about: 'mercury', text: 'Küflenen kabı çöpe atmadı, inceledi. Penisilin böyle bulundu.' },
    { about: 'moon', text: 'Savaşta enfeksiyondan ölen askerleri gördü. Çare aramayı bırakmadı.' },
  ],
  'sigmund-freud': [
    { about: 'moon', text: 'İnsanın söylemediğini duymaya çalıştı. Rüyaları ciddiye aldı.' },
    { about: 'mars', text: 'Kitabı ilk yıllarda neredeyse hiç satmadı. Vazgeçmedi.' },
  ],
  'jung': [
    { about: 'moon', text: 'Rüyalarını yıllarca resimleyip bir kitapta topladı.' },
    { about: 'sun', text: 'Hocası Freud\'la yollarını ayırdı, kendi yolunu çizdi.' },
  ],
  'niels-bohr': [
    { about: 'mercury', text: 'Einstein\'la yıllarca tartıştı. Dostlukları sürdü.' },
    { about: 'moon', text: 'Nobel madalyasını, savaşta Finlandiya\'ya yardım için bağışladı.' },
  ],
  'erwin-schrodinger': [
    { about: 'mercury', text: 'Kutudaki kedi, hem ölü hem diri. Bilimin en ünlü kedisi onun fikri.' },
    { about: 'venus', text: 'En ünlü denklemini bir dağ tatilinde kurdu.' },
  ],
  'j-robert-oppenheimer': [
    { about: 'mercury', text: 'Bir metni aslından okumak için Sanskritçe öğrendi.' },
    { about: 'moon', text: 'Yaptığı bombanın ağırlığını ömrü boyunca taşıdı.' },
  ],
  'alan-turing': [
    { about: 'mercury', text: 'Çözülemez denen Enigma şifresini kıran ekipteydi.' },
    { about: 'saturn', text: 'Maraton da koştu. Derecesi olimpiyat sporcularına yakındı.' },
  ],
  'richard-feynman': [
    { about: 'venus', text: 'Nobelli fizikçiydi, boş vaktinde bongo çalardı.' },
    { about: 'mercury', text: 'Zor fiziği derslerinde anlattı. O dersler kitap oldu.' },
  ],
  'rosalind-franklin': [
    { about: 'saturn', text: 'DNA\'yı ele veren ünlü fotoğraf onun çalışmasından çıktı.' },
    { about: 'sun', text: 'Hakkı geç teslim edildi, ama adı silinmedi.' },
  ],
  'jane-goodall': [
    { about: 'moon', text: 'Şempanzelere numara değil isim verdi. O yıllarda bu yüzden eleştirildi.' },
    { about: 'saturn', text: 'Üniversite okumadan ormana gitti, on yıllarca orada çalıştı.' },
  ],
  'carl-sagan': [
    { about: 'mercury', text: '"Hepimiz yıldız tozuyuz" fikrini milyonlara sevdirdi.' },
    { about: 'venus', text: 'Uzaya insanlığın müziğini taşıyan altın plağı hazırlattı.' },
  ],
  'stephen-hawking': [
    { about: 'saturn', text: '21 yaşında iki yıl ömür biçildi. 76 yaşına kadar yaşadı.' },
    { about: 'mercury', text: 'Yanağındaki bir kasla yazdı, evreni herkese anlattı.' },
  ],
  'aziz-sancar': [
    { about: 'saturn', text: 'Mardin\'in Savur ilçesinden çıktı, Nobel\'e uzandı.' },
    { about: 'venus', text: 'Nobel madalyasını Anıtkabir\'e verdi.' },
  ],
  'neil-armstrong': [
    { about: 'mars', text: 'Ay\'a inerken yakıt bitiyordu. Kumandaya geçip kendi indirdi.' },
    { about: 'moon', text: 'Dünyanın en ünlü adamıydı, sessiz bir hayat seçti.' },
  ],
  'yuri-gagarin': [
    { about: 'mars', text: 'Uzaya fırlatılırken "Hadi gidelim!" dedi.' },
    { about: 'sun', text: '27 yaşında, kimsenin gitmediği yere ilk o gitti.' },
  ],
  'steve-jobs': [
    { about: 'mars', text: 'Kendi kurduğu şirketten kovuldu. Döndü ve iPhone\'u çıkardı.' },
    { about: 'venus', text: 'Görünmeyen parçaların bile güzel olmasını isterdi.' },
  ],
  'bill-gates': [
    { about: 'mercury', text: '13 yaşında kod yazmaya başladı.' },
    { about: 'sun', text: 'Harvard\'ı yarıda bıraktı, Microsoft\'u kurdu.' },
  ],
  'charlie-chaplin': [
    { about: 'moon', text: 'Çocukluğu yoksullar evinde geçti. Dünyayı o güldürdü.' },
    { about: 'saturn', text: 'Bir sahneyi içine sinene kadar yüzlerce kez çekerdi.' },
  ],
  'audrey-hepburn': [
    { about: 'moon', text: 'Savaşta aç kaldı. Yıllar sonra UNICEF\'le aç çocuklara koştu.' },
    { about: 'venus', text: 'Sade siyah bir elbiseyi efsaneye çevirdi.' },
  ],
  'marlon-brando': [
    { about: 'mars', text: 'Oscar kazandı, reddetti. Törene bile gitmedi.' },
    { about: 'sun', text: '"Baba" rolü için yanaklarını doldurup kendi seçmesini yaptı.' },
  ],
  'grace-kelly': [
    { about: 'venus', text: 'Oscar aldı, sonra aşk için Hollywood\'u bıraktı.' },
    { about: 'sun', text: 'Philadelphia\'dan çıktı, Monako prensesi oldu.' },
  ],
  'sophia-loren': [
    { about: 'sun', text: 'Burnunu yaptır dediler, reddetti. Dünya ona hayran kaldı.' },
    { about: 'saturn', text: 'Savaşta aç büyüdü. İtalyanca bir rolle Oscar aldı.' },
  ],
  'brigitte-bardot': [
    { about: 'venus', text: '1973\'te sinemayı bıraktı, hayatını hayvanlara verdi.' },
    { about: 'sun', text: 'Kimseye benzemeye çalışmadı. Herkes ona benzemeye çalıştı.' },
  ],
  'bruce-lee': [
    { about: 'mars', text: '"Su gibi ol" dedi. Dövüşün kurallarını yeniden yazdı.' },
    { about: 'saturn', text: 'Beli sakatlandı. Bir daha yüksek tekme atamazsın dediler. Attı.' },
  ],
  'al-pacino': [
    { about: 'mars', text: 'Stüdyo onu "Baba"da istemedi. Rolü bırakmadı.' },
    { about: 'saturn', text: 'Sekizinci adaylığında Oscar\'ı aldı.' },
  ],
  'robert-de-niro': [
    { about: 'saturn', text: 'Bir rol için yaklaşık 27 kilo aldı.' },
    { about: 'mercury', text: 'Taksi şoförünü oynamadan önce gerçekten taksi sürdü.' },
  ],
  'meryl-streep': [
    { about: 'mercury', text: 'Rolüne göre aksan değiştirmesiyle ünlü.' },
    { about: 'saturn', text: '21 kez Oscar\'a aday oldu. Rekor onda.' },
  ],
  'robin-williams': [
    { about: 'mercury', text: 'Çekimde metni bırakır, doğaçlama yapardı.' },
    { about: 'moon', text: 'Hastanedeki arkadaşına doktor kılığında gitti, onu güldürdü.' },
  ],
  'tom-hanks': [
    { about: 'moon', text: 'Dürüst, sıradan insanı oynadı. Herkes onu kendinden saydı.' },
    { about: 'saturn', text: 'İki yıl üst üste Oscar aldı.' },
  ],
  'tom-cruise': [
    { about: 'mars', text: 'Dublör istemiyor. Uçağın dışına kendisi asıldı.' },
    { about: 'saturn', text: 'Çocukken okumakta zorlandı. Senaryoları yine de ezberledi.' },
  ],
  'johnny-depp': [
    { about: 'venus', text: 'Asıl hayali müzikti. Oyunculuk sonradan geldi.' },
    { about: 'mercury', text: 'Kaptan Jack\'i Keith Richards\'tan ilham alarak yarattı.' },
  ],
  'brad-pitt': [
    { about: 'sun', text: 'Mezuniyete az kala okulu bıraktı, Hollywood\'a gitti.' },
    { about: 'mars', text: 'Ünlü olmadan önce tavuk kostümü giyip restoran tanıttı.' },
  ],
  'keanu-reeves': [
    { about: 'moon', text: 'Metroda yerini bir yolcuya verdi. O görüntü dünyayı dolaştı.' },
    { about: 'mars', text: 'John Wick için gerçek silah ve dövüş eğitimi aldı.' },
  ],
  'will-smith': [
    { about: 'mars', text: 'Vergi borcu yüzünden dibi gördü, diziyle yeniden başladı.' },
    { about: 'sun', text: 'Oyunculuk deneyimi yokken kendi dizisinin yıldızı oldu.' },
  ],
  'julia-roberts': [
    { about: 'sun', text: 'Gülüşü marka oldu.' },
    { about: 'mars', text: 'Bir filme 20 milyon dolar alan ilk kadın oyuncu oldu.' },
  ],
  'leonardo-dicaprio': [
    { about: 'saturn', text: 'Oscar için 22 yıl bekledi. Ödül, ayıyla boğuştuğu filmle geldi.' },
    { about: 'moon', text: 'Oscar konuşmasında kendini değil dünyayı anlattı.' },
  ],
  'angelina-jolie': [
    { about: 'moon', text: 'Yıllarca mülteci kamplarını dolaştı.' },
    { about: 'mars', text: 'Birçok aksiyon sahnesinde dublör yerine kendi oynadı.' },
  ],
  'heath-ledger': [
    { about: 'mercury', text: 'Joker için odaya kapandı, karakterin günlüğünü tuttu.' },
    { about: 'sun', text: 'Seçimi eleştirildi. Rol, sinema tarihine geçti.' },
  ],
  'scarlett-johansson': [
    { about: 'mars', text: 'Sözleşmesi için Disney\'e dava açtı. Sonunda anlaştılar.' },
    { about: 'mercury', text: 'Bir filmde hiç görünmedi. Sadece sesiyle âşık etti.' },
  ],
  'natalie-portman': [
    { about: 'mercury', text: 'Star Wars\'ta oynarken Harvard\'da psikoloji okudu.' },
    { about: 'saturn', text: '"Siyah Kuğu" için çekimden önce aylarca bale çalıştı.' },
  ],
  'emma-watson': [
    { about: 'mercury', text: 'Hermione gibi çıktı: çekimler arasında üniversite bitirdi.' },
    { about: 'sun', text: 'BM kürsüsünden erkekleri eşitliğe çağırdı.' },
  ],
  'shah-rukh-khan': [
    { about: 'sun', text: 'Sinemada tanıdığı yoktu. Bollywood\'un kralı oldu.' },
    { about: 'venus', text: 'Açık kollarıyla yaptığı aşk pozu simge oldu.' },
  ],
  'soray': [
    { about: 'sun', text: 'Kendi kurallarını koydu. Adı "Şoray Kanunları" kaldı.' },
    { about: 'saturn', text: '222 filmle dünyada en çok film çeviren kadın oyuncu diye anılır.' },
  ],
  'sunal': [
    { about: 'moon', text: 'Saf, dürüst adamı oynadı. Herkes ailesinden saydı.' },
    { about: 'saturn', text: 'Üniversiteyi yıllar sonra bitirdi, kendi filmleri üzerine tez yazdı.' },
  ],
  'alfred-hitchcock': [
    { about: 'mercury', text: 'Seyirciyi patlamayla değil, beklemeyle korkuttu.' },
    { about: 'saturn', text: 'En iyi yönetmen Oscar\'ını hiç alamadı. Yine de usta o.' },
  ],
  'walt-disney': [
    { about: 'sun', text: 'İflas etti. Bir fareyle geri döndü.' },
    { about: 'mars', text: 'Pamuk Prenses\'e "Disney\'in çılgınlığı" dediler. Rekor kırdı.' },
  ],
  'pele': [
    { about: 'sun', text: '17 yaşında Dünya Kupası kazandı.' },
    { about: 'saturn', text: 'Çocukken top alacak para yoktu. Çoraba kâğıt doldurup oynadı.' },
  ],
  'diego-maradona': [
    { about: 'mars', text: 'Rakibin yarısını çalımlayıp yüzyılın golünü attı.' },
    { about: 'moon', text: 'Napoli\'nin yoksul mahalleleri onu hâlâ duvarlarında yaşatıyor.' },
  ],
  'johan-cruyff': [
    { about: 'mercury', text: '"Basit futbol en zor olanıdır" derdi.' },
    { about: 'sun', text: 'Herkes üç çizgi giydi, o iki çizgiyle çıktı.' },
  ],
  'franz-beckenbauer': [
    { about: 'mars', text: 'Omzu çıktı, kolu bağlı hâlde maçı tamamladı.' },
    { about: 'sun', text: 'Hem futbolcu hem teknik direktör olarak Dünya Kupası aldı.' },
  ],
  'zinedine-zidane': [
    { about: 'venus', text: 'Topla dans eder gibi oynadı.' },
    { about: 'saturn', text: 'Az konuştu. Teknik direktörken üç Şampiyonlar Ligi\'ni üst üste aldı.' },
  ],
  'david-beckham': [
    { about: 'saturn', text: '1998\'de bütün ülke ona kızdı. 2001\'de aynı ülkeyi kupaya taşıdı.' },
    { about: 'venus', text: 'Futbolu modayla buluşturdu.' },
  ],
  'thierry-henry': [
    { about: 'venus', text: 'Golü zarif atardı. Arsenal\'de 228 gole ulaştı.' },
    { about: 'saturn', text: 'Kanat oyuncusuydu. Yerini değiştirdi, efsane oldu.' },
  ],
  'andres-iniesta': [
    { about: 'moon', text: 'Dünya Kupası golünde kaybettiği arkadaşının adını gösterdi.' },
    { about: 'sun', text: 'Sessizdi. En büyük golü o attı.' },
  ],
  'ronaldinho': [
    { about: 'venus', text: 'Gülerek oynadı. Rakip taraftar bile ayakta alkışladı.' },
    { about: 'sun', text: 'Kurallara sığmadı, sahada sihir yaptı.' },
  ],
  'zlatan-ibrahimovic': [
    { about: 'sun', text: '"Aslanlar kendini insanla kıyaslamaz" dedi.' },
    { about: 'mars', text: 'Dizinden ağır sakatlandı. 40 yaşında şampiyon oldu.' },
  ],
  'cristiano-ronaldo': [
    { about: 'saturn', text: 'Herkes giderken antrenmana devam etti.' },
    { about: 'mars', text: '15 yaşında kalp ameliyatı oldu, kısa sürede sahaya döndü.' },
  ],
  'neymar': [
    { about: 'venus', text: 'Futbolu sokak dansı gibi oynadı.' },
    { about: 'moon', text: 'Olimpiyat altınını getiren penaltıdan sonra ağladı.' },
  ],
  'luka-modric': [
    { about: 'saturn', text: 'Savaşta otelde yaşadı, otoparkta top oynadı. Altın Top aldı.' },
    { about: 'mars', text: 'Çok zayıf dediler. Real Madrid\'in beyni oldu.' },
  ],
  'mohamed-salah': [
    { about: 'saturn', text: 'Çocukken antrenmana gitmek için saatlerce yol giderdi.' },
    { about: 'moon', text: 'Kazandığıyla köyüne okul ve sağlık desteği verdi.' },
  ],
  'kylian-mbappe': [
    { about: 'sun', text: 'Çocukken Ronaldo\'ya hayrandı. 19\'unda dünya şampiyonu oldu.' },
    { about: 'moon', text: 'Dünya Kupası primini çocuklara bağışladı.' },
  ],
  'muhammad-ali': [
    { about: 'mars', text: 'Savaşa gitmem dedi, unvanını aldılar. Yıllar sonra geri kazandı.' },
    { about: 'mercury', text: 'Rakibini önce kafiyeli sözlerle yenerdi.' },
  ],
  'michael-jordan': [
    { about: 'mars', text: 'Lisede ana takıma alınmadı. Bunu hiç unutmadı.' },
    { about: 'saturn', text: 'Kaçırdığı atışları sayar, "bu yüzden kazandım" derdi.' },
  ],
  'kobe-bryant': [
    { about: 'saturn', text: 'Sabah dörtte antrenmana başlardı.' },
    { about: 'mars', text: 'Aşil tendonu koptu. Yine de iki serbest atışını kullanıp çıktı.' },
  ],
  'ayrton-senna': [
    { about: 'mars', text: 'Yağmur yağınca rakipleri yavaşlar, o hızlanırdı.' },
    { about: 'moon', text: 'Pistte durdu, kaza yapan rakibine koştu.' },
  ],
  'michael-schumacher': [
    { about: 'saturn', text: 'Babası karting pistinde çalışırdı. O yedi kez dünya şampiyonu oldu.' },
    { about: 'sun', text: 'Ferrari\'nin 21 yıllık hasretini bitirdi.' },
  ],
  'roger-federer': [
    { about: 'venus', text: 'Tenisi bale gibi oynadı.' },
    { about: 'moon', text: 'Gençken raket kırardı. Sakinliği sonradan öğrendi.' },
  ],
  'rafael-nadal': [
    { about: 'mars', text: 'Bir puanı bile bırakmadı. Roland Garros\'u 14 kez kazandı.' },
    { about: 'moon', text: 'Su şişelerini hep aynı hizaya dizerdi.' },
  ],
  'serena-williams': [
    { about: 'mars', text: 'Hamileyken Grand Slam kazandı.' },
    { about: 'saturn', text: 'Halk kortunda başladı, 23 Grand Slam\'e ulaştı.' },
  ],
  'usain-bolt': [
    { about: 'sun', text: 'Çizgiyi geçmeden kutlamaya başladı. Yine rekor kırdı.' },
    { about: 'venus', text: 'Yarıştan önce şakalaştı, poz verdi. Baskıyı eğlenceye çevirdi.' },
  ],
  'naim-suleymanoglu': [
    { about: 'mars', text: 'Kendi ağırlığının üç katından fazlasını kaldırdı.' },
    { about: 'sun', text: 'Adını zorla değiştirdiler. İltica etti, adını geri aldı.' },
  ],
  'elvis-presley': [
    { about: 'sun', text: 'Müzik öğretmeni sesini beğenmedi. Kral oldu.' },
    { about: 'moon', text: 'İlk plağının parasını cebinden ödedi. Annesine hediye olduğunu söylerdi.' },
  ],
  'john-lennon': [
    { about: 'venus', text: 'Yoko ile balayını barış eylemine çevirdi.' },
    { about: 'mars', text: 'Savaşa karşı otel odasında "Barışa bir şans verin"i kaydetti.' },
  ],
  'paul-mccartney': [
    { about: 'moon', text: '"Let It Be"yi rüyasında gördüğü annesi için yazdı.' },
    { about: 'venus', text: '"Yesterday"in ezgisi ona uykuda geldi.' },
  ],
  'bob-marley': [
    { about: 'mars', text: 'Vuruldu. İki gün sonra yine sahneye çıktı.' },
    { about: 'venus', text: '"One Love" dedi, düşman iki siyasetçiyi sahnede el ele tutuşturdu.' },
  ],
  'freddie-mercury': [
    { about: 'sun', text: 'Live Aid\'de 20 dakikada bütün stadyumu eline aldı.' },
    { about: 'venus', text: 'Kedilerini turneden arar, telefonda onlarla konuşurdu.' },
  ],
  'david-bowie': [
    { about: 'sun', text: 'Sıkıldı, Ziggy Stardust oldu. Sıkıldı, onu da bıraktı.' },
    { about: 'saturn', text: 'Son albümünü doğum gününde çıkardı, veda gibi.' },
  ],
  'michael-jackson': [
    { about: 'saturn', text: 'Çocuk yaşta kardeşleriyle sahneye çıktı. Tarihin en çok satan albümünü yaptı.' },
    { about: 'sun', text: '1983\'te televizyonda moonwalk yaptı. O dans imzası oldu.' },
  ],
  'madonna': [
    { about: 'sun', text: 'New York\'a cebinde 35 dolarla geldiğini anlatır.' },
    { about: 'mars', text: 'Tartışma çıktıkça büyüdü.' },
  ],
  'whitney-houston': [
    { about: 'venus', text: 'Dolly Parton\'ın şarkısını aldı, dünyanın aşk marşı yaptı.' },
    { about: 'sun', text: 'Kilise korosundan çıktı, "The Voice" oldu.' },
  ],
  'amy-winehouse': [
    { about: 'moon', text: 'Ayrılığını şarkı yaptı. Beş Grammy aldı.' },
    { about: 'venus', text: 'Modası geçti denen caz ve soul\'u yeniden sevdirdi.' },
  ],
  'kurt-cobain': [
    { about: 'moon', text: 'Kimsenin söylemediği öfkeyi ve yalnızlığı söyledi.' },
    { about: 'sun', text: 'Bir kuşağın sesi ilan edildi. Bu rolden hoşlanmadı.' },
  ],
  'eminem': [
    { about: 'saturn', text: 'Rap yarışmasında ikinci kaldı. Ama orada keşfedildi.' },
    { about: 'mercury', text: 'Bir şarkıya 6 dakikada 1.500\'den fazla kelime sığdırdı.' },
  ],
  'shakira': [
    { about: 'sun', text: 'Okul korosu sesini keçiye benzetti. Dünya yıldızı oldu.' },
    { about: 'mercury', text: 'İngilizce albüm yapmak için İngilizce öğrendi.' },
  ],
  'beyonce': [
    { about: 'saturn', text: 'Çocukken yetenek yarışmasını kaybetti. Grammy rekorunu kırdı.' },
    { about: 'sun', text: 'Albümünü haber vermeden çıkardı. Yine liste başı oldu.' },
  ],
  'rihanna': [
    { about: 'mars', text: 'Ünlü olmadan önce Barbados\'ta askerî öğrenciydi.' },
    { about: 'venus', text: 'Her ten rengine makyaj yaptı, sektörü değiştirdi.' },
  ],
  'adele': [
    { about: 'moon', text: 'Kalbi kırıldı, "Someone Like You"yu yazdı. Dünya ağladı.' },
    { about: 'sun', text: 'Albümlerine yaşını yazdı: 19, 21, 25, 30.' },
  ],
  'lady-gaga': [
    { about: 'sun', text: 'Et elbisesiyle geldi. Herkes konuştu, o şarkısını söyledi.' },
    { about: 'saturn', text: 'Plak şirketi üç ayda bıraktı. Pes etmedi.' },
  ],
  'taylor-swift': [
    { about: 'mars', text: 'Şarkılarının hakkını alamadı. Albümlerini baştan kaydetti.' },
    { about: 'moon', text: 'Ayrılıkları şarkıya, şarkıları rekora çevirdi.' },
  ],
  'lana-del-rey': [
    { about: 'venus', text: 'Eski Hollywood havasını pop müziğe taşıdı.' },
    { about: 'saturn', text: 'İlk albümü satıştan kalktı. Kendi yaptığı videoyla patladı.' },
  ],
  'aksu': [
    { about: 'moon', text: 'Aşk acısını söyledi, herkes kendi acısını duydu.' },
    { about: 'venus', text: 'Sertab\'tan Tarkan\'a bir kuşağın şarkılarını yazdı.' },
  ],
  'manco': [
    { about: 'mercury', text: '"7\'den 77\'ye" ile dünyayı evimize getirdi.' },
    { about: 'moon', text: 'Çocukları "adam olacak çocuk" diye sahneye çağırdı.' },
  ],
  'tarkan': [
    { about: 'sun', text: 'Türkçe bir şarkıyla Avrupa listelerine girdi.' },
    { about: 'venus', text: '"Şımarık"taki öpücük sesi bütün dünyaya yayıldı.' },
  ],
  'frederic-chopin': [
    { about: 'moon', text: 'Vatanından ayrıldı, hasretini piyanoya döktü.' },
    { about: 'venus', text: 'Kalabalık salon sevmez, dostlarına çalardı.' },
  ],
  'pyotr-ilyich-tchaikovsky': [
    { about: 'moon', text: 'Depresyonla boğuştu. Unutulmaz eserler bıraktı.' },
    { about: 'saturn', text: '"Kuğu Gölü" ilk çıktığında tutmadı. Bugün en ünlü bale.' },
  ],
  'vincent-van-gogh': [
    { about: 'saturn', text: 'Yaşarken neredeyse hiç resim satamadı. Çizmeyi bırakmadı.' },
    { about: 'moon', text: 'Kardeşine yüzlerce mektup yazdı, içini ona döktü.' },
  ],
  'claude-monet': [
    { about: 'saturn', text: 'Bahçesindeki nilüferleri yaklaşık 250 tabloda çizdi.' },
    { about: 'venus', text: '"En güzel eserim bahçem" sözü onunla anılır.' },
  ],
  'pablo-picasso': [
    { about: 'sun', text: 'Kural öğrendi, sonra hepsini bozdu.' },
    { about: 'mars', text: 'Savaşın acısını dev bir tabloyla haykırdı: Guernica.' },
  ],
  'dali': [
    { about: 'sun', text: 'Bıyığını bile sanat eserine çevirdi.' },
    { about: 'mercury', text: 'Eriyen peynire baktı, eriyen saatleri çizdi.' },
  ],
  'andy-warhol': [
    { about: 'venus', text: 'Çorba kutusuna baktı, sanat gördü.' },
    { about: 'mercury', text: '"Herkes 15 dakikalığına ünlü olacak" sözü onunla anılır.' },
  ],
  'coco-chanel': [
    { about: 'sun', text: 'Yetimhanede dikiş öğrendi. Modanın kraliçesi oldu.' },
    { about: 'mars', text: 'Kadını korseden kurtaran tasarımcı diye anılır.' },
  ],
  'victor-hugo': [
    { about: 'saturn', text: '"Sefiller"i yaklaşık 17 yılda bitirdi.' },
    { about: 'mars', text: 'İktidara karşı çıktı, 19 yıl sürgünde yaşadı.' },
  ],
  'leo-tolstoy': [
    { about: 'moon', text: 'Zengin doğdu, köylü gibi yaşamayı seçti.' },
    { about: 'saturn', text: '"Savaş ve Barış"ı defalarca baştan yazdı.' },
  ],
  'fyodor-dostoyevsky': [
    { about: 'moon', text: 'Kurşuna dizilmek üzereyken affedildi. İnsan ruhunu ondan sonra yazdı.' },
    { about: 'saturn', text: 'Borç yüzünden "Kumarbaz"ı bir aydan kısa sürede yazdı.' },
  ],
  'oscar-wilde': [
    { about: 'mercury', text: 'Tek cümleyle salonu güldürür, tek cümleyle sustururdu.' },
    { about: 'sun', text: 'Sıradan görünmeyi reddetti.' },
  ],
  'franz-kafka': [
    { about: 'moon', text: 'Babasına uzun bir mektup yazdı, hiç veremedi.' },
    { about: 'saturn', text: 'Gündüz sigortada çalıştı, gece dünyayı değiştiren satırları yazdı.' },
  ],
  'virginia-woolf': [
    { about: 'mercury', text: 'Aklından geçenleri olduğu gibi yazdı. Roman değişti.' },
    { about: 'sun', text: '"Kadının kendine ait bir odası olmalı" dedi.' },
  ],
  'agatha-christie': [
    { about: 'mercury', text: 'Hastanede zehirleri öğrendi, romanlarında kullandı.' },
    { about: 'saturn', text: 'İlk romanı defalarca reddedildi. Kitapları milyarlarca sattı.' },
  ],
  'ernest-hemingway': [
    { about: 'mercury', text: 'Az kelimeyle çok şey anlattı.' },
    { about: 'mars', text: 'İki uçak kazasını iki günde atlattı.' },
  ],
  'gabriel-garcia-marquez': [
    { about: 'saturn', text: 'Romanı yazmak için 18 ay eve kapandı, borçla yaşadı.' },
    { about: 'venus', text: 'Karısı romanı postalamak için evdeki eşyaları rehin verdi.' },
  ],
  'j-k-rowling': [
    { about: 'saturn', text: '12 yayınevi reddetti. Harry Potter 13\'üncüde çıktı.' },
    { about: 'moon', text: 'Zor günlerinde Ruh Emicileri yazdı, karanlığı böyle anlattı.' },
  ],
  'orhan-pamuk': [
    { about: 'venus', text: 'Romanındaki aşk için gerçek bir müze kurdu.' },
    { about: 'sun', text: 'Ressam olacaktı. 22\'sinde bıraktı, yazar oldu.' },
  ],
};
