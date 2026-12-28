import { BirthInput } from '../types';

export type NotableField = 'devlet' | 'bilim' | 'oyuncu' | 'futbol' | 'spor' | 'muzik' | 'sanat';

export const NOTABLE_FIELDS: { id: NotableField; label: string }[] = [
  { id: 'devlet', label: 'Devlet ve tarih' },
  { id: 'bilim', label: 'Bilim ve teknoloji' },
  { id: 'oyuncu', label: 'Sinema' },
  { id: 'futbol', label: 'Futbol' },
  { id: 'spor', label: 'Spor' },
  { id: 'muzik', label: 'Müzik' },
  { id: 'sanat', label: 'Sanat ve edebiyat' },
];

export interface NotableProfileEntry {
  id: string;
  name: string;
  field: NotableField;
  /** What the person is known for, in one line. */
  shortHook: string;
  /** Wikidata item the birth date was checked against; empty when the person is not in the extract. */
  wikidataId: string;
  /** Said next to the date when history does not know it for certain. */
  dateNote?: string;
  input: BirthInput;
}

type Place = [city: string, country: string, latitude: number, longitude: number, timezone: number, timeZoneId: string];

function person(
  id: string,
  name: string,
  field: NotableField,
  birthDate: string,
  birthTime: string | null,
  [city, country, latitude, longitude, timezone, timeZoneId]: Place,
  shortHook: string,
  wikidataId: string,
  dateNote?: string
): NotableProfileEntry {
  return {
    id,
    name,
    field,
    shortHook,
    wikidataId,
    dateNote,
    input: {
      name,
      birthDate,
      birthTime: birthTime ?? '12:00',
      timeUnknown: birthTime === null,
      location: { city, country, latitude, longitude, timezone, timeZoneId },
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
    },
  };
}

/**
 * A fixed list, collected once in December 2026. Nothing here is fetched or generated while the
 * app runs, so the same birth data always meets the same look-alikes.
 *
 * Dates are Gregorian and agree with Wikidata (huggingface.co/datasets/jeggers/celebrity-dates).
 * Two do not come from there: Atatürk's day is the one he chose himself, and Kemal Sunal is not in
 * that extract. A birth time is given only where the VedAstro 15k list has the same one; for
 * everybody else it is null, and the houses, the ascendant and an uncertain Moon are not compared.
 *
 * The first six are also offered as sample charts on the birth form and in the couple test.
 */
export const NOTABLE_PROFILES: NotableProfileEntry[] = [
  person('ataturk', 'Mustafa Kemal Atatürk', 'devlet', '1881-05-19', null, ['Selanik', 'Yunanistan', 40.6401, 22.9444, 2, 'Europe/Athens'], 'Türkiye Cumhuriyeti\'nin kurucusu', 'Q5152', 'Kesin günü bilinmiyor. 19 Mayıs, doğum günü olarak kendi seçtiği tarih.'),
  person('albert-einstein', 'Albert Einstein', 'bilim', '1879-03-14', '11:30', ['Ulm', 'Almanya', 48.4011, 9.9876, 1, 'Europe/Berlin'], 'Görelilik kuramının sahibi', 'Q937'),
  person('frida', 'Frida Kahlo', 'sanat', '1907-07-06', '08:30', ['Mexico City', 'Meksika', 19.3467, -99.1617, -6, 'America/Mexico_City'], 'Acısını tuvale döken ressam', 'Q5588'),
  person('lionel-messi', 'Lionel Messi', 'futbol', '1987-06-24', null, ['Rosario', 'Arjantin', -32.9442, -60.6505, -3, 'America/Argentina/Cordoba'], 'Altın Top rekorunun sahibi', 'Q615'),
  person('monroe', 'Marilyn Monroe', 'oyuncu', '1926-06-01', '09:30', ['Los Angeles', 'ABD', 34.0522, -118.244, -8, 'America/Los_Angeles'], 'Hollywood\'un ölümsüz ikonu', 'Q4616'),
  person('tesla', 'Nikola Tesla', 'bilim', '1856-07-10', null, ['Smiljan', 'Hırvatistan', 44.5667, 15.3167, 1, 'Europe/Zagreb'], 'Alternatif akımı dünyaya taşıyan mucit', 'Q9036'),
  person('abraham-lincoln', 'Abraham Lincoln', 'devlet', '1809-02-12', null, ['Hodgenville', 'ABD', 37.574, -85.74, -5, 'America/Kentucky/Louisville'], 'Köleliği kaldıran ABD başkanı', 'Q91'),
  person('winston-churchill', 'Winston Churchill', 'devlet', '1874-11-30', null, ['Woodstock', 'İngiltere', 51.8414, -1.361, 0, 'Europe/London'], 'İkinci Dünya Savaşı\'nda İngiltere\'yi yöneten başbakan', 'Q8016'),
  person('franklin-d-roosevelt', 'Franklin D. Roosevelt', 'devlet', '1882-01-30', '20:45', ['Hyde Park', 'ABD', 41.787, -73.933, -5, 'America/New_York'], 'Dört kez seçilen tek ABD başkanı', 'Q8007'),
  person('mahatma-gandhi', 'Mahatma Gandhi', 'devlet', '1869-10-02', null, ['Porbandar', 'Hindistan', 21.6417, 69.6293, 5.5, 'Asia/Kolkata'], 'Şiddetsiz direnişle Hindistan\'ı bağımsızlığa taşıdı', 'Q1001'),
  person('charles-de-gaulle', 'Charles de Gaulle', 'devlet', '1890-11-22', '04:00', ['Lille', 'Fransa', 50.6292, 3.0573, 1, 'Europe/Paris'], 'Fransa\'nın savaş kahramanı ve cumhurbaşkanı', 'Q2042'),
  person('john-f-kennedy', 'John F. Kennedy', 'devlet', '1917-05-29', null, ['Brookline', 'ABD', 42.3318, -71.1212, -5, 'America/New_York'], 'Ay\'a gitme hedefini koyan ABD başkanı', 'Q9696'),
  person('nelson-mandela', 'Nelson Mandela', 'devlet', '1918-07-18', null, ['Mvezo', 'Güney Afrika', -31.95, 28.5, 2, 'Africa/Johannesburg'], '27 yıl hapisten sonra devlet başkanı oldu', 'Q8023'),
  person('indira-gandhi', 'Indira Gandhi', 'devlet', '1917-11-19', null, ['Allahabad', 'Hindistan', 25.4358, 81.8463, 5.5, 'Asia/Kolkata'], 'Hindistan\'ın ilk kadın başbakanı', 'Q1149'),
  person('margaret-thatcher', 'Margaret Thatcher', 'devlet', '1925-10-13', null, ['Grantham', 'İngiltere', 52.9118, -0.6416, 0, 'Europe/London'], '"Demir Leydi", İngiltere\'nin ilk kadın başbakanı', 'Q7416'),
  person('mikhail-gorbachev', 'Mihail Gorbaçov', 'devlet', '1931-03-02', null, ['Privolnoye', 'Rusya', 45.134, 41.792, 3, 'Europe/Moscow'], 'Soğuk Savaş\'ı bitiren Sovyet lideri', 'Q30487'),
  person('angela-merkel', 'Angela Merkel', 'devlet', '1954-07-17', null, ['Hamburg', 'Almanya', 53.5511, 9.9937, 1, 'Europe/Berlin'], '16 yıl Almanya başbakanlığı yapan fizikçi', 'Q567'),
  person('barack-obama', 'Barack Obama', 'devlet', '1961-08-04', '19:24', ['Honolulu', 'ABD', 21.3069, -157.858, -10, 'Pacific/Honolulu'], 'ABD\'nin ilk siyah başkanı', 'Q76'),
  person('elizabeth-ii', 'II. Elizabeth', 'devlet', '1926-04-21', '02:40', ['Londra', 'İngiltere', 51.5074, -0.1278, 0, 'Europe/London'], '70 yıl tahtta kalan kraliçe', 'Q9682'),
  person('diana-princess-of-wales', 'Prenses Diana', 'devlet', '1961-07-01', null, ['Sandringham', 'İngiltere', 52.83, 0.5, 0, 'Europe/London'], 'Halkın sevgilisi olan Galler prensesi', 'Q9685'),
  person('martin-luther-king-jr', 'Martin Luther King Jr.', 'devlet', '1929-01-15', null, ['Atlanta', 'ABD', 33.749, -84.388, -5, 'America/New_York'], '"Bir hayalim var" diyen insan hakları lideri', 'Q8027'),
  person('eva-peron', 'Eva Perón', 'devlet', '1919-05-07', null, ['Los Toldos', 'Arjantin', -35, -61.033, -3, 'America/Argentina/Buenos_Aires'], 'Arjantin\'in efsane first lady\'si', 'Q40933'),
  person('benazir-bhutto', 'Benazir Butto', 'devlet', '1953-06-21', null, ['Karaçi', 'Pakistan', 24.8607, 67.0011, 5, 'Asia/Karachi'], 'Pakistan\'ın ilk kadın başbakanı', 'Q34413'),
  person('marie-curie', 'Marie Curie', 'bilim', '1867-11-07', null, ['Varşova', 'Polonya', 52.2297, 21.0122, 1, 'Europe/Warsaw'], 'İki ayrı bilim dalında Nobel alan ilk insan', 'Q7186'),
  person('charles-darwin', 'Charles Darwin', 'bilim', '1809-02-12', null, ['Shrewsbury', 'İngiltere', 52.7073, -2.7553, 0, 'Europe/London'], 'Evrim kuramını yazan doğa bilimci', 'Q1035'),
  person('louis-pasteur', 'Louis Pasteur', 'bilim', '1822-12-27', '02:00', ['Dole', 'Fransa', 47.092, 5.49, 1, 'Europe/Paris'], 'Kuduz aşısını bulan bilim insanı', 'Q529'),
  person('thomas-edison', 'Thomas Edison', 'bilim', '1847-02-11', null, ['Milan, Ohio', 'ABD', 41.2976, -82.6055, -5, 'America/New_York'], '1.093 patentli mucit', 'Q8743'),
  person('alexander-fleming', 'Alexander Fleming', 'bilim', '1881-08-06', null, ['Darvel', 'İskoçya', 55.61, -4.28, 0, 'Europe/London'], 'Penisilini keşfeden doktor', 'Q37064'),
  person('sigmund-freud', 'Sigmund Freud', 'bilim', '1856-05-06', '18:30', ['Příbor', 'Çekya', 49.6409, 18.145, 1, 'Europe/Prague'], 'Psikanalizin kurucusu', 'Q9215'),
  person('jung', 'Carl Gustav Jung', 'bilim', '1875-07-26', null, ['Kesswil', 'İsviçre', 47.5944, 9.3228, 1, 'Europe/Zurich'], 'Arketip ve kolektif bilinçdışı fikrinin babası', 'Q41532'),
  person('niels-bohr', 'Niels Bohr', 'bilim', '1885-10-07', null, ['Kopenhag', 'Danimarka', 55.6761, 12.5683, 1, 'Europe/Copenhagen'], 'Atomun yapısını açıklayan fizikçi', 'Q7085'),
  person('erwin-schrodinger', 'Erwin Schrödinger', 'bilim', '1887-08-12', null, ['Viyana', 'Avusturya', 48.2082, 16.3738, 1, 'Europe/Vienna'], 'Kedisiyle ünlü kuantum fizikçisi', 'Q9130'),
  person('j-robert-oppenheimer', 'J. Robert Oppenheimer', 'bilim', '1904-04-22', null, ['New York', 'ABD', 40.7128, -74.006, -5, 'America/New_York'], 'Atom bombası projesinin bilim lideri', 'Q132537'),
  person('alan-turing', 'Alan Turing', 'bilim', '1912-06-23', null, ['Londra', 'İngiltere', 51.5074, -0.1278, 0, 'Europe/London'], 'Bilgisayar biliminin babası, Enigma\'yı kıran isim', 'Q7251'),
  person('richard-feynman', 'Richard Feynman', 'bilim', '1918-05-11', null, ['New York', 'ABD', 40.7128, -74.006, -5, 'America/New_York'], 'Nobelli fizikçi ve efsane öğretmen', 'Q39246'),
  person('rosalind-franklin', 'Rosalind Franklin', 'bilim', '1920-07-25', null, ['Londra', 'İngiltere', 51.5074, -0.1278, 0, 'Europe/London'], 'DNA\'nın yapısını çözdüren fotoğrafın ardındaki isim', 'Q7474'),
  person('jane-goodall', 'Jane Goodall', 'bilim', '1934-04-03', null, ['Londra', 'İngiltere', 51.5074, -0.1278, 0, 'Europe/London'], 'Şempanzelerin dünyasını açan bilim insanı', 'Q184746'),
  person('carl-sagan', 'Carl Sagan', 'bilim', '1934-11-09', null, ['New York', 'ABD', 40.7128, -74.006, -5, 'America/New_York'], 'Evreni herkese sevdiren gökbilimci', 'Q410'),
  person('stephen-hawking', 'Stephen Hawking', 'bilim', '1942-01-08', null, ['Oxford', 'İngiltere', 51.752, -1.2577, 0, 'Europe/London'], 'Kara delikleri herkese anlatan fizikçi', 'Q17714'),
  person('aziz-sancar', 'Aziz Sancar', 'bilim', '1946-09-08', null, ['Savur', 'Türkiye', 37.537, 40.889, 3, 'Europe/Istanbul'], 'DNA onarımıyla Nobel alan Türk bilim insanı', 'Q15118973'),
  person('neil-armstrong', 'Neil Armstrong', 'bilim', '1930-08-05', null, ['Wapakoneta', 'ABD', 40.5678, -84.1936, -5, 'America/New_York'], 'Ay\'a ayak basan ilk insan', 'Q1615'),
  person('yuri-gagarin', 'Yuri Gagarin', 'bilim', '1934-03-09', null, ['Klushino', 'Rusya', 55.67, 35.01, 3, 'Europe/Moscow'], 'Uzaya çıkan ilk insan', 'Q7327'),
  person('steve-jobs', 'Steve Jobs', 'bilim', '1955-02-24', '19:15', ['San Francisco', 'ABD', 37.7749, -122.419, -8, 'America/Los_Angeles'], 'Apple\'ın kurucusu', 'Q19837'),
  person('bill-gates', 'Bill Gates', 'bilim', '1955-10-28', null, ['Seattle', 'ABD', 47.6062, -122.332, -8, 'America/Los_Angeles'], 'Microsoft\'un kurucusu', 'Q5284'),
  person('charlie-chaplin', 'Charlie Chaplin', 'oyuncu', '1889-04-16', null, ['Londra', 'İngiltere', 51.5074, -0.1278, 0, 'Europe/London'], 'Sessiz sinemanın en büyük yıldızı', 'Q882'),
  person('audrey-hepburn', 'Audrey Hepburn', 'oyuncu', '1929-05-04', null, ['Brüksel', 'Belçika', 50.8503, 4.3517, 1, 'Europe/Brussels'], 'Zarafetin simgesi olan oyuncu', 'Q42786'),
  person('marlon-brando', 'Marlon Brando', 'oyuncu', '1924-04-03', '23:00', ['Omaha', 'ABD', 41.2565, -95.9345, -6, 'America/Chicago'], '"Baba" filminin efsane oyuncusu', 'Q34012'),
  person('grace-kelly', 'Grace Kelly', 'oyuncu', '1929-11-12', null, ['Philadelphia', 'ABD', 39.9526, -75.1652, -5, 'America/New_York'], 'Oscar\'dan sonra Monako prensesi olan oyuncu', 'Q3925'),
  person('sophia-loren', 'Sophia Loren', 'oyuncu', '1934-09-20', null, ['Roma', 'İtalya', 41.9028, 12.4964, 1, 'Europe/Rome'], 'İtalyan sinemasının kraliçesi', 'Q43252'),
  person('brigitte-bardot', 'Brigitte Bardot', 'oyuncu', '1934-09-28', null, ['Paris', 'Fransa', 48.8566, 2.3522, 1, 'Europe/Paris'], 'Fransız sinemasının efsane yüzü', 'Q36268'),
  person('bruce-lee', 'Bruce Lee', 'oyuncu', '1940-11-27', null, ['San Francisco', 'ABD', 37.7749, -122.419, -8, 'America/Los_Angeles'], 'Dövüş sanatlarını dünyaya sevdiren yıldız', 'Q16397'),
  person('al-pacino', 'Al Pacino', 'oyuncu', '1940-04-25', null, ['New York', 'ABD', 40.7128, -74.006, -5, 'America/New_York'], '"Yaralı Yüz"ün unutulmaz oyuncusu', 'Q41163'),
  person('robert-de-niro', 'Robert De Niro', 'oyuncu', '1943-08-17', null, ['New York', 'ABD', 40.7128, -74.006, -5, 'America/New_York'], 'İki Oscar\'lı usta oyuncu', 'Q36949'),
  person('meryl-streep', 'Meryl Streep', 'oyuncu', '1949-06-22', null, ['Summit', 'ABD', 40.7157, -74.3646, -5, 'America/New_York'], 'En çok Oscar adaylığı alan oyuncu', 'Q873'),
  person('robin-williams', 'Robin Williams', 'oyuncu', '1951-07-21', null, ['Chicago', 'ABD', 41.8781, -87.6298, -6, 'America/Chicago'], 'Güldürürken ağlatan usta oyuncu', 'Q83338'),
  person('tom-hanks', 'Tom Hanks', 'oyuncu', '1956-07-09', null, ['Concord', 'ABD', 37.978, -122.031, -8, 'America/Los_Angeles'], '"Forrest Gump"ın yıldızı', 'Q2263'),
  person('tom-cruise', 'Tom Cruise', 'oyuncu', '1962-07-03', null, ['Syracuse', 'ABD', 43.0481, -76.1474, -5, 'America/New_York'], '"Görevimiz Tehlike"nin yıldızı', 'Q37079'),
  person('johnny-depp', 'Johnny Depp', 'oyuncu', '1963-06-09', null, ['Owensboro', 'ABD', 37.7719, -87.1112, -6, 'America/Chicago'], 'Kaptan Jack Sparrow\'u yaratan oyuncu', 'Q37175'),
  person('brad-pitt', 'Brad Pitt', 'oyuncu', '1963-12-18', null, ['Shawnee', 'ABD', 35.3273, -96.9253, -6, 'America/Chicago'], '"Dövüş Kulübü"nün yıldızı', 'Q35332'),
  person('keanu-reeves', 'Keanu Reeves', 'oyuncu', '1964-09-02', null, ['Beyrut', 'Lübnan', 33.8938, 35.5018, 2, 'Asia/Beirut'], '"Matrix" ve "John Wick"in yıldızı', 'Q43416'),
  person('will-smith', 'Will Smith', 'oyuncu', '1968-09-25', null, ['Philadelphia', 'ABD', 39.9526, -75.1652, -5, 'America/New_York'], 'Rapten Oscar\'a uzanan yıldız', 'Q40096'),
  person('julia-roberts', 'Julia Roberts', 'oyuncu', '1967-10-28', null, ['Smyrna', 'ABD', 33.884, -84.5144, -5, 'America/New_York'], '"Özel Bir Kadın"ın yıldızı', 'Q40523'),
  person('leonardo-dicaprio', 'Leonardo DiCaprio', 'oyuncu', '1974-11-11', '02:47', ['Los Angeles', 'ABD', 34.0522, -118.244, -8, 'America/Los_Angeles'], '"Titanic"in yıldızı', 'Q38111'),
  person('angelina-jolie', 'Angelina Jolie', 'oyuncu', '1975-06-04', '09:09', ['Los Angeles', 'ABD', 34.0522, -118.244, -8, 'America/Los_Angeles'], 'Oscar\'lı oyuncu ve yardım elçisi', 'Q13909'),
  person('heath-ledger', 'Heath Ledger', 'oyuncu', '1979-04-04', null, ['Perth', 'Avustralya', -31.9505, 115.861, 8, 'Australia/Perth'], 'Joker rolüyle ölümünden sonra Oscar aldı', 'Q40572'),
  person('scarlett-johansson', 'Scarlett Johansson', 'oyuncu', '1984-11-22', null, ['New York', 'ABD', 40.7128, -74.006, -5, 'America/New_York'], '"Black Widow"un yıldızı', 'Q34436'),
  person('natalie-portman', 'Natalie Portman', 'oyuncu', '1981-06-09', null, ['Kudüs', 'İsrail', 31.7683, 35.2137, 2, 'Asia/Jerusalem'], '"Siyah Kuğu" ile Oscar alan oyuncu', 'Q37876'),
  person('emma-watson', 'Emma Watson', 'oyuncu', '1990-04-15', null, ['Paris', 'Fransa', 48.8566, 2.3522, 1, 'Europe/Paris'], 'Hermione\'yi canlandıran oyuncu', 'Q39476'),
  person('shah-rukh-khan', 'Shah Rukh Khan', 'oyuncu', '1965-11-02', null, ['Yeni Delhi', 'Hindistan', 28.6139, 77.209, 5.5, 'Asia/Kolkata'], 'Bollywood\'un kralı', 'Q9535'),
  person('soray', 'Türkan Şoray', 'oyuncu', '1945-06-28', null, ['İstanbul', 'Türkiye', 41.0478, 28.9336, 3, 'Europe/Istanbul'], 'Türk sinemasının Sultanı', 'Q447589'),
  person('sunal', 'Kemal Sunal', 'oyuncu', '1944-11-11', null, ['İstanbul', 'Türkiye', 41.0082, 28.9784, 3, 'Europe/Istanbul'], 'Türkiye\'yi en çok güldüren oyuncu', ''),
  person('alfred-hitchcock', 'Alfred Hitchcock', 'oyuncu', '1899-08-13', null, ['Londra', 'İngiltere', 51.5074, -0.1278, 0, 'Europe/London'], 'Gerilim sinemasının ustası', 'Q7374'),
  person('walt-disney', 'Walt Disney', 'oyuncu', '1901-12-05', null, ['Chicago', 'ABD', 41.8781, -87.6298, -6, 'America/Chicago'], 'Mickey Mouse\'un yaratıcısı', 'Q8704'),
  person('pele', 'Pelé', 'futbol', '1940-10-23', null, ['Três Corações', 'Brezilya', -21.695, -45.255, -3, 'America/Sao_Paulo'], 'Üç Dünya Kupası kazanan tek futbolcu', 'Q12897'),
  person('diego-maradona', 'Diego Maradona', 'futbol', '1960-10-30', null, ['Lanús', 'Arjantin', -34.7, -58.4, -3, 'America/Argentina/Buenos_Aires'], '"Tanrı\'nın Eli" golünün sahibi', 'Q17515'),
  person('johan-cruyff', 'Johan Cruyff', 'futbol', '1947-04-25', null, ['Amsterdam', 'Hollanda', 52.3676, 4.9041, 1, 'Europe/Amsterdam'], 'Total futbolun beyni', 'Q17163'),
  person('franz-beckenbauer', 'Franz Beckenbauer', 'futbol', '1945-09-11', null, ['Münih', 'Almanya', 48.1351, 11.582, 1, 'Europe/Berlin'], 'Almanya\'nın "Kayzer"i', 'Q4457'),
  person('zinedine-zidane', 'Zinedine Zidane', 'futbol', '1972-06-23', null, ['Marsilya', 'Fransa', 43.2965, 5.3698, 1, 'Europe/Paris'], '1998 Dünya Kupası\'nın kahramanı', 'Q1835'),
  person('david-beckham', 'David Beckham', 'futbol', '1975-05-02', null, ['Londra', 'İngiltere', 51.5074, -0.1278, 0, 'Europe/London'], 'Frikikleriyle ünlü İngiliz yıldız', 'Q10520'),
  person('thierry-henry', 'Thierry Henry', 'futbol', '1977-08-17', null, ['Les Ulis', 'Fransa', 48.682, 2.169, 1, 'Europe/Paris'], 'Arsenal tarihinin en golcü ismi', 'Q45901'),
  person('andres-iniesta', 'Andrés Iniesta', 'futbol', '1984-05-11', null, ['Fuentealbilla', 'İspanya', 39.267, -1.55, 1, 'Europe/Madrid'], 'İspanya\'ya Dünya Kupası\'nı getiren golün sahibi', 'Q43729'),
  person('ronaldinho', 'Ronaldinho', 'futbol', '1980-03-21', null, ['Porto Alegre', 'Brezilya', -30.0346, -51.2177, -3, 'America/Sao_Paulo'], 'Futbolu gülerek oynayan sihirbaz', 'Q39444'),
  person('zlatan-ibrahimovic', 'Zlatan Ibrahimović', 'futbol', '1981-10-03', null, ['Malmö', 'İsveç', 55.605, 13.0038, 1, 'Europe/Stockholm'], 'Özgüveniyle efsane olan golcü', 'Q46896'),
  person('cristiano-ronaldo', 'Cristiano Ronaldo', 'futbol', '1985-02-05', null, ['Funchal', 'Portekiz', 32.6669, -16.9241, 0, 'Atlantic/Madeira'], 'Beş Altın Top\'lu Portekizli yıldız', 'Q11571'),
  person('neymar', 'Neymar', 'futbol', '1992-02-05', null, ['Mogi das Cruzes', 'Brezilya', -23.523, -46.188, -3, 'America/Sao_Paulo'], 'Brezilya millî takımının en golcü ismi', 'Q142794'),
  person('luka-modric', 'Luka Modrić', 'futbol', '1985-09-09', null, ['Zadar', 'Hırvatistan', 44.1194, 15.2314, 1, 'Europe/Zagreb'], 'Savaş çocuğundan Altın Top\'a uzanan orta saha', 'Q483837'),
  person('mohamed-salah', 'Mohamed Salah', 'futbol', '1992-06-15', null, ['Nagrig', 'Mısır', 30.89, 30.82, 2, 'Africa/Cairo'], 'Liverpool\'un Mısırlı kralı', 'Q1354960'),
  person('kylian-mbappe', 'Kylian Mbappé', 'futbol', '1998-12-20', null, ['Paris', 'Fransa', 48.8566, 2.3522, 1, 'Europe/Paris'], '19 yaşında dünya şampiyonu olan golcü', 'Q21621995'),
  person('muhammad-ali', 'Muhammad Ali', 'spor', '1942-01-17', '18:35', ['Louisville', 'ABD', 38.2527, -85.7585, -5, 'America/Kentucky/Louisville'], '"Kelebek gibi uçan" boks efsanesi', 'Q36107'),
  person('michael-jordan', 'Michael Jordan', 'spor', '1963-02-17', null, ['New York', 'ABD', 40.7128, -74.006, -5, 'America/New_York'], 'Altı şampiyonluklu basketbol efsanesi', 'Q41421'),
  person('kobe-bryant', 'Kobe Bryant', 'spor', '1978-08-23', null, ['Philadelphia', 'ABD', 39.9526, -75.1652, -5, 'America/New_York'], 'Lakers\'ın "Black Mamba"sı', 'Q25369'),
  person('ayrton-senna', 'Ayrton Senna', 'spor', '1960-03-21', '02:35', ['São Paulo', 'Brezilya', -23.5505, -46.6333, -3, 'America/Sao_Paulo'], 'Üç kez Formula 1 şampiyonu', 'Q10490'),
  person('michael-schumacher', 'Michael Schumacher', 'spor', '1969-01-03', null, ['Hürth', 'Almanya', 50.877, 6.876, 1, 'Europe/Berlin'], 'Yedi kez Formula 1 şampiyonu', 'Q9671'),
  person('roger-federer', 'Roger Federer', 'spor', '1981-08-08', null, ['Basel', 'İsviçre', 47.5596, 7.5886, 1, 'Europe/Zurich'], '20 Grand Slam\'li tenis ustası', 'Q1426'),
  person('rafael-nadal', 'Rafael Nadal', 'spor', '1986-06-03', null, ['Manacor', 'İspanya', 39.5696, 3.2096, 1, 'Europe/Madrid'], 'Toprak kortun kralı', 'Q10132'),
  person('serena-williams', 'Serena Williams', 'spor', '1981-09-26', null, ['Saginaw', 'ABD', 43.4195, -83.9508, -5, 'America/Detroit'], '23 Grand Slam\'li tenis kraliçesi', 'Q11459'),
  person('usain-bolt', 'Usain Bolt', 'spor', '1986-08-21', null, ['Sherwood Content', 'Jamaika', 18.4, -77.63, -5, 'America/Jamaica'], 'Dünyanın en hızlı insanı', 'Q1189'),
  person('naim-suleymanoglu', 'Naim Süleymanoğlu', 'spor', '1967-01-23', null, ['Ptichar', 'Bulgaristan', 41.61, 25.49, 2, 'Europe/Sofia'], '"Cep Herkülü", üç olimpiyat altını sahibi', 'Q311259'),
  person('elvis-presley', 'Elvis Presley', 'muzik', '1935-01-08', '04:35', ['Tupelo', 'ABD', 34.2576, -88.7034, -6, 'America/Chicago'], 'Rock\'n\'roll\'un kralı', 'Q303'),
  person('john-lennon', 'John Lennon', 'muzik', '1940-10-09', null, ['Liverpool', 'İngiltere', 53.4084, -2.9916, 0, 'Europe/London'], 'Beatles\'ın kurucusu, "Imagine"ın sahibi', 'Q1203'),
  person('paul-mccartney', 'Paul McCartney', 'muzik', '1942-06-18', null, ['Liverpool', 'İngiltere', 53.4084, -2.9916, 0, 'Europe/London'], 'Beatles\'ın melodi ustası', 'Q2599'),
  person('bob-marley', 'Bob Marley', 'muzik', '1945-02-06', null, ['Nine Mile', 'Jamaika', 18.3, -77.35, -5, 'America/Jamaica'], 'Reggae\'yi dünyaya taşıyan ses', 'Q409'),
  person('freddie-mercury', 'Freddie Mercury', 'muzik', '1946-09-05', null, ['Zanzibar', 'Tanzanya', -6.1659, 39.2026, 3, 'Africa/Dar_es_Salaam'], 'Queen\'in eşsiz sesi', 'Q15869'),
  person('david-bowie', 'David Bowie', 'muzik', '1947-01-08', null, ['Londra', 'İngiltere', 51.5074, -0.1278, 0, 'Europe/London'], 'Her albümde kendini yeniden yaratan yıldız', 'Q5383'),
  person('michael-jackson', 'Michael Jackson', 'muzik', '1958-08-29', null, ['Gary', 'ABD', 41.5934, -87.3464, -6, 'America/Chicago'], 'Popun kralı', 'Q2831'),
  person('madonna', 'Madonna', 'muzik', '1958-08-16', null, ['Bay City', 'ABD', 43.5945, -83.8889, -5, 'America/Detroit'], 'Popun kraliçesi', 'Q1744'),
  person('whitney-houston', 'Whitney Houston', 'muzik', '1963-08-09', null, ['Newark', 'ABD', 40.7357, -74.1724, -5, 'America/New_York'], '"I Will Always Love You"nun sesi', 'Q34389'),
  person('amy-winehouse', 'Amy Winehouse', 'muzik', '1983-09-14', null, ['Londra', 'İngiltere', 51.5074, -0.1278, 0, 'Europe/London'], '"Back to Black"in sahibi', 'Q15897'),
  person('kurt-cobain', 'Kurt Cobain', 'muzik', '1967-02-20', null, ['Aberdeen', 'ABD', 46.9754, -123.816, -8, 'America/Los_Angeles'], 'Nirvana\'nın solisti', 'Q8446'),
  person('eminem', 'Eminem', 'muzik', '1972-10-17', null, ['St. Joseph', 'ABD', 39.7675, -94.8467, -6, 'America/Chicago'], '"Lose Yourself" ile Oscar alan rapçi', 'Q5608'),
  person('shakira', 'Shakira', 'muzik', '1977-02-02', null, ['Barranquilla', 'Kolombiya', 10.9685, -74.7813, -5, 'America/Bogota'], 'Latin popun dünya yıldızı', 'Q34424'),
  person('beyonce', 'Beyoncé', 'muzik', '1981-09-04', null, ['Houston', 'ABD', 29.7604, -95.3698, -6, 'America/Chicago'], 'En çok Grammy kazanan sanatçı', 'Q36153'),
  person('rihanna', 'Rihanna', 'muzik', '1988-02-20', null, ['Saint Michael', 'Barbados', 13.1, -59.6167, -4, 'America/Barbados'], '"Umbrella"dan milyarderliğe uzanan yıldız', 'Q36844'),
  person('adele', 'Adele', 'muzik', '1988-05-05', null, ['Londra', 'İngiltere', 51.5074, -0.1278, 0, 'Europe/London'], 'Kalp kırıklığını şarkıya çeviren ses', 'Q23215'),
  person('lady-gaga', 'Lady Gaga', 'muzik', '1986-03-28', null, ['New York', 'ABD', 40.7128, -74.006, -5, 'America/New_York'], 'Müzikten sinemaya uzanan sıra dışı yıldız', 'Q19848'),
  person('taylor-swift', 'Taylor Swift', 'muzik', '1989-12-13', null, ['West Reading', 'ABD', 40.3337, -75.9474, -5, 'America/New_York'], 'Hayatını şarkıya yazan pop yıldızı', 'Q26876'),
  person('lana-del-rey', 'Lana Del Rey', 'muzik', '1985-06-21', null, ['New York', 'ABD', 40.7128, -74.006, -5, 'America/New_York'], 'Melankolik popun sesi', 'Q37150'),
  person('aksu', 'Sezen Aksu', 'muzik', '1954-07-13', null, ['Denizli', 'Türkiye', 37.9219, 28.9225, 3, 'Europe/Istanbul'], 'Türk popunun Minik Serçe\'si', 'Q298139'),
  person('manco', 'Barış Manço', 'muzik', '1943-01-02', null, ['İstanbul', 'Türkiye', 41.0233, 29.0156, 3, 'Europe/Istanbul'], 'Anadolu rock\'ın gezgin ozanı', 'Q442656'),
  person('tarkan', 'Tarkan', 'muzik', '1972-10-17', null, ['Alzey', 'Almanya', 49.746, 8.115, 1, 'Europe/Berlin'], '"Şımarık"la dünyaya açılan megastar', 'Q485771'),
  person('frederic-chopin', 'Frédéric Chopin', 'muzik', '1810-03-01', null, ['Żelazowa Wola', 'Polonya', 52.257, 20.312, 1, 'Europe/Warsaw'], 'Piyanonun şairi', 'Q1268'),
  person('pyotr-ilyich-tchaikovsky', 'Pyotr İlyiç Çaykovski', 'muzik', '1840-05-07', null, ['Votkinsk', 'Rusya', 57.05, 54, 4, 'Europe/Samara'], '"Kuğu Gölü"nün bestecisi', 'Q7315'),
  person('vincent-van-gogh', 'Vincent van Gogh', 'sanat', '1853-03-30', '11:00', ['Zundert', 'Hollanda', 51.471, 4.655, 1, 'Europe/Amsterdam'], '"Yıldızlı Gece"nin ressamı', 'Q5582'),
  person('claude-monet', 'Claude Monet', 'sanat', '1840-11-14', null, ['Paris', 'Fransa', 48.8566, 2.3522, 1, 'Europe/Paris'], 'İzlenimciliğin kurucusu', 'Q296'),
  person('pablo-picasso', 'Pablo Picasso', 'sanat', '1881-10-25', '23:15', ['Málaga', 'İspanya', 36.7213, -4.4214, 1, 'Europe/Madrid'], 'Kübizmin öncüsü', 'Q5593'),
  person('dali', 'Salvador Dalí', 'sanat', '1904-05-11', '08:45', ['Figueres', 'İspanya', 42.2667, 2.9617, 1, 'Europe/Madrid'], 'Eriyen saatlerin ressamı', 'Q5577'),
  person('andy-warhol', 'Andy Warhol', 'sanat', '1928-08-06', null, ['Pittsburgh', 'ABD', 40.4406, -79.9959, -5, 'America/New_York'], 'Pop art\'ın kurucusu', 'Q5603'),
  person('coco-chanel', 'Coco Chanel', 'sanat', '1883-08-19', '16:00', ['Saumur', 'Fransa', 47.26, -0.077, 1, 'Europe/Paris'], 'Modayı kökten değiştiren tasarımcı', 'Q45661'),
  person('victor-hugo', 'Victor Hugo', 'sanat', '1802-02-26', '22:30', ['Besançon', 'Fransa', 47.2378, 6.0241, 1, 'Europe/Paris'], '"Sefiller"in yazarı', 'Q535'),
  person('leo-tolstoy', 'Lev Tolstoy', 'sanat', '1828-09-09', null, ['Yasnaya Polyana', 'Rusya', 54.075, 37.526, 3, 'Europe/Moscow'], '"Savaş ve Barış"ın yazarı', 'Q7243'),
  person('fyodor-dostoyevsky', 'Fyodor Dostoyevski', 'sanat', '1821-11-11', null, ['Moskova', 'Rusya', 55.7558, 37.6173, 3, 'Europe/Moscow'], '"Suç ve Ceza"nın yazarı', 'Q991'),
  person('oscar-wilde', 'Oscar Wilde', 'sanat', '1854-10-16', null, ['Dublin', 'İrlanda', 53.3498, -6.2603, 0, 'Europe/Dublin'], '"Dorian Gray\'in Portresi"nin yazarı', 'Q30875'),
  person('franz-kafka', 'Franz Kafka', 'sanat', '1883-07-03', null, ['Prag', 'Çekya', 50.0755, 14.4378, 1, 'Europe/Prague'], '"Dönüşüm"ün yazarı', 'Q905'),
  person('virginia-woolf', 'Virginia Woolf', 'sanat', '1882-01-25', null, ['Londra', 'İngiltere', 51.5074, -0.1278, 0, 'Europe/London'], '"Kendine Ait Bir Oda"nın yazarı', 'Q40909'),
  person('agatha-christie', 'Agatha Christie', 'sanat', '1890-09-15', null, ['Torquay', 'İngiltere', 50.4619, -3.5253, 0, 'Europe/London'], 'Polisiyenin kraliçesi', 'Q35064'),
  person('ernest-hemingway', 'Ernest Hemingway', 'sanat', '1899-07-21', null, ['Oak Park', 'ABD', 41.885, -87.7845, -6, 'America/Chicago'], '"Yaşlı Adam ve Deniz"in yazarı', 'Q23434'),
  person('gabriel-garcia-marquez', 'Gabriel García Márquez', 'sanat', '1927-03-06', null, ['Aracataca', 'Kolombiya', 10.591, -74.19, -5, 'America/Bogota'], '"Yüzyıllık Yalnızlık"ın yazarı', 'Q5878'),
  person('j-k-rowling', 'J. K. Rowling', 'sanat', '1965-07-31', null, ['Yate', 'İngiltere', 51.54, -2.418, 0, 'Europe/London'], 'Harry Potter\'ın yaratıcısı', 'Q34660'),
  person('orhan-pamuk', 'Orhan Pamuk', 'sanat', '1952-06-07', null, ['İstanbul', 'Türkiye', 41.0082, 28.9784, 3, 'Europe/Istanbul'], 'Nobel alan ilk Türk yazar', 'Q241248'),
];
