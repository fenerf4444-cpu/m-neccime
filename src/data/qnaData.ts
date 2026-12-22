import { QnAItem } from '../types';

export const ASTROLOGY_QNA_DATABASE: QnAItem[] = [
  // 1. EVLER (HOUSES)
  {
    id: 'q_h1',
    category: 'Evler',
    question: '1. Ev (Yükselen / Lagna) haritamda ne anlama gelir?',
    answer: '1. Ev, doğum anında doğu ufkunda yükselen burçtur (Ascendant/Lagna). Bireyin fiziksel görünümünü, canlılık düzeyini, dünyaya yansıttığı ilk imajı, mizaç ve yaşam enerjisinin temel pusulasını temsil eder.',
    tags: ['1. Ev', 'Yükselen', 'Lagna', 'Fiziksel Beden']
  },
  {
    id: 'q_h2',
    category: 'Evler',
    question: '2. Ev neyi gösterir? Sadece para mıdır?',
    answer: '2. Ev hem maddi kazançları, taşınabilir mülkleri hem de özdeğer duygusunu, aileden gelen kök kaynakları, beslenme alışkanlıklarını ve konuşma/hitabet tarzını gösterir.',
    tags: ['2. Ev', 'Maddiyat', 'Özdeğer', 'Hitabet']
  },
  {
    id: 'q_h3',
    category: 'Evler',
    question: '3. Ev ne anlama gelir?',
    answer: '3. Ev zihinsel işleyişi, yakın çevre ve kardeş ilişkilerini, kısa seyahatleri, yazılı-sözlü iletişimi, ilk eğitimi ve kişinin elleriyle ürettiği pratik becerileri temsil eder.',
    tags: ['3. Ev', 'İletişim', 'Kardeşler', 'Zihin']
  },
  {
    id: 'q_h4',
    category: 'Evler',
    question: '4. Evim (IC / Nadir) ne anlama geliyor?',
    answer: '4. Ev, haritanın en dip noktasıdır (Imum Coeli). Kişinin köklerini, anne figürünü, çocukluk ortamını, içsel güvenlik hissini, gayrimenkullerini, evini ve kalbinin en mahrem köşesini temsil eder.',
    tags: ['4. Ev', 'Yuva', 'Kökler', 'Anne', 'Gayrimenkul']
  },
  {
    id: 'q_h5',
    category: 'Evler',
    question: '5. Ev neleri kapsar?',
    answer: '5. Ev aşk hayatını, flörtleri, yaratıcı kendini ifadeyi, çocukları, hobileri, sahne sanatlarını, spekülatif kazançları ve ruhun saf oyun neşesini yönetir.',
    tags: ['5. Ev', 'Aşk', 'Çocuklar', 'Yaratıcılık']
  },
  {
    id: 'q_h6',
    category: 'Evler',
    question: '6. Evin zorlukları ve faydaları nelerdir?',
    answer: '6. Ev günlük rutinleri, çalışma ortamını, iş arkadaşlarını, hizmet etmeyi, evcil hayvanları ve fiziksel sağlığı simgeler. Vedik astrolojide bir Upachaya (zamanla gelişen) evidir; disiplinle engeller aşılır.',
    tags: ['6. Ev', 'Sağlık', 'Rutin', 'Hizmet']
  },
  {
    id: 'q_h7',
    category: 'Evler',
    question: '7. Ev (Alçalan / Descendant) neyi simgeler?',
    answer: '7. Ev evlilik, uzun vadeli ilişkiler, resmi ortaklıklar ve açık düşmanları temsil eder. "Ben" (1. Ev) karşısındaki "Sen" aynasıdır; kendimizde reddettiğimiz yönleri partnerimizde ararız.',
    tags: ['7. Ev', 'Evlilik', 'Ortaklık', 'İlişkiler']
  },
  {
    id: 'q_h8',
    category: 'Evler',
    question: '8. Ev neden krizler ve dönüşüm evidir?',
    answer: '8. Ev ortaklaşa paraları (miras, kredi, vergi), cinselliği, psikolojik derinlikleri, tabuları, krizleri ve küllerinden yeniden doğuşu temsil eder. Derin dönüşümün ve gizemlerin simgesidir.',
    tags: ['8. Ev', 'Dönüşüm', 'Miras', 'Krizler', 'Okült']
  },
  {
    id: 'q_h9',
    category: 'Evler',
    question: '9. Ev yüksek bilinci nasıl gösterir?',
    answer: '9. Ev felsefe, din, yüksek öğrenim, uluslararası seyahatler, yabancı kültürler, hayatın anlamı arayışı ve şansı (Dharma) temsil eder. Vedik\'te en uğurlu Trikona evidir.',
    tags: ['9. Ev', 'Felsefe', 'Yüksek Öğrenim', 'Dharma', 'Şans']
  },
  {
    id: 'q_h10',
    category: 'Evler',
    question: '10. Ev (MC / Tepe Noktası) kariyeri nasıl belirler?',
    answer: '10. Ev toplum önündeki duruşu, mesleki zirveyi, unvanları, itibarı, otorite figürlerini ve dünyaya bırakılacak somut mirası gösterir.',
    tags: ['10. Ev', 'Kariyer', 'MC', 'Toplumsal Statü']
  },
  {
    id: 'q_h11',
    category: 'Evler',
    question: '11. Ev hayaller ve topluluklar evi midir?',
    answer: '11. Ev kolektif idealleri, sosyal çevreleri, dernekleri, dostlukları ve 10. evde kazanılan kariyerin meyvelerini (maddi-manevi büyük kazanımları) simgeler.',
    tags: ['11. Ev', 'Umutlar', 'Dostlar', 'Kazanımlar']
  },
  {
    id: 'q_h12',
    category: 'Evler',
    question: '12. Evin gizemi ve maneviyatı nedir?',
    answer: '12. Ev bilinçaltını, kolektif havuzu, rüyaları, inzivayı, hastaneleri/kapanış yerlerini, ruhsal aydınlanmayı ve maddi dünyadan çözülerek ilahi kaynağa teslimiyeti yönetir.',
    tags: ['12. Ev', 'Bilinçaltı', 'Maneviyat', 'İnziva', 'Moksha']
  },
  {
    id: 'q_h_empty',
    category: 'Evler',
    question: 'Haritamda boş bir ev olması o alanın çalışmadığı anlamına mı gelir?',
    answer: 'Kesinlikle hayır! Her evin bir burç keseni (cusp) ve o burcu yöneten bir gezegen yöneticisi vardır. Boş evin temalarını o evin yöneticisinin haritanızdaki konumuna bakarak yorumlarız.',
    tags: ['Boş Evler', 'Ev Yöneticileri', 'Harita Okuma']
  },
  {
    id: 'q_h_kendra',
    category: 'Evler',
    question: 'Kendra ve Trikona evleri Vedik astrolojide neden çok önemlidir?',
    answer: 'Kendra evleri (1, 4, 7, 10) haritanın 4 sütunudur ve yaşamın temel direklerini oluşturur. Trikona evleri (1, 5, 9) ise Lakshmi evleridir; ilahi lütfu, ahlakı ve kalıcı şansı simgeler. İkisinin birleşimi Raja Yoga yaratır.',
    tags: ['Kendra', 'Trikona', 'Vedik', 'Raja Yoga']
  },

  // 2. GEZEGENLER (PLANETS)
  {
    id: 'q_p_sun',
    category: 'Gezegenler',
    question: 'Güneş doğum haritasında neyi temsil eder?',
    answer: 'Güneş ruhun özünü (Atma), benlik bilincini, iradeyi, babayı, canlılığı ve kişinin kendini dünyada nasıl gerçekleştirmek istediğini gösteren merkez ışıktır.',
    tags: ['Güneş', 'Ego', 'Ruh', 'Baba', 'Yaşam Enerjisi']
  },
  {
    id: 'q_p_moon',
    category: 'Gezegenler',
    question: 'Ay burcum neden en az Güneş kadar önemlidir?',
    answer: 'Ay bilinçaltını, duygusal tepkileri, güvende hissetme biçimini, anneyi ve zihinsel huzuru yönetir. Vedik astrolojide bireyin zihni (Manas) doğrudan Ay ile ölçülür.',
    tags: ['Ay', 'Duygular', 'Bilinçaltı', 'Anne', 'Zihin']
  },
  {
    id: 'q_p_mercury',
    category: 'Gezegenler',
    question: 'Merkür retrodayken neden iletişim aksar?',
    answer: 'Merkür algıyı, sinir sistemini, ticareti ve iletişimi yönetir. Retro harekette olduğunda dışa dönük iletişim enerjisi içe döner; bu dönem yeni sözleşmeler yerine revizyon ve geçmişi temizleme için uygundur.',
    tags: ['Merkür', 'Retro', 'İletişim', 'Zeka']
  },
  {
    id: 'q_p_venus',
    category: 'Gezegenler',
    question: 'Venüs sevgiyi nasıl ifade eder?',
    answer: 'Venüs çekim yasasını, estetik anlayışını, ilişkilerdeki dengeyi, lüksü, sanatı ve hayattan alınan zevki simgeler. Haritadaki konumu nasıl sevdiğimizi ve neye değer verdiğimizi anlatır.',
    tags: ['Venüs', 'Aşk', 'Sanat', 'Estetik', 'Değerler']
  },
  {
    id: 'q_p_mars',
    category: 'Gezegenler',
    question: 'Mars öfke gezegeni midir, yoksa güç müdür?',
    answer: 'Mars harekete geçme cesaretini, tutkuyu, fiziksel enerjiyi ve sınırları koruma refleksini yönetir. Sağlıklı bir Mars hedefler için savaşma gücü verirken, dengesiz Mars agresyona yol açabilir.',
    tags: ['Mars', 'Cesaret', 'Tutku', 'Mücadele']
  },
  {
    id: 'q_p_jupiter',
    category: 'Gezegenler',
    question: 'Jüpiter (Büyük İyicil) her şeyi büyütür mü?',
    answer: 'Evet, Jüpiter genişleme, bilgelik, inanç ve cömertlik prensibidir. Dokunduğu her konuyu büyütür. Bilinçli kullanılmazsa aşırılıklara ve rehavete de sebep olabilir.',
    tags: ['Jüpiter', 'Bolluk', 'Bilgelik', 'Genişleme']
  },
  {
    id: 'q_p_saturn',
    category: 'Gezegenler',
    question: 'Satürn neden en korkulan gezegendir ve gerçek rolü nedir?',
    answer: 'Satürn (Zamanın Efendisi / Karma Lordu) cezalandırıcı değil, büyük bir öğretmendir. Sınırlar, sabır, disiplin ve somut gerçeklik getirir. Satürn sınavlarını geçen kişi kalıcı ve sarsılmaz bir başarı kazanır.',
    tags: ['Satürn', 'Disiplin', 'Karma', 'Zaman', 'Olgunluk']
  },
  {
    id: 'q_p_uranus',
    category: 'Gezegenler',
    question: 'Uranüs hayatımıza nasıl etki eder?',
    answer: 'Uranüs ani aydınlanmaları, devrimleri, gelenekleri yıkan özgünlüğü, teknolojiyi ve özgürleşme arzusunu tetikler. Yıldırım gibi çarparak tabuları yıkar.',
    tags: ['Uranüs', 'Devrim', 'Özgürlük', 'Farklılık']
  },
  {
    id: 'q_p_neptune',
    category: 'Gezegenler',
    question: 'Neptün ilahi aşk mıdır, yoksa yanılsama mı?',
    answer: 'Neptün her ikisidir. En yüksek oktavında saf ilham, evrensel merhamet ve sanattır; gölgesinde ise pembe gözlükler, kurban psikolojisi ve sisli yanılsamalardır.',
    tags: ['Neptün', 'İlham', 'Yanılsama', 'Maneviyat']
  },
  {
    id: 'q_p_pluto',
    category: 'Gezegenler',
    question: 'Plüton neden en derin dönüşümü yaratır?',
    answer: 'Plüton yeraltının efendisidir; çürümüş olanı kökten yok edip yerine yenisini getirir. Ölüm ve yeniden doğuş, güç, psikolojik arınma ve dönüştürücü karizma Plüton ile ilgilidir.',
    tags: ['Plüton', 'Dönüşüm', 'Güç', 'Yeniden Doğuş']
  },
  {
    id: 'q_p_nodes',
    category: 'Gezegenler',
    question: 'Kuzey ve Güney Ay Düğümleri (Rahu & Ketu) ruhun amacını nasıl gösterir?',
    answer: 'Güney Düğüm (Ketu) geçmiş yaşamlardan ve atalardan getirilen tanıdık konfor alanını; Kuzey Düğüm (Rahu) ise ruhun bu yaşamda deneyimlemek için açlık duyduğu yeni tekamül rotasını gösterir.',
    tags: ['Ay Düğümleri', 'Rahu', 'Ketu', 'Karmik Amaç']
  },
  {
    id: 'q_p_chiron',
    category: 'Gezegenler',
    question: 'Kiron (Yaralı Şifacı) haritada neyi anlatır?',
    answer: 'Kiron kişinin en derin güvensizlik duyduğu, çocuklukta yaralandığı alanı simgeler. Ancak bu yara ile yüzleşen insan, başkalarını o alanda mucizevi şekilde iyileştiren bir şifacıya dönüşür.',
    tags: ['Kiron', 'Yaralı Şifacı', 'İçsel Yara', 'Şifa']
  },

  // 3. AÇILAR & ASPEKTLER (ASPECTS)
  {
    id: 'q_a_conj',
    category: 'Açılar',
    question: 'Kavuşum (0°) açısı ne anlama gelir?',
    answer: 'İki gezegenin enerjilerinin tamamen birbirine kenetlenmesi ve tek bir güç gibi çalışmasıdır. Hangi gezegenlerin bir araya geldiğine bağlı olarak muazzam bir güç veya yoğun bir içsel gerilim yaratabilir.',
    tags: ['Kavuşum', '0 Derece', 'Açılar']
  },
  {
    id: 'q_a_trine',
    category: 'Açılar',
    question: 'Üçgen (120°) açısı neden en şanslı açı kabul edilir?',
    answer: 'Aynı elementteki burçlar arasında kurulan 120 derecelik üçgen açı, enerjinin zahmetsizce, doğal bir yetenek ve şansla akmasını sağlar. Ancak fazla rehavete yol açmaması için çaba gerekir.',
    tags: ['Üçgen Açı', '120 Derece', 'Şans', 'Akış']
  },
  {
    id: 'q_a_square',
    category: 'Açılar',
    question: 'Kare (90°) açısı zararlı mıdır?',
    answer: 'Kare açı kriz ve sürtüşme yaratır ancak hayatın en büyük başarı motorudur. İki gezegen birbiriyle uzlaşmak için kişiyi eyleme zorlar; dünyayı değiştiren liderlerin haritalarında güçlü kareler bulunur.',
    tags: ['Kare Açı', '90 Derece', 'Dinamizm', 'Mücadele']
  },
  {
    id: 'q_a_opp',
    category: 'Açılar',
    question: 'Karşıt (180°) açı nasıl dengelenir?',
    answer: 'Karşıt açı kutupluluk ve ayna etkisidir. Kişi iki zıt kutup arasında gidip gelebilir veya bir tarafını dış dünyaya (ilişkilere) yansıtabilir. Çözüm, her iki kutbun da hakkını vererek orta yolda buluşmaktır.',
    tags: ['Karşıt Açı', '180 Derece', 'Denge', 'İlişkiler']
  },
  {
    id: 'q_a_sextile',
    category: 'Açılar',
    question: 'Sekstil (60°) açı ile Üçgen açı arasındaki fark nedir?',
    answer: 'Üçgen açı doğuştan gelen ve kendiliğinden çalışan bir yetenektir; Sekstil açı ise kapıda bekleyen bir fırsattır. Kişi bilinçli olarak adım atıp çaba gösterdiğinde kapı ardına kadar açılır.',
    tags: ['Sekstil', '60 Derece', 'Fırsatlar']
  },
  {
    id: 'q_a_orb',
    category: 'Açılar',
    question: 'Açı orbu (Orb) nedir ve neden önemlidir?',
    answer: 'Orb, bir açının tam kesinlik derecesinden sapma payıdır. Örneğin 120 derecelik üçgen açı 118 derecede oluşuyorsa 2 derecelik orb vardır. Orb ne kadar dar olursa açının etkisi o kadar güçlü ve bariz olur.',
    tags: ['Orb', 'Tolerans', 'Açı Gücü']
  },

  // 4. VEDİK ASTROLOJİ & KUNDALİ (VEDIC)
  {
    id: 'q_v_tropical_sidereal',
    category: 'Vedik Astroloji',
    question: 'Batı astrolojisi (Tropikal) ile Vedik astroloji (Sideral) arasındaki fark nedir?',
    answer: 'Batı astrolojisi mevsimleri (ilkbahar ekinoksunu) 0 derece Koç olarak kabul ederken, Vedik astroloji gökyüzündeki sabit yıldızları esas alır. Dünyanın presesyon (yalpalama) hareketi nedeniyle aralarında yaklaşık 24 derecelik bir fark (Ayanamsa) vardır.',
    tags: ['Tropikal', 'Sideral', 'Ayanamsa', 'Zodyak']
  },
  {
    id: 'q_v_dasa',
    category: 'Vedik Astroloji',
    question: 'Vimshottari Dasa nedir ve hayatımı nasıl şekillendirir?',
    answer: 'Vedik astrolojinin en mucizevi zamanlama aracıdır. Ay\'ın doğum anında bulunduğu Nakshatra\'dan başlayarak 120 yıllık bir gezegenler döngüsü hesaplanır. Hangi Mahadasa veya Antardasa içindeyseniz, o gezegenin enerjisi ve yönettiği evler yaşamınızın ana sahnesini oluşturur.',
    tags: ['Vimshottari Dasa', 'Mahadasa', 'Zamanlama', 'Kozmik Döngü']
  },
  {
    id: 'q_v_sadesati',
    category: 'Vedik Astroloji',
    question: 'Sade Sati nedir ve gerçekten korkulmalı mıdır?',
    answer: 'Satürn\'ün doğum haritanızdaki Ay burcunun bir önceki, kendisi ve bir sonraki burcundan geçişini kapsayan yaklaşık 7.5 yıllık arınma dönemidir. Korkulacak bir felaket değil; insanın sahte yanılsamalardan arınıp ruhsal olarak olgunlaştığı kutsal bir okul gibidir.',
    tags: ['Sade Sati', 'Shani', 'Satürn Transiti', 'Arınma']
  },
  {
    id: 'q_v_manglik',
    category: 'Vedik Astroloji',
    question: 'Manglik Dosha (Kuja Dosha) evliliği bozar mı?',
    answer: 'Mars\'ın 1, 2, 4, 7, 8 veya 12. evde konumlanmasıdır. Kişinin ilişkilerde tutkulu, açık ve bazen tezcanlı olduğunu gösterir. Mars kendi burcunda, yücelimde veya Jüpiter açısından destek aldığında bu dosha büyük oranda iptal (Bhanga) olur.',
    tags: ['Manglik', 'Kuja Dosha', 'Evlilik', 'Mars']
  },
  {
    id: 'q_v_shadbala',
    category: 'Vedik Astroloji',
    question: 'Shadbala nedir ve bir gezegenin gücünü nasıl ölçer?',
    answer: 'Gezegenlerin 6 farklı boyuttaki gücünü (Konum, Yön, Zaman, Hareket, Doğal Güç ve Açısal Güç) ölçen matematiksel bir sistemdir. Gezegenin hayatta somut sonuçlar üretip üretemeyeceğini gösterir.',
    tags: ['Shadbala', 'Gezegen Gücü', 'Virupa', 'Rupa']
  },
  {
    id: 'q_v_ashtakavarga',
    category: 'Vedik Astroloji',
    question: 'Ashtakavarga puanları nasıl yorumlanır?',
    answer: 'Tüm gezegenlerin 12 ev üzerindeki hayırlı bindularının (puanlarının) toplamıdır. Bir evin Sarvashtakavarga puanı 28 ve üzerindeyse o ev son derece güçlü ve bereketli; 25\'in altındaysa dikkat ve çaba gerektiren bir alandır.',
    tags: ['Ashtakavarga', 'Bindu', 'Ev Puanları']
  },
  {
    id: 'q_v_panchanga',
    category: 'Vedik Astroloji',
    question: 'Panchanga nedir ve günümüzü nasıl etkiler?',
    answer: 'Panchanga gökyüzünün 5 temel unsurudur: Tithi (Ay günü), Nakshatra (Yıldız konağı), Yoga (Güneş-Ay toplamı), Karana (Tithi yarısı) ve Vaara (Haftanın günü). Günlük eylemlerin zamanlamasını (Muhurta) belirlemek için kullanılır.',
    tags: ['Panchanga', 'Tithi', 'Nakshatra', 'Muhurta']
  },
  {
    id: 'q_v_d9',
    category: 'Vedik Astroloji',
    question: 'Navamsa (D9) haritası neden ruh eşi ve kader haritasıdır?',
    answer: 'D1 Rasi ağacın dallarıysa, D9 Navamsa kökleridir. Kişinin 30\'lu yaşlardan sonraki gerçek ruhsal eğilimlerini, evlilik hayatını, eşinin karakterini ve gizli yeteneklerini ortaya koyan en önemli bölünmüş haritadır.',
    tags: ['Navamsa', 'D9', 'Evlilik', 'Ruh Eşi']
  },

  // 5. TAROT REHBERİ (TAROT)
  {
    id: 'q_t_major_minor',
    category: 'Tarot',
    question: 'Büyük Arkana ve Küçük Arkana arasındaki fark nedir?',
    answer: 'Büyük Arkana (22 kart) hayatın büyük ruhsal derslerini, kader dönüm noktalarını ve evrensel arketipleri simgeler. Küçük Arkana (56 kart) ise günlük olayları, duyguları, zihinsel süreçleri ve pratik dünyevi durumları ele alır.',
    tags: ['Büyük Arkana', 'Küçük Arkana', 'Tarot Yapısı']
  },
  {
    id: 'q_t_reversed',
    category: 'Tarot',
    question: 'Ters gelen tarot kartı her zaman kötü müdür?',
    answer: 'Asla! Ters kartlar enerjinin içselleştiğini, bir gecikmeyi, bastırılmış bir duyguyu veya aşırıya kaçan bir durumun dengelenmesi gerektiğini gösterir. Bazen ters kart, o kartın zorlayıcı enerjisinden kurtulmakta olduğunuz anlamına da gelir.',
    tags: ['Ters Kartlar', 'Tarot Okuma', 'Gölge Enerji']
  },
  {
    id: 'q_t_court',
    category: 'Tarot',
    question: 'Saray Kartları (Prens, Şövalye, Kraliçe, Kral) neyi gösterir?',
    answer: 'Saray kartları ya hayatınızdaki gerçek insanları ve onların kişiliklerini temsil eder ya da sizin takınmanız gereken olgunluk derecesini ve ruhsal tavrı gösterir.',
    tags: ['Saray Kartları', 'Kraliçe', 'Kral', 'Kişilikler']
  },
  {
    id: 'q_t_future',
    category: 'Tarot',
    question: 'Tarot geleceği kesin olarak söyler mi?',
    answer: 'Tarot taşlaşmış bir kader tablosu çizmez. Mevcut enerji akışınızı, bilinçaltı niyetlerinizi ve şu anki yönünüzü yansıtır. Gelecek, sizin farkındalığınız ve özgür iradenizle attığınız adımlarla her an yeniden şekillenir.',
    tags: ['Gelecek', 'Özgür İrade', 'Kader', 'Kehanet']
  },

  // 6. MUHURTA & GÜNLÜK PRATİKLER (MUHURTA & RITUALS)
  {
    id: 'q_m_brahma',
    category: 'Muhurta ve Ritüeller',
    question: 'Brahma Muhurta saati neden meditasyon ve niyet için en kutsal zamandır?',
    answer: 'Gündoğumundan yaklaşık 96 ila 48 dakika önceki vakittir. Atmosferin elektromanyetik olarak en sakin, zihinsel gürültünün en düşük olduğu ve zihnin kozmik frekanslara en açık olduğu altın saattir.',
    tags: ['Brahma Muhurta', 'Meditasyon', 'Gündoğumu', 'Farkındalık']
  },
  {
    id: 'q_m_rahu',
    category: 'Muhurta ve Ritüeller',
    question: 'Rahu Kalam vaktinde nelere dikkat edilmelidir?',
    answer: 'Günün Güneş ışığı süresinin haftanın gününe göre belirlenen 1/8\'lik dilimidir. Bu vakitte yeni ticari girişimler, düğün, resmi anlaşmalar gibi dünyevi başlangıçlar önerilmez; manevi çalışmalar ve arınma için çok uygundur.',
    tags: ['Rahu Kalam', 'Uğurlu Vakit', 'Başlangıçlar']
  },
  {
    id: 'q_m_voc',
    category: 'Muhurta ve Ritüeller',
    question: 'Ay Boşlukta (Void of Course) olduğunda ne yapılmaz?',
    answer: 'Ay bir burçtan çıkmadan önce temel gezegenlerle son majör açısını tamamladıktan sonra bir sonraki burca geçene kadar "boşlukta" kalır. Bu süreçte başlatılan işler genelde havada kalır veya planlandığı gibi gitmez. Dinlenmek ve içe dönmek için idealdir.',
    tags: ['Ay Boşlukta', 'Void of Course', 'Zamanlama']
  },
  {
    id: 'q_m_abhijit',
    category: 'Muhurta ve Ritüeller',
    question: 'Abhijit Muhurta nedir ve ne zaman gerçekleşir?',
    answer: 'Günün tam yerel öğle vaktinin 24 dakika öncesi ile 24 dakika sonrasını kapsayan yaklaşık 48 dakikalık kutsal aralıktır. Lord Vishnu\'nun kutsamasını taşır; pek çok astrolojik kusuru nötralize ederek başarı getiren güçlü bir başlangıç vaktidir.',
    tags: ['Abhijit Muhurta', 'Öğle Vakti', 'Başarı']
  }
];
