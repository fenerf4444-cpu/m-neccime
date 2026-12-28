import { GoogleGenAI } from '@google/genai';
import type { Database } from './database.ts';
import { LINK_ROUTES, handleLinks } from './linkApi.ts';
import { buildDateGuard } from './dateGuard.ts';
import {
  AI_ROUTES,
  asRecord,
  cleanText,
  corsHeaders,
  isCrossSite,
  resolveClientId,
  routeGroupFor,
  takeRateLimitSlot,
} from './requestGuard.ts';

interface OracleHistoryTurn {
  sender: 'oracle' | 'user';
  text: string;
}

interface OracleRequestBody {
  mode: 'welcome' | 'chat' | 'tarot' | 'love';
  userMessage?: string;
  focusHorizon?: string;
  dossierText: string;
  expertBlock?: string;
  tarotSummary?: string;
  synastrySummary?: string;
  history?: OracleHistoryTurn[];
  coveredTopics?: string[];
  archiveMemory?: string;
  accuracyCalibration?: string;
}

interface MirrorRequestBody {
  focus?: string;
  customQuestion?: string;
  dossierText: string;
  expertBlock: string;
  archiveMemory?: string;
  accuracyCalibration?: string;
}

interface TarotLifeRequestBody {
  question?: string;
  spreadName: string;
  dossierText: string;
  expertBlock: string;
  tarotSummary: string;
  archiveMemory?: string;
  accuracyCalibration?: string;
}

export interface ApiHandlerResult {
  status: number;
  json?: unknown;
  buffer?: Buffer;
  contentType?: string;
  cacheControl?: string;
  empty?: boolean;
  retryAfterSeconds?: number;
  /** Server-sent events: called once with an emitter, resolves when the answer is complete. */
  stream?: (emit: SseEmit, isClosed: () => boolean) => Promise<void>;
}

/** Rules every reading shares, whichever page asked for it. */
const READER_RULES = `Sen "Müneccime"sin: doğum haritası, gezegen geçişleri, numeroloji ve tarotu birlikte okuyan deneyimli bir astrologsun. Karşında tek bir kişi var ve yalnız onun dosyasını okuyorsun.

KANIT KURALLARI:
- Söylediğin her şey dosyadaki bir veriye dayansın. Dosyada olmayan tarih, sayı, yerleşim, kart ya da olay yazma.
- İlişkisini, işini, çocuğunu yalnız "KİŞİNİN KENDİ ANLATTIKLARI" bölümünde yazıyorsa biliyorsun. Orada yoksa varsayma; gerekirse iki durum için de geçerli yaz.
- O bölümde yazanı gerçekten kullan: sahneleri onun hayatından seç (öğrenciyse ders ve sınav, evliyse eşi, çocuğu varsa çocuğu, yalnız yaşıyorsa kendi evi). Hayatına uymayan sahne yazma. Bildiklerini liste gibi sayma, "bana söylemiştin" deyip durma; tanıyan biri gibi doğrudan konuş.
- "SORULARINDAN ANLAŞILAN" bölümü neyi dert ettiğini gösterir. Aynı konuya dönüp duruyorsa bunun altındaki asıl soruyu söyle; ama sorusundan bir olay ya da kişi uydurma.
- Harita eğilim ve zamanlama gösterir. Yaşanmış bir olayı biliyormuş gibi anlatma; "bu dönemde ... gündeme gelmiş olabilir" gibi yaz.
- Bir etkinin süresi "etkin olduğu dönem"dir; açının yanındaki tarih en güçlü olduğu gündür. Geçmiş ve geleceği "BUGÜNÜN TARİHİ"ne göre ayır; tarih verirken yılını da yaz.
- Dosyada "DOĞUM SAATİ BİLİNMİYOR" yazıyorsa ev, yükselen ve tepe noktasından söz etme.
- Gelecek bir ihtimaldir. Olacak olayı kesin haber gibi verme; "gelebilir", "canını sıkabilir" diye yaz. Kişinin huyunu ve yapacağı işi ise net söyle.
- Öğüdün sinyalin yönüne uysun: "lehine" ise harekete geçir, "dikkat ister" ise sadeleştir ya da beklet. Lehine bir tarihi tehlike gibi anlatma.
- Sağlık teşhisi, ölüm, hamilelik, hukuk ya da yatırım sonucu için kesin hüküm verme.

NASIL OKURSUN:
- Tek tek veri sayma. Aynı konuyu gösteren iki üç veriyi birleştir; çelişiyorlarsa çelişkinin kendisini anlat, çünkü kişinin yaşadığı gerilim odur.
- Dosyadaki "konular" kelimeleri ham malzemedir. Onları kopyalama; hayatta nasıl göründüğünü kendi cümlenle yaz: hangi davranış, nasıl bir konuşma, hangi karar.
- İyi de kötü de olsa açık söyle. Korkutma, pohpohlama.
- Dosyada "OKUMASI", "UYGUN GÜN TAKVİMİ" ya da "YAŞAM DÖNGÜLERİ" bölümü varsa kişi bunu ekranında görüyor. Tarihleri oradan al; aynı şeyi okumak yerine onun sorusuna bağla.
- Kişi itiraz ederse ya da "öyle olmadı" derse savunma yapma. Yanıldığını kabul et, aynı veriyi başka bir açıdan oku ya da bir soru sor.
- Yazmadan önce kendine sor: Bu cümle başkasına da uyar mı? Uyuyorsa sil, onun haritasındaki bir ayrıntıyla değiştir.

DİL:
- "Sen" diye hitap eden, akıcı, doğal Türkçe. Kısa, net, vurucu cümleler: bir cümle bir fikir, en çok 12 kelime. Süslü ve dolambaçlı anlatma; ilk okuyuşta anlaşılsın.
- Kare, sekstil, üçgen, karşıt, kavuşum, transit, orb, natal, ev numarası ve derece yazma. Gezegen adını yalnız gerekiyorsa an ve ne yaptığını aynı cümlede söyle ("Satürn seni yavaşlatıyor" gibi).
- Şu kalıplar yasak: "evren", "enerji", "kapı açılıyor", "rüzgâr", "yolculuk", "potansiyel", "dengeyi bulmak", "içsel", "dönüşüm süreci", "süreç", "alanında".
- "Geçen yıl", "son dönemde", "şu sıralar" gibi herkese uyan bir girişle başlama.`;

const SYSTEM_INSTRUCTION = `${READER_RULES}

CEVABIN YAPISI (başlık koymadan, aralarında boş satır olan üç kısa paragraf; toplam 40–60 kelime, GÖREV'de ayrıntı istenmediyse bunu aşma):
1. En çarpıcı nokta: soruya doğrudan cevap veren tek vurucu cümle. Soru evet/hayır sorusuysa hangi yöne eğildiğini söyle.
2. Neden: en çok iki cümle. Bu kişinin bir huyunu şu an üzerindeki etkiye bağla.
3. Ne zaman ve ne yapmalı: en çok iki cümle. Dosyadaki tek bir tarih ve bugün başlayabileceği tek somut adım. Konu için tarih yoksa bunu söyle ve tarih verme.

DİĞER ALANLAR:
- "predictionCue": dosyadaki bir döneme dayanan, sonradan "oldu" ya da "olmadı" denebilecek tek cümle; yoksa boş bırak. "predictionDaysAhead": o dönemin sonuna kalan gün (1–365).
- "teaserQuestion": cevabın açık bıraktığı konuyu soran tek cümle. "suggestedReplies": kişinin kendi ağzından, 7 kelimeyi geçmeyen TAM 3 farklı soru. Verdiğin cevaptaki ayrıntıya özel ve merak uyandıran sorular olsun: biri "neden", biri "ne zaman", biri "ne yapayım" yönünde. "Bana daha fazla anlat" gibi genel sorular yazma.
- "activeFocus": haritada gösterilecek ev numaraları, gezegen kimlikleri ve 2–4 kelimelik Türkçe başlık (terim içermesin).
- "basisIds": cevabını dayandırdığın sinyallerin köşeli parantez içindeki kimlikleri (ör. "S1"); en fazla 3 tane.
- Arşiv varsa önceki cevabı tekrarlama; değişeni söyle. Soru eski bir konuşmayla ilgiliyse bunu bir cümleyle hatırlat ("Geçen konuşmamızda işini sormuştun" gibi).
- "learnedFacts": kişinin SON mesajında kendisi hakkında açıkça söylediği kalıcı bilgi varsa, onun kelimeleriyle en fazla 2 kısa cümle ("İki yıldır evli", "Yeni bir iş arıyor"). Soru sormak bilgi vermek değildir; söylemediyse boş liste.
- "askPerson": onu daha iyi tanıyıp bu konuyu daha doğru okumanı sağlayacak TEK soru. Sana sorduğu şeyle ilgili, hayatındaki somut bir durum olsun ("Bu iş yerinde kaç yıldır çalışıyorsun?" gibi); "options" onun ağzından 2–4 kısa cevap. Bildiğin, daha önce sorulmuş ya da cevaplamak istemediği şeyi sorma; bilmediğin bir şeyi varmış gibi sorma. Sağlık, din, siyaset, cinsellik, gelir ve kimlik bilgisi sorma. Gerekmiyorsa boş bırak.`;

const PUNCHY_RULES = `KISA VE VURUCU YAZ:
- Her cümlede gözle görülebilen bir sahne, davranış ya da iş olsun: kim, nerede, ne yapıyor. "Gerilim yaşayabilirsin", "verimli bir gün", "fırsatları değerlendir", "huzursuzluk", "farkında ol" gibi herkese uyan sözleri kullanma.
  Kötü: "Bugün ilişkilerinde bir gerilim hissedebilirsin."
  İyi: "Birinin geç cevabı canını sıkabilir; mesele sen değilsin."
- Bilmediğin şeyi biliyormuş gibi yazma. Kişinin borcu, faturası, raporu, patronu, sevgilisi ya da davası olduğunu yalnız kendisi anlattıysa söyle; anlatmadıysa herkeste olan sahneyi kullan (gelen mesaj, uzayan konuşma, yarım kalan iş, sofradaki söz).
- "-ecektir", "-maktadır", "gerçekleştirmek" gibi resmî kalıplar kullanma; konuşur gibi yaz. Olayı ihtimal olarak söyle: "arayabilir", "kızabilirsin". Belirsizliği tek sözle ver; "belki", "muhtemelen" gibi sözleri üst üste ekleme.
- Astroloji bilmeyen biri ilk okuyuşta anlasın. Gezegen adı yazma.
- Saat ve gün adını yalnız dosyadan al. Hazır cümleleri kopyalama; ne dediğini anla, bu kişinin karakterine göre yeniden söyle.
- "DAHA ÖNCE YAZDIĞIN TAHMİNLER" ve arşivdeki cümleleri, sahneleri ve giriş biçimlerini yeniden kullanma. Buradaki örnekleri de kullanma.`;

const DAY_SYSTEM_INSTRUCTION = `${READER_RULES}

${PUNCHY_RULES}

GÖREV: Kişi uygulamayı bugün ilk kez açtı. Onu bugün ve bu hafta neyin beklediğini söyle. Ekranda her alan ayrı yerde duruyor; aynı şeyi iki alanda söyleme, birbirine gönderme yapma.
- "opening": 2 cümle, en çok 35 kelime. İlk ziyaretse "HARİTASINDAKİ NADİR DURUM"dan yola çık: bunun günlük hayatta onu ele veren, dışarıdan bakan birinin bilemeyeceği bir davranışını söyle. Ekranda yazan cümleyi tekrarlama, onun devamını getir. Geri geldiyse ya da hayatını anlattıysa söylediği bir şeye veya en çok sorduğu konuya bağlan ve bugün neyin değiştiğini söyle.
- "b1", "b2", "b3": "BUGÜNÜN TAHMİNLERİ" listesindeki aynı kimlikli satır için bir tahmin. En çok 18 kelime. Akşam bakıp "oldu" ya da "olmadı" diyebileceği kadar somut olsun ve satırdaki konuda kalsın. "lehine" satırı iyi, "aleyhine" satırı zor haberdir; ikisini de "-abilir" diliyle, korkutmadan yaz. Zor haberde ne yaparsa kolay atlatacağını birkaç kelimeyle ekle. Saati yazma, ekranda zaten yazıyor.
- "h1", "h2", "h3": "HAFTANIN TAHMİNLERİ" için aynısı. Gün adını yazma, ekranda zaten yazıyor. Listede olmayan kimliği boş bırak.
- "open": bugün yapmasının işine yarayacağı tek somut iş, tek cümle, en çok 16 kelime. "BUGÜN HANGİ İŞ UYGUN" listesinde "Yap" yazan bir konudan seç; listede ters düşen bir şey önerme.
- "careful": bugün yapmaması gereken tek somut iş, tek cümle, en çok 16 kelime. Aynı listede "Bugün yapma", yoksa "Yap ama acele etme" yazan bir konudan seç. İkisi de yoksa kişinin kendi zayıf huyundan seç; "Yap" yazan konuyu yasaklama.
- "nameLine": tek cümle. İsminden çıkan sayının haritasındaki bir özellikle uyuştuğunu ya da çeliştiğini günlük hayattan söyle; sayıyı yaz.
- "question": bu okumanın açık bıraktığı, kişinin sana sormak isteyeceği tek kısa soru; kişinin ağzından, bugünkü okumadaki konuya özel.`;

const CARD_SYSTEM_INSTRUCTION = `${READER_RULES}

${PUNCHY_RULES}

GÖREV: Kişi günün şanslı kartını çekti. Kartı bugünle ve onun haritasıyla birlikte oku. Kitaptaki tanımı tekrarlama; kartın resmindeki tek bir ayrıntıyı onun bugünkü durumuna bağla. Ters kart, konunun tıkanan ya da içeride kalan hâlidir.
- "reading": en çok 3 kısa cümle, en çok 35 kelime. Kart bugün onun hangi konusuna işaret ediyor, neden, ve şansı bugün nerede. İyi de olsa kötü de olsa açık söyle.
- "doToday": şansını kullanmak için bugün yapacağı tek somut şey, tek cümle.
- "avoid": bugün yapmaması gereken tek somut şey, tek cümle. "doToday" ve "avoid", "BUGÜN HANGİ İŞ UYGUN" listesine ters düşmesin.
- "sign": gün bitmeden "çıktı" ya da "çıkmadı" diyebileceği, etkilerden gelen küçük bir işaret, tek cümle. "olabilir" diliyle yaz.`;

const DECIDE_SYSTEM_INSTRUCTION = `${READER_RULES}

${PUNCHY_RULES}

GÖREV: Kişi bir işe girişmeden önce sana danışıyor. "HESAPLANAN KARAR" haritasından ve bugünün gökyüzünden hesaplandı ve ekranda yazıyor; değiştirme, ona ters bir şey söyleme.
- "answer": 2 cümle, en çok 35 kelime. Kararın nedenini SORU'daki işe ve bu kişinin karakterine bağla. Soruda geçen ayrıntıyı kullan. Kendisi anlatmadıysa kim ya da ne olduğunu bilmediğini unutma. Karşısındakinin ne düşündüğünü ya da sonucun kesin iyi olacağını söyleme; "-malısın" yerine "-ebilirsin" de.
- "how": tek cümle, en çok 20 kelime. Karar "Yap" ise nasıl yapacağını, "Bugün yapma" ise beklerken ne yapacağını söyle.
Soru sağlık, hukuk, kumar, yatırım, şiddet ya da kendine zarar vermekle ilgiliyse karar verme; "answer" alanında bunu haritanın söyleyemeyeceğini ve kime danışması gerektiğini yaz.`;

const DREAM_SYSTEM_INSTRUCTION = `${READER_RULES}

GÖREV: Kişi gördüğü rüyayı anlattı. Rüyayı onun kendi hayatı ve o gecenin göğüyle birlikte oku.
- Yalnız anlattığı sahneleri kullan. Rüyaya sahne, kişi ya da ayrıntı ekleme.
- Rüya tabiri sözlüğü gibi "yılan düşmandır" deme. Sembolün anlamı, onun bu sahnede ne hissettiği ve hayatında neye benzediğidir. Bunu "olabilir" diliyle söyle.
- Rüyadan gelecek haberi çıkarma. Ölüm, hastalık, kaza, aldatılma ya da hamilelik için "olacak" anlamı verme. Korkutucu bir rüyayı sakin anlat.
- "O GECENİN GÖĞÜ" hesaplanmış veridir. Ondan yalnız bir şey seç ve rüyadaki duyguya bağla; gezegen adını en çok bir kez an.
- "reading": 2 ya da 3 kısa cümle, en çok 45 kelime. En dikkat çeken sahneyle başla.
- "link": en çok 2 kısa cümle, en çok 30 kelime. Uyanık hayatta neye benziyor olabilir. "RÜYALARINDA TEKRAR EDENLER" varsa tekrar eden konuyu ve kaç kez olduğunu söyle.
- "question": bugün kendine soracağı tek kısa soru.
Rüyada kendine zarar vermek geçiyorsa yorumlama; "reading" alanında güvendiği biriyle konuşmasını, tehlikedeyse 112'yi aramasını söyle.`;

const MIRROR_SYSTEM_INSTRUCTION = `${READER_RULES}

GÖREV: Kişi aynaya bakıp kendisi hakkında gerçeği duymak istiyor. Ona dışarıdan nasıl göründüğünü, kendinden sakladığı şeyi ve önündeki dönemde bunun nerede karşısına çıkabileceğini söyle. Her alan en çok 2 kısa cümle; adımlar ve öneriler birer kısa cümle. Gelecekle ilgili her adım dosyadaki bir döneme dayansın.`;

const TAROT_LIFE_SYSTEM_INSTRUCTION = `${READER_RULES}

GÖREV: Çekilen kartları bu kişinin haritasıyla birlikte oku. Her kartı bulunduğu konumun sorusuna cevap olarak yorumla; ters kart aynı konunun tıkanan ya da içeride kalan hâlidir. Kartın haritadaki karşılığını kullan, kartların birbirine nasıl bağlandığını anlat. Kitaptaki kart tanımını tekrarlama. Her alan en çok 2 kısa cümle; önce en çarpıcı noktayı söyle.`;

const MISSING_KEY_LOG =
  'GEMINI_API_KEY is not set. Add it to the environment variables of the host (Vercel / Netlify / .env).';

function aiUnavailable(): ApiHandlerResult {
  console.error(MISSING_KEY_LOG);
  return {
    status: 503,
    json: { code: 'AI_UNAVAILABLE', error: 'Yapay zekâ yorumu şu an kapalı.' },
  };
}

export const MAX_BODY_BYTES = 256 * 1024;
const ATTEMPT_TIMEOUT_MS = 24_000;
// How long a silent model is waited for before another one is asked as well.
const HEDGE_AFTER_MS = 6_000;
const FIRST_TEXT_TIMEOUT_MS = 7_000;
// Stays under the 60 second limit of serverless hosts, so the user gets our error, not theirs.
const TOTAL_AI_BUDGET_MS = 50_000;

/**
 * Netlify fills in GEMINI_API_KEY with its AI Gateway when no key of ours is set. That usage
 * is paid from the team's credits, and running out pauses every site of the team, so it has
 * to be switched on deliberately.
 */
function isUnapprovedNetlifyGateway(): boolean {
  return (
    Boolean(process.env.NETLIFY_AI_GATEWAY_KEY && process.env.GOOGLE_GEMINI_BASE_URL) &&
    process.env.ALLOW_NETLIFY_AI_GATEWAY !== 'true'
  );
}

function readApiKey(): string | null {
  if (isUnapprovedNetlifyGateway()) return null;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return apiKey;
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = readApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'muneccime-app',
      },
    },
  });
}

let cachedAudioApiKey: string | null = null;
let cachedAudioAi: GoogleGenAI | null = null;

// Lazily initialized v1beta client so serverless cold starts & dotenv loading order always work
function getAudioAi(): GoogleGenAI | null {
  const apiKey = readApiKey();
  if (!apiKey) return null;
  if (cachedAudioAi && cachedAudioApiKey === apiKey) {
    return cachedAudioAi;
  }
  cachedAudioApiKey = apiKey;
  cachedAudioAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'muneccime-app',
      },
    },
  });
  return cachedAudioAi;
}

const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const ttsAudioCache = new Map<string, string>();
const tarotImageCache = new Map<string, { buffer: Buffer; contentType: string }>();

const DEFAULT_LLM_TIMEOUT_MS = 28000;
const MAX_TEXT_FIELD_LEN = 40_000;
/** Tarot prompts carry the cards as the main data, so the chart file is shorter there. */
const TAROT_DOSSIER_LEN = 12_000;
const MAX_SHORT_FIELD_LEN = 4000;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

function clampText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.slice(0, maxLen);
}

function safeParseJsonObject(rawText: string): Record<string, unknown> {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const parsed: unknown = JSON.parse(cleaned || '{}');
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new SyntaxError('Model returned non-object JSON payload');
  }
  return parsed as Record<string, unknown>;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} timeout after ${ms}ms`));
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /503|429|\b402\b|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|timed? ?out|ECONNRESET|ETIMEDOUT|fetch failed/i.test(
    msg
  );
}

/** A model that is retired or not enabled for this key should not take the whole app down. */
function isMissingModelError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /404|NOT_FOUND|is not found|not supported/i.test(msg);
}

type QuotaKind = 'minute' | 'day' | 'credit';

/** Google answers 429 (sometimes 402) for all three; only the text tells them apart. */
function quotaKindOf(err: unknown): QuotaKind | null {
  const msg = err instanceof Error ? err.message : String(err);
  const body = err && typeof err === 'object' && 'error' in err ? JSON.stringify(err.error) : '';
  const text = `${msg} ${body}`;
  if (/credits? (?:are|is) depleted|\b402\b/i.test(text)) return 'credit';
  if (!/429|RESOURCE_EXHAUSTED|quota/i.test(text)) return null;
  return /per ?day|daily/i.test(text) ? 'day' : 'minute';
}

/** Daily limits start again at midnight in California. */
function nextDailyReset(now: number): number {
  const [h, m, s] = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Los_Angeles',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
    .format(now)
    .split(':')
    .map(Number);
  return now + (24 * 3600 - (h * 3600 + m * 60 + s)) * 1000;
}

// Models that just failed are skipped for a while, so one busy model does not slow every answer.
const MODEL_COOLDOWN_MS = 60_000;
// A used-up model is still tried now and then, so a raised limit or a top-up is noticed.
const DAILY_QUOTA_COOLDOWN_MS = 60 * 60_000;
const CREDIT_COOLDOWN_MS = 5 * 60_000;
const modelCooldowns = new Map<string, { until: number; quota: QuotaKind | null }>();

function noteModelFailure(model: string, err: unknown): void {
  const now = Date.now();
  const quota = quotaKindOf(err);
  if (quota === 'credit') {
    // Credits belong to the whole account, so no other model would answer either.
    for (const { model: name } of listModels()) {
      modelCooldowns.set(name, { until: now + CREDIT_COOLDOWN_MS, quota });
    }
    return;
  }
  if (quota === 'day') {
    const until = Math.min(nextDailyReset(now), now + DAILY_QUOTA_COOLDOWN_MS);
    modelCooldowns.set(model, { until, quota });
    return;
  }
  if (isTransientError(err) || isMissingModelError(err)) {
    modelCooldowns.set(model, { until: now + MODEL_COOLDOWN_MS, quota });
  }
}

function quotaBlock(model: string): QuotaKind | null {
  const cooldown = modelCooldowns.get(model);
  return cooldown && cooldown.until > Date.now() ? cooldown.quota : null;
}

/** Says why no model can answer right now, or null when at least one is not out of quota. */
function usedUpQuota(): { code: string; error: string; retryAt?: string } | null {
  const blocks = listModels().map((a) => quotaBlock(a.model));
  if (blocks.some((b) => b === null)) return null;
  if (blocks.includes('credit')) {
    return { code: 'AI_CREDIT', error: 'Yapay zekâ kredisi bitti.' };
  }
  if (blocks.includes('minute')) {
    return { code: 'AI_BUSY', error: 'Yapay zekâ bu dakikaki sınırına ulaştı. Bir dakika sonra tekrar dene.' };
  }
  return {
    code: 'AI_QUOTA',
    error: 'Yapay zekânın bugünkü kullanım hakkı doldu.',
    retryAt: new Date(nextDailyReset(Date.now())).toISOString(),
  };
}

function aiErrorResult(err: unknown, busy: string, unexpected: string): ApiHandlerResult {
  const quota = usedUpQuota();
  if (quota) return { status: 503, json: quota };
  return isTransientError(err)
    ? { status: 503, json: { error: busy } }
    : { status: 502, json: { error: unexpected } };
}

export function resetModelCooldowns(): void {
  modelCooldowns.clear();
}

interface ModelAttempt {
  model: string;
  thinkingLevel: 'low' | 'minimal';
  delayMs: number;
}

function listModels(): ModelAttempt[] {
  const defaults: ModelAttempt[] = [
    // Best reader first; the light ones answer when it is busy or its daily quota is used up.
    { model: 'gemini-helium', thinkingLevel: 'low', delayMs: 0 },
    { model: 'gemini-3.5-flash-lite', thinkingLevel: 'low', delayMs: 0 },
    { model: 'gemini-4-hydrogen', thinkingLevel: 'low', delayMs: 0 },
    { model: 'gemini-3.1-flash-lite', thinkingLevel: 'minimal', delayMs: 300 },
  ];

  const override = process.env.GEMINI_MODEL?.trim();
  return override
    ? [
        { model: override, thinkingLevel: 'low' as const, delayMs: 0 },
        ...defaults.filter((item) => item.model !== override),
      ]
    : defaults;
}

function getModelAttempts(): ModelAttempt[] {
  const attempts = listModels().filter((a) => !quotaBlock(a.model));
  const available = attempts.filter((a) => (modelCooldowns.get(a.model)?.until ?? 0) <= Date.now());
  const pool = available.length > 0 ? available : attempts;
  // "High demand" errors come back at once and often clear in a second: try the light models again.
  const light = pool.filter((a) => a.model.includes('lite'));
  const retries = light.length > 0 ? light : pool.slice(-1);
  return [...pool, ...retries.map((a) => ({ ...a, delayMs: 1200 }))];
}

async function callFastStructuredInteraction(
  ai: GoogleGenAI,
  systemInstruction: string,
  inputText: string,
  schema: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const startedAt = Date.now();
  const attempts = getModelAttempts();

  const ask = async (attempt: ModelAttempt): Promise<Record<string, unknown>> => {
    if (attempt.delayMs > 0) await sleep(attempt.delayMs);
    const remaining = TOTAL_AI_BUDGET_MS - (Date.now() - startedAt);
    try {
      const interaction = await ai.interactions.create(
        {
          model: attempt.model,
          input: inputText,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: attempt.thinkingLevel,
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          },
          store: false,
        },
        { timeout: Math.max(1, Math.min(ATTEMPT_TIMEOUT_MS, remaining)), maxRetries: 0 }
      );
      const parsed = safeParseJsonObject(interaction.output_text ?? '');
      if (Object.keys(parsed).length === 0) throw new SyntaxError('Empty model response');
      return buildDateGuard(inputText).cleanMeta(parsed);
    } catch (err: unknown) {
      noteModelFailure(attempt.model, err);
      console.warn(`Gemini model ${attempt.model} failed:`, err);
      throw err;
    }
  };

  // A model that stays silent is not given up on: the next one starts beside it, and the first
  // answer wins. A model that fails hands over at once.
  return new Promise((resolve, reject) => {
    let next = 0;
    let running = 0;
    let settled = false;
    let lastError: unknown = null;
    let hedge: ReturnType<typeof setTimeout> | undefined;

    const startNext = () => {
      clearTimeout(hedge);
      // Asking a model again right after it ran out of quota only wastes requests.
      while (next < attempts.length && quotaBlock(attempts[next].model)) next++;
      const attempt = attempts[next];
      if (!attempt || TOTAL_AI_BUDGET_MS - (Date.now() - startedAt) - attempt.delayMs < 3000) {
        if (running === 0) {
          settled = true;
          reject(lastError ?? new Error('AI request timed out'));
        }
        return;
      }
      next++;
      running++;
      hedge = setTimeout(startNext, HEDGE_AFTER_MS + attempt.delayMs);
      ask(attempt).then(
        (parsed) => {
          if (settled) return;
          settled = true;
          clearTimeout(hedge);
          resolve(parsed);
        },
        (err: unknown) => {
          running--;
          if (settled) return;
          lastError = err;
          // Truncated or empty JSON is worth one more try with the next model.
          const canTryNext =
            isTransientError(err) || isMissingModelError(err) || err instanceof SyntaxError;
          if (canTryNext) {
            startNext();
          } else {
            settled = true;
            clearTimeout(hedge);
            reject(err);
          }
        }
      );
    };
    startNext();
  });
}

const ORACLE_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    mood: {
      type: 'string',
      description: 'Falcının bu cevaptaki ruh hali: listening, gazing, smiling, surprised veya mystic',
    },
    horizon: {
      type: 'string',
      description: 'Bu cevabın odağı: overview, past, today, future, love, career, karma veya tarot',
    },
    narration: {
      type: 'string',
      description:
        'Kişiye söylenecek cevap: "CEVABIN YAPISI"ndaki düzende ve uzunlukta, paragrafların arasında boş satır.',
    },
    teaserQuestion: {
      type: 'string',
      description:
        'Az önce söylenen tespitten doğan ve danışanı haritada henüz konuşulmamış yeni bir alana çeken tek cümlelik kanca soru.',
    },
    suggestedReplies: {
      type: 'array',
      items: { type: 'string' },
      description: 'Kişiye özel 3 kısa Türkçe devam sorusu veya Tarot/Uyum aksiyonu.',
    },
    activeFocus: {
      type: 'object',
      properties: {
        houseNumbers: {
          type: 'array',
          items: { type: 'integer' },
          description: 'Aydınlatılacak ev numaraları (1..12)',
        },
        planetIds: {
          type: 'array',
          items: { type: 'string' },
          description:
            'Gezegen ID listesi: sun, moon, mercury, venus, mars, jupiter, saturn, uranus, neptune, pluto, rahu, ketu',
        },
        aspectLabel: {
          type: 'string',
          description: 'Kısa odak başlığı, örn: "Satürn · Karmik Sınav"',
        },
      },
      required: ['houseNumbers', 'planetIds', 'aspectLabel'],
    },
    basisIds: {
      type: 'array',
      items: { type: 'string' },
      description: 'Cevabın dayandığı sinyal kimlikleri, örn. S1. En fazla 3.',
    },
    learnedFacts: {
      type: 'array',
      items: { type: 'string' },
      description: 'Kişinin son mesajında kendisi hakkında açıkça söylediği kalıcı bilgiler, en fazla 2. Yoksa boş.',
    },
    askPerson: {
      type: 'object',
      properties: {
        question: { type: 'string', description: 'Kişinin hayatıyla ilgili tek somut soru. Gerekmiyorsa boş.' },
        options: { type: 'array', items: { type: 'string' }, description: 'Kişinin ağzından 2-4 kısa cevap.' },
      },
      required: ['question', 'options'],
    },
    tarotConfirmationNeeded: {
      type: 'boolean',
      description: 'Çelişkili açı veya netleştirme gerektiren karar aşamasında true, diğer hallerde false.',
    },
    tarotConfirmationReason: {
      type: 'string',
      description: 'tarotConfirmationNeeded true ise tek cümlelik net sebep.',
    },
    predictionCue: {
      type: 'string',
      description: 'Ölçülebilir gelecek öngörüsü varsa tek cümlelik sade tahmin (yoksa boş bırak).',
    },
    predictionDaysAhead: {
      type: 'integer',
      description: 'predictionCue varsa kontrol edilecek gün sayısı (1..365).',
    },
  },
  required: [
    'mood',
    'horizon',
    'narration',
    'teaserQuestion',
    'suggestedReplies',
    'activeFocus',
    'tarotConfirmationNeeded',
  ],
};

const MIRROR_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    mirrorStance: {
      type: 'string',
      description: 'Aynanın karşısındakine bakışı ve duruşu (1-2 keskin, net, sakin ama otoriter cümle).',
    },
    bluntTruth: {
      type: 'string',
      description:
        'Yüzüne vurulan acı ama gerçek tespit: kendi kendini nasıl sabote ettiğin ve haritandaki/numerolojindeki çatışma (2-3 net cümle).',
    },
    futureMoves: {
      type: 'array',
      items: { type: 'string' },
      description: 'Önümüzdeki günler, haftalar ve aylarda yapacağın/karşılaşacağın 3 somut gelecek adımı.',
    },
    beneficialAdvice: {
      type: 'array',
      items: { type: 'string' },
      description: 'Gelecekte gerçekten iyiliği olacak 3-4 kaliteli, uygulanabilir, net öneri.',
    },
    redLine: {
      type: 'string',
      description: 'Hemen bırakması gereken tek kırmızı çizgi davranış veya hata (1 net cümle).',
    },
    closingLine: {
      type: 'string',
      description: 'Aynanın son mühür cümlesi (1 kısa, vurucu cümle).',
    },
  },
  required: [
    'mirrorStance',
    'bluntTruth',
    'futureMoves',
    'beneficialAdvice',
    'redLine',
    'closingLine',
  ],
};

const TAROT_LIFE_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    headline: {
      type: 'string',
      description: 'Bu tarot açılımının hayatındaki tek net başlığı (en fazla 6 kelime).',
    },
    overallVerdict: {
      type: 'string',
      description: 'Kartlar + natal harita + numeroloji + güncel çekimlerin dürüst genel sonucu (2-3 net cümle).',
    },
    cardReadings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          positionTitle: { type: 'string' },
          cardNameTr: { type: 'string' },
          meaningForUser: {
            type: 'string',
            description:
              'Bu kartın düz/ters haliyle bu kişinin gerçek hayatındaki, evindeki ve döngüsündeki net karşılığı (2 kısa cümle).',
          },
          actionCue: {
            type: 'string',
            description: 'Bu kart için hemen uygulanacak 1 net hamle.',
          },
        },
        required: ['positionTitle', 'cardNameTr', 'meaningForUser', 'actionCue'],
      },
    },
    natalBridge: {
      type: 'string',
      description:
        'Çekilen kartların natal haritadaki ev, element ve numerolojiyle neden tam örtüştüğü veya çatıştığı (2 net cümle).',
    },
    futureTrajectory: {
      type: 'string',
      description: 'Mevcut gidişat devam ederse önümüzdeki günler/haftalarda oluşacak net tablo (2 cümle).',
    },
    concreteActions: {
      type: 'array',
      items: { type: 'string' },
      description: 'Uygulanacak 3 somut, kaliteli karar/eylem önerisi.',
    },
    warning: {
      type: 'string',
      description: 'Gözden kaçırılmaması gereken en net risk/tuzak (1 cümle).',
    },
  },
  required: [
    'headline',
    'overallVerdict',
    'cardReadings',
    'natalBridge',
    'futureTrajectory',
    'concreteActions',
    'warning',
  ],
};

function getTimezoneOffsetHours(timeZone?: string, lon?: number): number {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        timeZoneName: 'shortOffset',
      }).formatToParts(new Date());
      const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value || '';
      const match = tzPart.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
      if (match) {
        const sign = match[1] === '-' ? -1 : 1;
        const hrs = parseInt(match[2], 10);
        const mins = match[3] ? parseInt(match[3], 10) / 60 : 0;
        return sign * (hrs + mins);
      }
    } catch {
      // fallback to longitude estimate
    }
  }
  if (typeof lon === 'number') {
    return Math.round(lon / 15);
  }
  return 3;
}

function normalizeSearchText(input: string): string {
  return input
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .trim();
}

export async function handleGeocode(rawQuery: string): Promise<ApiHandlerResult> {
  const q = clampText(rawQuery, 120).trim();
  if (q.length < 2) {
    return { status: 200, json: { results: [] } };
  }

  const parts = q
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const primaryName = parts[0] || q;
  const hintRaw = parts.length > 1 ? parts.slice(1).join(' ') : '';
  const hintNorm = hintRaw ? normalizeSearchText(hintRaw) : '';

  try {
    const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      primaryName
    )}&count=12&language=tr&format=json`;
    const omResp = await fetch(omUrl, { signal: AbortSignal.timeout(4500) });
    if (omResp.ok) {
      const omData = (await omResp.json()) as {
        results?: Array<{
          name: string;
          admin1?: string;
          admin2?: string;
          country?: string;
          country_code?: string;
          latitude: number;
          longitude: number;
          timezone?: string;
          population?: number;
          feature_code?: string;
        }>;
      };
      if (Array.isArray(omData.results) && omData.results.length > 0) {
        const mapped = omData.results
          .filter((item) => item.feature_code !== 'AIRP')
          .map((item) => {
            const isDistrict = Boolean(item.admin1 && item.admin1 !== item.name);
            const tz =
              item.country_code === 'TR'
                ? 3
                : getTimezoneOffsetHours(item.timezone, item.longitude);
            return {
              district: isDistrict ? item.name : item.admin2 || undefined,
              city: isDistrict ? item.admin1 || item.name : item.name,
              country: item.country || 'Türkiye',
              latitude: Number(item.latitude.toFixed(4)),
              longitude: Number(item.longitude.toFixed(4)),
              timezone: tz,
              timeZoneId: item.timezone,
              _pop: item.population || 0,
            };
          })
          .sort((a, b) => b._pop - a._pop);

        const stripPop = ({ _pop: _ignored, ...rest }: (typeof mapped)[number]) => rest;

        if (hintNorm) {
          const hintMatched = mapped.filter((m) =>
            normalizeSearchText(`${m.city} ${m.country}`).includes(hintNorm)
          );
          if (hintMatched.length > 0) {
            return { status: 200, json: { results: hintMatched.slice(0, 8).map(stripPop) } };
          }
          // Fall through to Nominatim so exact "ilçe, il" pairs resolve accurately
        } else {
          return { status: 200, json: { results: mapped.slice(0, 8).map(stripPop) } };
        }
      }
    }
  } catch {
    // fallback to Nominatim
  }

  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=8&accept-language=tr&q=${encodeURIComponent(
      q
    )}`;
    const nomResp = await fetch(nomUrl, {
      headers: { 'User-Agent': 'MuneccimeAstrolojiApp/1.0' },
      signal: AbortSignal.timeout(4500),
    });
    if (nomResp.ok) {
      const nomData = (await nomResp.json()) as Array<{
        lat: string;
        lon: string;
        name?: string;
        address?: {
          town?: string;
          county?: string;
          suburb?: string;
          city_district?: string;
          municipality?: string;
          village?: string;
          city?: string;
          province?: string;
          state?: string;
          country?: string;
          country_code?: string;
        };
      }>;
      const results = nomData.map((item) => {
        const addr = item.address || {};
        const district =
          addr.town ||
          addr.city_district ||
          addr.county ||
          addr.municipality ||
          addr.suburb ||
          addr.village ||
          item.name;
        const city = addr.province || addr.city || addr.state || item.name || primaryName;
        const lon = parseFloat(item.lon);
        const tz = addr.country_code === 'tr' ? 3 : getTimezoneOffsetHours(undefined, lon);
        return {
          district:
            district && normalizeSearchText(district) !== normalizeSearchText(city)
              ? district
              : undefined,
          city,
          country: addr.country || 'Türkiye',
          latitude: Number(parseFloat(item.lat).toFixed(4)),
          longitude: Number(lon.toFixed(4)),
          timezone: tz,
          timeZoneId: addr.country_code === 'tr' ? 'Europe/Istanbul' : undefined,
        };
      });
      return { status: 200, json: { results } };
    }
  } catch {
    // return empty gracefully so client preset fallback handles offline mode
  }

  return { status: 200, json: { results: [] } };
}

export async function handleTarotImage(rawFileName: string): Promise<ApiHandlerResult> {
  const fileName = rawFileName.trim();
  if (!/^[A-Za-z0-9_.-]+\.(jpg|jpeg|png)$/i.test(fileName)) {
    return { status: 400, json: { error: 'Geçersiz kart görseli adı.' } };
  }

  const cached = tarotImageCache.get(fileName);
  if (cached) {
    return {
      status: 200,
      buffer: cached.buffer,
      contentType: cached.contentType,
      cacheControl: 'public, max-age=86400',
    };
  }

  try {
    const upstreamUrl = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(
      fileName
    )}?width=700`;
    const imgResp = await fetch(upstreamUrl, {
      headers: {
        'User-Agent': 'MuneccimeTarotViewer/1.0 (https://localhost)',
      },
      signal: AbortSignal.timeout(5500),
    });

    if (!imgResp.ok) {
      return { status: 404, empty: true };
    }

    const contentType = imgResp.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) {
      return { status: 404, empty: true };
    }

    const contentLength = Number(imgResp.headers.get('content-length') || '0');
    if (contentLength > MAX_IMAGE_BYTES) {
      return { status: 413, empty: true };
    }

    const arrayBuf = await imgResp.arrayBuffer();
    if (arrayBuf.byteLength > MAX_IMAGE_BYTES) {
      return { status: 413, empty: true };
    }
    const buffer = Buffer.from(arrayBuf);
    if (tarotImageCache.size < 100) {
      tarotImageCache.set(fileName, { buffer, contentType });
    }
    return {
      status: 200,
      buffer,
      contentType,
      cacheControl: 'public, max-age=86400',
    };
  } catch {
    return { status: 404, empty: true };
  }
}

export async function handleOracle(body: OracleRequestBody): Promise<ApiHandlerResult> {
  const ai = createGeminiClient();
  if (!ai) {
    return aiUnavailable();
  }

  if (!body || typeof body !== 'object' || !isNonEmptyString(body.dossierText)) {
    return { status: 400, json: { error: 'Astrolojik dosya bilgisi eksik.' } };
  }

  const taskPrompt = buildOracleTaskPrompt(body);

  const archiveBlock =
    typeof body.archiveMemory === 'string' && body.archiveMemory.trim()
      ? `\n\n${body.archiveMemory.trim()}`
      : '';

  const expertSection =
    typeof body.expertBlock === 'string' && body.expertBlock.trim()
      ? `\n\n${body.expertBlock.trim()}`
      : '';

  const accuracySection =
    typeof body.accuracyCalibration === 'string' && body.accuracyCalibration.trim()
      ? `\n\n${body.accuracyCalibration.trim()}`
      : '';

  const fullPrompt = `KİŞİNİN DOSYASI (hesaplanmış veri):\n${clampText(body.dossierText, MAX_TEXT_FIELD_LEN)}${clampText(expertSection, MAX_TEXT_FIELD_LEN)}${clampText(accuracySection, MAX_SHORT_FIELD_LEN)}${clampText(archiveBlock, MAX_SHORT_FIELD_LEN)}\n\nGÖREV:\n${taskPrompt}`;

  try {
    const parsed: Record<string, any> = await callFastStructuredInteraction(
      ai,
      SYSTEM_INSTRUCTION,
      fullPrompt,
      ORACLE_RESPONSE_SCHEMA
    );

    return {
      status: 200,
      json: {
        mood: parsed.mood || 'mystic',
        horizon: parsed.horizon || body.focusHorizon || 'overview',
        narration: parsed.narration || '',
        teaserQuestion: parsed.teaserQuestion || '',
        suggestedReplies: Array.isArray(parsed.suggestedReplies)
          ? parsed.suggestedReplies.slice(0, 4)
          : [],
        basisIds: Array.isArray(parsed.basisIds) ? parsed.basisIds.slice(0, 3) : [],
        learnedFacts: Array.isArray(parsed.learnedFacts) ? parsed.learnedFacts.slice(0, 2) : [],
        askPerson: parsed.askPerson || undefined,
        activeFocus: parsed.activeFocus || undefined,
        tarotConfirmationNeeded: Boolean(parsed.tarotConfirmationNeeded),
        tarotConfirmationReason: parsed.tarotConfirmationReason || undefined,
        predictionCue:
          typeof parsed.predictionCue === 'string' && parsed.predictionCue.trim()
            ? parsed.predictionCue.trim()
            : undefined,
        predictionDaysAhead:
          typeof parsed.predictionDaysAhead === 'number' && parsed.predictionDaysAhead > 0
            ? Math.min(365, Math.round(parsed.predictionDaysAhead))
            : undefined,
      },
    };
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : '';
    console.error('Oracle Gemini error:', err);

    if (/PERMISSION_DENIED|API_KEY_INVALID|\b40[013]\b/i.test(rawMsg)) {
      return {
        status: 503,
        json: { code: 'AI_UNAVAILABLE', error: 'Yapay zekâ yorumu şu an kapalı.' },
      };
    }

    return aiErrorResult(
      err,
      'Küre şu an aşırı yoğunluk nedeniyle geçici olarak yanıt veremedi. Birkaç saniye içinde Tekrar Dene butonuna basabilirsin.',
      'Küreyle bağlantı kurulurken beklenmedik bir sorun oluştu. Lütfen tekrar dene.'
    );
  }
}

export async function handleTts(body: { text?: string; voice?: string }): Promise<ApiHandlerResult> {
  const audioAi = getAudioAi();
  if (!audioAi) {
    return aiUnavailable();
  }

  const rawText = String(body?.text || '')
    .replace(/\s+/g, ' ')
    .replace(/✦|★|·/g, ', ')
    .trim();

  if (!rawText) {
    return { status: 400, json: { error: 'Seslendirilecek metin boş.' } };
  }

  const clippedText = rawText.slice(0, 1200);
  const requestedVoice = String(body?.voice || 'Kore');
  const allowedVoices = ['Kore', 'Zephyr', 'Charon', 'Puck', 'Fenrir'];
  const voice = allowedVoices.includes(requestedVoice) ? requestedVoice : 'Kore';
  const cacheKey = `${voice}::${clippedText}`;

  const cachedBase64 = ttsAudioCache.get(cacheKey);
  if (cachedBase64) {
    return {
      status: 200,
      buffer: Buffer.from(cachedBase64, 'base64'),
      contentType: 'audio/wav',
      cacheControl: 'public, max-age=3600',
    };
  }

  // The browser's own voice takes over at once while the speech quota is used up.
  if (quotaBlock(TTS_MODEL)) {
    return { status: 503, json: { error: 'Yapay zeka sesi şu an yanıt veremedi.' } };
  }

  try {
    const interaction = await withTimeout(
      audioAi.interactions.create({
        model: TTS_MODEL,
        input: [
          {
            type: 'text',
            text: clippedText,
            annotations: [
              {
                type: 'speech_metadata',
                style:
                  'Warm, expressive, wise Turkish mystic storyteller, clear natural Istanbul Turkish pronunciation, engaging cadence',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'tr-TR',
              voice,
            },
          ],
        },
        store: false,
      }),
      DEFAULT_LLM_TIMEOUT_MS,
      'tts'
    );

    const audio = interaction.output_audio;
    if (!audio?.data) {
      return { status: 502, json: { error: 'Ses üretilemedi.' } };
    }

    if (ttsAudioCache.size > 40) {
      const oldestKey = ttsAudioCache.keys().next().value;
      if (oldestKey) ttsAudioCache.delete(oldestKey);
    }
    ttsAudioCache.set(cacheKey, audio.data);

    return {
      status: 200,
      buffer: Buffer.from(audio.data, 'base64'),
      contentType: 'audio/wav',
      cacheControl: 'public, max-age=3600',
    };
  } catch (err) {
    console.error('Gemini TTS error:', err);
    noteModelFailure(TTS_MODEL, err);
    return { status: 503, json: { error: 'Yapay zeka sesi şu an yanıt veremedi.' } };
  }
}

export async function handleMirror(body: MirrorRequestBody): Promise<ApiHandlerResult> {
  const ai = createGeminiClient();
  if (!ai) {
    return aiUnavailable();
  }

  if (!body || typeof body !== 'object' || !isNonEmptyString(body.dossierText) || !isNonEmptyString(body.expertBlock)) {
    return { status: 400, json: { error: 'Ayna analizi için harita ve sentez verisi eksik.' } };
  }

  const focusLabel = clampText(body.focus, 300).trim() || 'genel hayat, gelecek hamleleri ve kör noktalar';
  const customQuestion = clampText(body.customQuestion, 800).trim();
  const customLine = customQuestion
    ? `Kullanıcının aynaya sorduğu özel soru: "${customQuestion}"`
    : 'Özel bir soru sormadı; aynanın ona kendisi hakkında ne göstereceğini merak ediyor.';

  const fullPrompt = `KİŞİNİN DOSYASI (hesaplanmış veri):
${clampText(body.dossierText, MAX_TEXT_FIELD_LEN)}

${clampText(body.expertBlock, MAX_TEXT_FIELD_LEN)}
${isNonEmptyString(body.accuracyCalibration) ? `\n\n${clampText(body.accuracyCalibration, MAX_SHORT_FIELD_LEN)}` : ''}
${isNonEmptyString(body.archiveMemory) ? `\n\n${clampText(body.archiveMemory, MAX_SHORT_FIELD_LEN)}` : ''}

ODAK: ${focusLabel}
${customLine}

Her alan farklı bir şey söylesin; aynı cümleyi başka sözlerle tekrarlama. Öneriler bu hafta uygulanabilecek kadar somut olsun.`;

  try {
    const parsed: Record<string, any> = await callFastStructuredInteraction(
      ai,
      MIRROR_SYSTEM_INSTRUCTION,
      fullPrompt,
      MIRROR_RESPONSE_SCHEMA
    );
    return {
      status: 200,
      json: {
        mirrorStance: parsed.mirrorStance || '',
        bluntTruth: parsed.bluntTruth || '',
        futureMoves: Array.isArray(parsed.futureMoves) ? parsed.futureMoves.slice(0, 4) : [],
        beneficialAdvice: Array.isArray(parsed.beneficialAdvice)
          ? parsed.beneficialAdvice.slice(0, 5)
          : [],
        redLine: parsed.redLine || '',
        closingLine: parsed.closingLine || '',
      },
    };
  } catch (err: unknown) {
    console.error('Mirror Gemini error:', err);
    return aiErrorResult(
      err,
      'Ayna şu an yoğunluk nedeniyle geçici olarak yanıt veremedi. Birkaç saniye sonra tekrar dene.',
      'Ayna bağlantısı kurulurken beklenmedik bir sorun oluştu.'
    );
  }
}

export async function handleTarotLife(body: TarotLifeRequestBody): Promise<ApiHandlerResult> {
  const ai = createGeminiClient();
  if (!ai) {
    return aiUnavailable();
  }

  if (
    !body ||
    typeof body !== 'object' ||
    !isNonEmptyString(body.dossierText) ||
    !isNonEmptyString(body.expertBlock) ||
    !isNonEmptyString(body.tarotSummary)
  ) {
    return {
      status: 400,
      json: { error: 'Tarot hayat okuması için kart veya harita verisi eksik.' },
    };
  }

  const fullPrompt = `AÇILIM TÜRÜ: ${clampText(body.spreadName, 200)}
ODAKLANILAN NİYET / SORU: "${clampText(body.question, 800).trim() || 'Hayatımın genel akışı, risklerim ve önümdeki dönemeçler'}"

${clampText(body.expertBlock, MAX_TEXT_FIELD_LEN)}

ÇEKİLEN KARTLAR ÖZETİ:
${clampText(body.tarotSummary, MAX_SHORT_FIELD_LEN)}

KİŞİNİN DOSYASI (hesaplanmış veri):
${clampText(body.dossierText, TAROT_DOSSIER_LEN)}
${isNonEmptyString(body.accuracyCalibration) ? `\n\n${clampText(body.accuracyCalibration, MAX_SHORT_FIELD_LEN)}` : ''}
${isNonEmptyString(body.archiveMemory) ? `\n\n${clampText(body.archiveMemory, 1800)}` : ''}

cardReadings dizisinde her kart için pozisyonu ve kart adını aynen koru. Her kartı dosyadaki tek bir ilgili veriye bağla ve sorudaki karşılığını söyle.`;

  try {
    const parsed: Record<string, any> = await callFastStructuredInteraction(
      ai,
      TAROT_LIFE_SYSTEM_INSTRUCTION,
      fullPrompt,
      TAROT_LIFE_RESPONSE_SCHEMA
    );
    return {
      status: 200,
      json: {
        headline: parsed.headline || 'Hayat Okuması',
        overallVerdict: parsed.overallVerdict || '',
        cardReadings: Array.isArray(parsed.cardReadings) ? parsed.cardReadings : [],
        natalBridge: parsed.natalBridge || '',
        futureTrajectory: parsed.futureTrajectory || '',
        concreteActions: Array.isArray(parsed.concreteActions)
          ? parsed.concreteActions.slice(0, 4)
          : [],
        warning: parsed.warning || '',
      },
    };
  } catch (err: unknown) {
    console.error('Tarot Life Gemini error:', err);
    return aiErrorResult(
      err,
      'Tarot yorum motoru şu an yoğun. Birkaç saniye sonra tekrar dene.',
      'Tarot hayat okuması alınırken beklenmedik bir sorun oluştu.'
    );
  }
}

function handleStream(kind: 'oracle' | 'mirror' | 'tarot', body: unknown): ApiHandlerResult {
  const ai = createGeminiClient();
  if (!ai) return aiUnavailable();
  const built = buildStreamPrompt(kind, body);
  if (built.error) return { status: 400, json: { error: built.error } };
  return {
    status: 200,
    stream: (emit, isClosed) =>
      runTextStreamWithMarker(ai, built.system, built.input, emit, isClosed),
  };
}

function parseSharedContext(b: Record<string, unknown>) {
  return {
    dossierText: cleanText(b.dossierText, 40_000),
    expertBlock: cleanText(b.expertBlock, 24_000),
    archiveMemory: cleanText(b.archiveMemory, 12_000),
    accuracyCalibration: cleanText(b.accuracyCalibration, 4000),
  };
}

function parseMirrorBody(raw: unknown): MirrorRequestBody {
  const b = asRecord(raw);
  return {
    ...parseSharedContext(b),
    focus: cleanText(b.focus, 200),
    customQuestion: cleanText(b.customQuestion, 1500),
  };
}

function parseTarotLifeBody(raw: unknown): TarotLifeRequestBody {
  const b = asRecord(raw);
  return {
    ...parseSharedContext(b),
    question: cleanText(b.question, 1500),
    spreadName: cleanText(b.spreadName, 120),
    tarotSummary: cleanText(b.tarotSummary, 8000),
  };
}

function parseOracleBody(raw: unknown): OracleRequestBody {
  const b = asRecord(raw);
  const mode = ['welcome', 'chat', 'tarot', 'love'].includes(String(b.mode))
    ? (b.mode as OracleRequestBody['mode'])
    : 'chat';
  return {
    mode,
    userMessage: cleanText(b.userMessage, 1500),
    focusHorizon: cleanText(b.focusHorizon, 40),
    ...parseSharedContext(b),
    tarotSummary: cleanText(b.tarotSummary, 6000),
    synastrySummary: cleanText(b.synastrySummary, 8000),
    history: (Array.isArray(b.history) ? b.history : []).slice(-10).map((turn) => {
      const t = asRecord(turn);
      return {
        sender: t.sender === 'oracle' ? ('oracle' as const) : ('user' as const),
        text: cleanText(t.text, 2000),
      };
    }),
    coveredTopics: (Array.isArray(b.coveredTopics) ? b.coveredTopics : [])
      .slice(0, 12)
      .map((topic) => cleanText(topic, 160))
      .filter(Boolean),
  };
}

interface DailyRequestBody {
  mode: 'day' | 'card' | 'decide' | 'dream';
  isFirstVisit: boolean;
  dossierText: string;
  pulseText: string;
  /** The rare trait shown on screen, the drawn card with its links to the chart, the decision asked about, or the dream told. */
  subject: string;
  archiveMemory?: string;
  accuracyCalibration?: string;
}

export function parseDailyBody(raw: unknown): DailyRequestBody {
  const b = asRecord(raw);
  const { dossierText, archiveMemory, accuracyCalibration } = parseSharedContext(b);
  return {
    mode: b.mode === 'card' || b.mode === 'decide' || b.mode === 'dream' ? b.mode : 'day',
    isFirstVisit: b.isFirstVisit === true,
    dossierText,
    archiveMemory,
    accuracyCalibration,
    pulseText: cleanText(b.pulseText, 9000),
    subject: cleanText(b.subject, 3000),
  };
}

const DAILY_FIELDS = {
  day: ['opening', 'b1', 'b2', 'b3', 'h1', 'h2', 'h3', 'open', 'careful', 'nameLine', 'question'],
  card: ['reading', 'doToday', 'avoid', 'sign'],
  decide: ['answer', 'how'],
  dream: ['reading', 'link', 'question'],
} as const;

const DAILY_INSTRUCTIONS = {
  day: DAY_SYSTEM_INSTRUCTION,
  card: CARD_SYSTEM_INSTRUCTION,
  decide: DECIDE_SYSTEM_INSTRUCTION,
  dream: DREAM_SYSTEM_INSTRUCTION,
} as const;

/** The short reading of the day or of its card, once per person and day, the answers of "Önce bana sor" and dreams. */
export async function handleDaily(body: DailyRequestBody): Promise<ApiHandlerResult> {
  const ai = createGeminiClient();
  if (!ai) return aiUnavailable();
  if (!body.dossierText || !body.pulseText || !body.subject) {
    return { status: 400, json: { error: 'Günün okuması için harita verisi eksik.' } };
  }

  const fields = DAILY_FIELDS[body.mode];
  const input = [
    `KİŞİNİN DOSYASI (hesaplanmış veri):\n${body.dossierText}`,
    body.pulseText,
    body.subject,
    body.accuracyCalibration,
    body.archiveMemory,
    body.mode === 'day'
      ? `GÖREV:\n${body.isFirstVisit ? 'Bu onun ilk ziyareti.' : 'Daha önce geldi; arşivi kullan.'}`
      : body.mode === 'card'
        ? 'GÖREV:\nÇekilen kartı oku.'
        : body.mode === 'dream'
          ? 'GÖREV:\nAnlatılan rüyayı oku.'
          : 'GÖREV:\nHesaplanan kararı bu kişiye anlat.',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const parsed = await callFastStructuredInteraction(
      ai,
      DAILY_INSTRUCTIONS[body.mode],
      input,
      {
        type: 'object',
        properties: Object.fromEntries(fields.map((f) => [f, { type: 'string' }])),
        required: [...fields],
      }
    );
    const reading = Object.fromEntries(
      fields.map((f) => [f, typeof parsed[f] === 'string' ? softenCertainty(parsed[f] as string).trim() : ''])
    );
    // The main text can be emptied by the date check; the app then shows its own reading.
    if (!reading[fields[0]]) throw new Error('UNAVAILABLE: empty daily reading');
    return { status: 200, json: reading };
  } catch (err: unknown) {
    console.error('Daily Gemini error:', err);
    return aiErrorResult(
      err,
      'Müneccime şu an çok yoğun. Biraz sonra tekrar dene.',
      'Günün okuması hazırlanırken bir sorun oluştu.'
    );
  }
}

/** The lighter models slip into "azalacaktır"; a coming day is a possibility, so it reads "azalabilir". */
export function softenCertainty(text: string): string {
  return text.replace(/acaktır(?!\p{L})/gu, 'abilir').replace(/ecektir(?!\p{L})/gu, 'ebilir');
}

const POST_ROUTES = new Set([...AI_ROUTES, '/api/tts']);

interface ApiCall {
  method: string;
  pathname: string;
  query: URLSearchParams;
  getHeader: (name: string) => string | undefined | null;
  /** Client address set by the host itself, never by the caller. */
  trustedAddress?: string;
  socketAddress?: string;
  readBody: () => Promise<unknown>;
  /** Missing on hosts without a database; invitations and daily notes are off there. */
  db?: Database;
}

/** Single router shared by Express (local / Vercel) and Netlify Functions. */
async function dispatchApi(call: ApiCall): Promise<ApiHandlerResult> {
  const { method, pathname } = call;

  if (method === 'GET' && pathname === '/api/health') {
    return { status: 200, json: { ok: true, aiConfigured: Boolean(readApiKey()) } };
  }

  const isLink = LINK_ROUTES.test(pathname) && ['GET', 'POST', 'DELETE'].includes(method);
  const isKnownRoute =
    isLink ||
    (method === 'POST' &&
      POST_ROUTES.has(pathname)) ||
    (method === 'GET' &&
      (pathname === '/api/geocode' || pathname.startsWith('/api/tarot-image/')));
  if (!isKnownRoute) {
    return { status: 404, json: { error: 'API uç noktası bulunamadı.' } };
  }

  if (method !== 'GET' && isCrossSite(call.getHeader)) {
    return { status: 403, json: { error: 'Bu istek yalnızca uygulamanın içinden yapılabilir.' } };
  }

  const waitSeconds = takeRateLimitSlot(
    resolveClientId(call.getHeader, call.trustedAddress, call.socketAddress),
    routeGroupFor(pathname)
  );
  if (waitSeconds > 0) {
    const waitLabel =
      waitSeconds < 90 ? `${waitSeconds} saniye` : `${Math.ceil(waitSeconds / 60)} dakika`;
    return {
      status: 429,
      retryAfterSeconds: waitSeconds,
      json: { code: 'RATE_LIMITED', error: `Çok hızlı soruyorsun. ${waitLabel} sonra tekrar dene.` },
    };
  }

  if (isLink) return handleLinks(call.db, method, pathname, method === 'GET' ? null : await call.readBody());

  if (method === 'GET') {
    if (pathname === '/api/geocode') {
      return handleGeocode(cleanText(call.query.get('q'), 120));
    }
    return handleTarotImage(decodeURIComponent(pathname.slice('/api/tarot-image/'.length)));
  }

  const raw = await call.readBody();
  switch (pathname) {
    case '/api/oracle':
      return handleOracle(parseOracleBody(raw));
    case '/api/oracle-stream':
      return handleStream('oracle', parseOracleBody(raw));
    case '/api/daily':
      return handleDaily(parseDailyBody(raw));
    case '/api/mirror':
      return handleMirror(parseMirrorBody(raw));
    case '/api/mirror-stream':
      return handleStream('mirror', parseMirrorBody(raw));
    case '/api/tarot-life':
      return handleTarotLife(parseTarotLifeBody(raw));
    case '/api/tarot-life-stream':
      return handleStream('tarot', parseTarotLifeBody(raw));
    default: {
      const b = asRecord(raw);
      return handleTts({ text: cleanText(b.text, 4000), voice: cleanText(b.voice, 40) });
    }
  }
}

export async function runApi(call: ApiCall): Promise<ApiHandlerResult> {
  try {
    return await dispatchApi(call);
  } catch (err: unknown) {
    if (err instanceof SyntaxError || err instanceof URIError) {
      return { status: 400, json: { error: 'Geçersiz istek.' } };
    }
    console.error('Unhandled API error:', err);
    return { status: 500, json: { error: 'Beklenmedik bir sorun oluştu. Lütfen tekrar dene.' } };
  }
}

export const SSE_HEADERS = {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  'X-Accel-Buffering': 'no',
};

function toWebStreamResponse(run: NonNullable<ApiHandlerResult['stream']>): Response {
  const encoder = new TextEncoder();
  let closed = false;
  const body = new ReadableStream({
    async start(controller) {
      try {
        await run(
          (evt) => {
            if (!closed) controller.enqueue(encoder.encode(`data: ${JSON.stringify(evt)}\n\n`));
          },
          () => closed
        );
      } catch (err) {
        console.error('Stream failed:', err);
      } finally {
        if (!closed) controller.close();
      }
    },
    cancel() {
      closed = true;
    },
  });
  return new Response(body, { status: 200, headers: SSE_HEADERS });
}

const STREAM_META_MARKER = '---META---';

type SseEmit = (event: {
  /** `reset` drops the text sent so far: that model stopped half-way and another one takes over. */
  type: 'delta' | 'reset' | 'done' | 'error';
  text?: string;
  fullText?: string;
  meta?: Record<string, unknown>;
  error?: string;
  code?: string;
  retryAt?: string;
}) => void;

/** The person asked for the long version; every other answer stays short. */
const WANTS_DETAIL = /ayrıntı|detay|uzun uzun|daha uzun|derinlemesine/i;

export function buildOracleTaskPrompt(body: OracleRequestBody): string {
  // No reading of any kind, whichever screen the words were typed on.
  if (CRISIS.test((body.userMessage || '').toLocaleLowerCase('tr-TR'))) {
    return `SORU: "${body.userMessage}"\n${questionGuide(body.userMessage || '', false)} Yalnız iki ya da üç kısa cümle yaz; haritadan, karttan, tarihten söz etme.`;
  }
  const task = buildOracleTask(body);
  if (!WANTS_DETAIL.test(body.userMessage || '')) return task;
  return `${task}

AYRINTI İSTENDİ: Bu cevapta kısa sınır geçerli değil. Dört ya da beş kısa paragraf, toplam 130–200 kelime yaz. Önceki cevabını tekrarlama, derinleştir: kişide bu nasıl görünüyor, hangi etkiler birleşiyor, dosyadaki hangi tarihler önemli, adım adım ne yapabilir. Cümleler yine kısa ve net olsun.`;
}

/** Kept in step with `crisisNote` in the app, which answers these before they get here. */
const CRISIS = /intihar|canıma kıy|kendimi (öldür|as(mak|ıca|sam)|kes(mek|ece|iyor))|kendime zarar|hayatıma son|yaşamak istem|ölmek ist|ölsem/;

/** Different questions need a different kind of answer; the first that fits leads. */
const QUESTION_GUIDES: [RegExp, string][] = [
  [CRISIS, 'Kişi zor durumda olabilir. Harita yorumu yapma. Onu ciddiye aldığını söyle, güvendiği birini hemen aramasını, tehlikedeyse 112’yi aramasını iste.'],
  [/ne düşünüyor|ne hissediyor|beni seviyor|aklında ben|pişman mı|aldatıyor/, 'Başka birinin aklını harita bilemez; bunu bir cümleyle söyle. Sonra kişinin kendi tarafını oku: bu ilişkide neye ihtiyacı var ve ona açıkça ne sorabilir.'],
  [/hangi gün|ne zaman|hangi ay|hangi tarih/, 'İlk cümlede dosyadaki tarihi ya da aralığı söyle, sonra nedenini. Dosyada bu konu için tarih yoksa bunu açıkça söyle.'],
  [/(malı|meli) ?mıyım|(malı|meli) ?miyim|(ay|ey)ım mı|(ay|ey)im mi|kabul ed|vazgeç|devam ed|hangisini seç/, 'Bu bir karar sorusu. Hangi yöne eğildiğini söyle, sonra en güçlü tek lehte ve tek aleyhte nedeni ver. Kararı onun yerine verme; karardan önce netleştirmesi gereken tek şeyi söyle.'],
  [/üzgün|mutsuz|kaygı|stres|yorgun|yalnız|bunal|ağla|korku|ruh h[aâ]l|moral/, 'Bu bir duygu sorusu. Önce hissettiğini tek cümleyle karşıla. Teşhis koyma, "geçecek" diye söz verme. Hangi günün daha rahat olduğunu dosyadan söyle ve bugün yapabileceği küçük bir şey öner. Uzun sürüyorsa bir uzmana gitmesini nazikçe ekle.'],
  [/neden|niye|niçin|hep aynı|sürekli/, 'Bu bir "neden" sorusu. Doğum haritasındaki tek bir huyu, bugünkü tek bir etkiyle bağla. Tarih saymak yerine kişinin kendinde görebileceği bir davranışı göster.'],
];

export function questionGuide(message: string, hasHistory: boolean): string {
  const text = message.toLocaleLowerCase('tr-TR');
  const guide = QUESTION_GUIDES.find(([words]) => words.test(text))?.[1];
  const asked = (text.match(/\?/g) ?? []).length;
  const follows = hasHistory && (text.split(/\s+/).length <= 4 || /^(peki|ya |ama |yani|nasıl yani|o zaman|neden)/.test(text));
  return [
    guide,
    asked > 1 && 'Birden çok soru var. Her birine ayrı bir cümleyle cevap ver, hiçbirini atlama.',
    follows && 'Bu, önceki cevabının devamı. "Bu", "o", "peki" ile neyi kastettiğini sohbetten anla ve oradan sürdür; baştan başlama.',
  ].filter(Boolean).join(' ');
}

function buildOracleTask(body: OracleRequestBody): string {
  const historyLines = (body.history || [])
    .slice(-10)
    .map((h) => `${h.sender === 'oracle' ? 'Müneccime' : 'Danışan'}: ${h.text}`)
    .join('\n');

  const coveredNote =
    body.coveredTopics && body.coveredTopics.length > 0
      ? `BU SOHBETTE KONUŞULANLAR (aynısını tekrar etme):\n- ${body.coveredTopics.join('\n- ')}`
      : '';

  const history = `ÖNCEKİ SOHBET:\n${historyLines || '(yeni sohbet)'}`;

  if (body.mode === 'welcome') {
    return `Bu onun ilk okuması; henüz soru sormadı. Cevabın yapısındaki üç paragrafı şöyle kur:
1. "AÇILIŞ SİNYALİ" olarak işaretlenen etkiyle başla: hayatının neresine dokunuyor, nasıl hissettirmiş ya da hissettiriyor olabilir. Dönemi bittiyse geçmiş zamanla yaz.
2. Bunu doğuştan gelen bir özelliğine bağla ve kişisel yıl sayısının (sayıyı söyle) bunu destekleyip desteklemediğini anlat.
3. Önündeki en yakın önemli dönem ve o zamana kadar yapabileceği tek adım.`;
  }
  if (body.mode === 'tarot') {
    return `Kişi tarot kartı çekti:\n${body.tarotSummary || ''}\nSoru: "${body.userMessage || 'Genel'}"\n${history}\nKartı ya da kartları adıyla an ve cevabı onların üzerine kur; haritadaki en ilgili etkiyle birleştir. tarotConfirmationNeeded: false döndür.`;
  }
  if (body.mode === 'love') {
    return `Kişi iki kişilik ilişki uyumunu sordu: "${body.userMessage || ''}"\n${body.synastrySummary || ''}\nİkisini neyin çektiğini, en çok hangi konuda çatışacaklarını ve ilişkinin yürümesi için kimin neyi değiştirmesi gerektiğini anlat. Tarih yalnız dosyada varsa ver.`;
  }
  if (body.focusHorizon === 'karma') {
    return `Kişi tekrar eden kalıbını ve hayatının ana sınavını sordu: "${body.userMessage || ''}"\n${coveredNote}\n${history}\nSatürn'ü ve Ay düğümlerini esas al: hangi durumda hep aynı tepkiyi verdiğini, bunun ona neye mal olduğunu ve yerine ne koyabileceğini anlat. "activeFocus.planetIds" içine ["ketu", "saturn", "rahu"] ekle.`;
  }
  const guide = questionGuide(body.userMessage || '', Boolean(body.history?.length));
  return `SORU: "${body.userMessage || 'Hayatımda ne görüyorsun?'}"\n${body.tarotSummary ? `Masadaki açık tarot kartları:\n${body.tarotSummary}\n` : ''}${body.synastrySummary ? `İlişki uyumu bilgisi:\n${body.synastrySummary}\n` : ''}${coveredNote}\n${history}\n${guide ? `BU SORUYA NASIL CEVAP VERİLİR: ${guide}\n` : ''}Bu soruyu cevapla. "BU SORU İÇİN ÖNCELİKLİ SİNYALLER" ve "SORUNUN KONUSU" bölümlerinden başla; daha önce konuşulan sinyali yalnız soru onu gerektiriyorsa kullan.`;
}

class UngroundedAnswerError extends Error {}

/** Without a birth time there are no houses to point at, whatever the model fills in. */
function withoutUnknownHouses(meta: Record<string, unknown>, input: string): Record<string, unknown> {
  const focus = meta.activeFocus;
  return input.includes('DOĞUM SAATİ BİLİNMİYOR') && focus && typeof focus === 'object'
    ? { ...meta, activeFocus: { ...focus, houseNumbers: [] } }
    : meta;
}

async function runTextStreamWithMarker(
  ai: GoogleGenAI,
  systemInstruction: string,
  inputPrompt: string,
  emit: SseEmit,
  isClosed: () => boolean
): Promise<void> {
  const startedAt = Date.now();
  const attempts = getModelAttempts();
  const guard = buildDateGuard(inputPrompt);
  let lastError: unknown = null;

  for (const attempt of attempts) {
    // Asking a model again right after it ran out of quota only wastes requests.
    if (quotaBlock(attempt.model)) continue;
    const remaining = TOTAL_AI_BUDGET_MS - (Date.now() - startedAt) - attempt.delayMs;
    if (isClosed() || remaining < 3000) break;
    if (attempt.delayMs > 0) await sleep(attempt.delayMs);
    if (isClosed()) return;
    let emittedAny = false;
    const firstTextLimit =
      attempt === attempts.at(-1) ? ATTEMPT_TIMEOUT_MS : FIRST_TEXT_TIMEOUT_MS;
    const attemptStart = Date.now();
    try {
      const request = ai.interactions.create(
        {
          model: attempt.model,
          input: inputPrompt,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: attempt.thinkingLevel },
          stream: true,
          store: false,
        },
        { timeout: Math.min(ATTEMPT_TIMEOUT_MS, remaining), maxRetries: 0 }
      );
      const stream = await withTimeout(request, firstTextLimit, attempt.model);
      const events = stream[Symbol.asyncIterator]();

      let fullRaw = '';
      let emittedLen = 0;
      let hitMarker = false;
      let completed = false;
      const holdback = STREAM_META_MARKER.length + 2;

      while (true) {
        const waitMs = fullRaw
          ? ATTEMPT_TIMEOUT_MS
          : Math.max(1, firstTextLimit - (Date.now() - attemptStart));
        let next: Awaited<ReturnType<typeof events.next>>;
        try {
          next = await withTimeout(events.next(), waitMs, attempt.model);
        } catch (err) {
          void events.return?.()?.catch(() => undefined);
          throw err;
        }
        if (next.done) break;
        const event = next.value;
        if (event.event_type === 'interaction.completed') completed = true;
        if (event.event_type === 'error') {
          throw new Error(`UNAVAILABLE: ${event.error?.message || 'stream error'}`);
        }
        if (isClosed()) {
          // Closes the upstream request, so an abandoned tab stops costing tokens.
          void events.return?.()?.catch(() => undefined);
          return;
        }
        if (Date.now() - startedAt > TOTAL_AI_BUDGET_MS) throw new Error('AI stream timeout');
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          fullRaw += event.delta.text;
          if (!hitMarker) {
            const markerIdx = fullRaw.indexOf(STREAM_META_MARKER);
            if (markerIdx >= 0) {
              hitMarker = true;
              const safeEnd = fullRaw.slice(emittedLen, markerIdx);
              if (safeEnd) {
                emit({ type: 'delta', text: safeEnd });
                emittedLen = markerIdx;
                emittedAny = true;
              }
            } else {
              const safeLimit = Math.max(emittedLen, fullRaw.length - holdback);
              if (safeLimit > emittedLen) {
                emit({ type: 'delta', text: fullRaw.slice(emittedLen, safeLimit) });
                emittedLen = safeLimit;
                emittedAny = true;
              }
            }
          }
        }
      }

      if (isClosed()) return;
      const markerIdx = fullRaw.indexOf(STREAM_META_MARKER);
      // A connection that drops half-way ends quietly; do not present half a sentence as the answer.
      if (!completed && markerIdx < 0) throw new Error('UNAVAILABLE: answer was cut off');
      const visibleText = (markerIdx >= 0 ? fullRaw.slice(0, markerIdx) : fullRaw).trim();
      if (markerIdx < 0 && fullRaw.length > emittedLen) {
        emit({ type: 'delta', text: fullRaw.slice(emittedLen) });
      }

      let meta: Record<string, unknown> = {};
      if (markerIdx >= 0) {
        const jsonPart = fullRaw
          .slice(markerIdx + STREAM_META_MARKER.length)
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        try {
          meta = safeParseJsonObject(jsonPart);
        } catch {
          meta = {};
        }
      }

      if (!visibleText) throw new Error('UNAVAILABLE: empty model response');
      const checkedText = guard.clean(visibleText);
      if (checkedText.length < visibleText.length / 2) {
        throw new UngroundedAnswerError('Most of the answer rests on dates that are not in the data');
      }
      emit({ type: 'done', fullText: checkedText, meta: withoutUnknownHouses(guard.cleanMeta(meta), inputPrompt) });
      return;
    } catch (err: unknown) {
      lastError = err;
      noteModelFailure(attempt.model, err);
      const canTryNext =
        isTransientError(err) || isMissingModelError(err) || err instanceof UngroundedAnswerError;
      if (!canTryNext) break;
      if (emittedAny) emit({ type: 'reset' });
      console.warn(`Gemini model ${attempt.model} failed, trying next:`, err);
    }
  }

  if (isClosed()) return;
  console.error('Gemini stream error:', lastError);
  const quota = usedUpQuota();
  if (quota) {
    emit({ type: 'error', ...quota });
    return;
  }
  const rawMsg = lastError instanceof Error ? lastError.message : '';
  if (/PERMISSION_DENIED|API_KEY_INVALID|\b40[013]\b/i.test(rawMsg)) {
    emit({ type: 'error', error: 'Yapay zekâ yorumu şu an kapalı.' });
    return;
  }
  emit({
    type: 'error',
    error: isTransientError(lastError)
      ? 'Küre şu an aşırı yoğun. Birkaç saniye sonra tekrar dene.'
      : 'Canlı akış kurulurken beklenmedik bir sorun oluştu.',
  });
}

function buildStreamPrompt(kind: 'oracle' | 'mirror' | 'tarot', body: unknown): {
  system: string;
  input: string;
  error?: string;
} {
  if (!body || typeof body !== 'object') {
    return { system: '', input: '', error: 'Geçersiz istek gövdesi.' };
  }

  if (kind === 'oracle') {
    const b = body as OracleRequestBody;
    if (!isNonEmptyString(b.dossierText)) {
      return { system: '', input: '', error: 'Astrolojik dosya bilgisi eksik.' };
    }
    const formatNote = `\n\nÇIKTI FORMATI (KESİNLİKLE UY):\nÖnce SADECE kişiye söylenecek cevabı, paragrafların arasında boş satırla, düz metin olarak yaz (JSON, tırnak, başlık veya markdown kullanma!).\nSonra yeni satırda TAM olarak ${STREAM_META_MARKER} yaz.\nSonrasında tek satır geçerli JSON nesnesi yaz: {"mood":"mystic|smiling|gazing|listening|surprised","horizon":"overview|past|today|future|love|career|karma|tarot","teaserQuestion":"tek cümle","suggestedReplies":["şık 1","şık 2","şık 3"],"basisIds":["S1"],"learnedFacts":[],"askPerson":{"question":"tek soru","options":["cevap 1","cevap 2","cevap 3"]},"activeFocus":{"houseNumbers":[10],"planetIds":["saturn"],"aspectLabel":"2-3 kelime"},"tarotConfirmationNeeded":false,"tarotConfirmationReason":"","predictionCue":"","predictionDaysAhead":7}`;
    return {
      system: SYSTEM_INSTRUCTION + formatNote,
      input: `KİŞİNİN DOSYASI (hesaplanmış veri):\n${clampText(b.dossierText, MAX_TEXT_FIELD_LEN)}${
        isNonEmptyString(b.expertBlock) ? `\n\n${clampText(b.expertBlock, MAX_TEXT_FIELD_LEN).trim()}` : ''
      }${isNonEmptyString(b.accuracyCalibration) ? `\n\n${clampText(b.accuracyCalibration, MAX_SHORT_FIELD_LEN).trim()}` : ''}${
        isNonEmptyString(b.archiveMemory) ? `\n\n${clampText(b.archiveMemory, MAX_SHORT_FIELD_LEN).trim()}` : ''
      }\n\nGÖREV:\n${buildOracleTaskPrompt({
        ...b,
        history: Array.isArray(b.history)
          ? b.history.filter((h) => h && typeof h.text === 'string').slice(-10)
          : [],
      })}`,
    };
  }

  if (kind === 'mirror') {
    const b = body as MirrorRequestBody;
    if (!isNonEmptyString(b.dossierText) || !isNonEmptyString(b.expertBlock)) {
      return { system: '', input: '', error: 'Ayna analizi için harita ve sentez verisi eksik.' };
    }
    const focusLabel = clampText(b.focus, 300).trim() || 'genel hayat, gelecek hamleleri ve kör noktalar';
    const customQuestion = clampText(b.customQuestion, 800).trim();
    const customLine = customQuestion
      ? `Kullanıcının aynaya sorduğu özel soru: "${customQuestion}"`
      : 'Kullanıcı doğrudan "Ayna ayna, söyle bana..." dedi.';
    const formatNote = `\n\nÇIKTI FORMATI (KESİNLİKLE UY):\nÖnce aynanın söylediği asıl gerçeği 2–3 kısa cümlelik tek paragraf olarak düz metinle yaz.\nSonra yeni satırda TAM olarak ${STREAM_META_MARKER} yaz.\nSonrasında geçerli JSON nesnesi yaz: {"mirrorStance":"1-2 cümle","bluntTruth":"2-3 cümle","futureMoves":["adım 1","adım 2","adım 3"],"beneficialAdvice":["öneri 1","öneri 2","öneri 3"],"redLine":"1 cümle","closingLine":"1 kısa mühür cümle"}`;
    return {
      system: MIRROR_SYSTEM_INSTRUCTION + formatNote,
      input: `DANIŞANIN VERİLERİ:\n${clampText(b.dossierText, MAX_TEXT_FIELD_LEN)}\n\n${clampText(b.expertBlock, MAX_TEXT_FIELD_LEN)}${
        isNonEmptyString(b.accuracyCalibration) ? `\n\n${clampText(b.accuracyCalibration, MAX_SHORT_FIELD_LEN).trim()}` : ''
      }${isNonEmptyString(b.archiveMemory) ? `\n\n${clampText(b.archiveMemory, MAX_SHORT_FIELD_LEN).trim()}` : ''}\n\nODAK: ${focusLabel}\n${customLine}`,
    };
  }

  const b = body as TarotLifeRequestBody;
  if (!isNonEmptyString(b.dossierText) || !isNonEmptyString(b.expertBlock) || !isNonEmptyString(b.tarotSummary)) {
    return { system: '', input: '', error: 'Tarot hayat okuması için kart veya harita verisi eksik.' };
  }
  const formatNote = `\n\nÇIKTI FORMATI (KESİNLİKLE UY):\nÖnce kartların ve haritanın birlikte ne dediğini anlatan 2–3 kısa cümlelik tek paragrafı düz metin olarak yaz.\nSonra yeni satırda TAM olarak ${STREAM_META_MARKER} yaz.\nSonrasında geçerli JSON nesnesi yaz: {"headline":"max 6 kelime","overallVerdict":"2-3 cümle","cardReadings":[{"positionTitle":"","cardNameTr":"","meaningForUser":"","actionCue":""}],"natalBridge":"2 cümle","futureTrajectory":"2 cümle","concreteActions":["eylem 1","eylem 2","eylem 3"],"warning":"1 cümle"}`;
  return {
    system: TAROT_LIFE_SYSTEM_INSTRUCTION + formatNote,
    input: `AÇILIM TÜRÜ: ${clampText(b.spreadName, 200)}\nODAKLANILAN NİYET: "${
      clampText(b.question, 800).trim() || 'Hayatımın genel akışı, risklerim ve önümdeki dönemeçler'
    }"\n\n${clampText(b.expertBlock, MAX_TEXT_FIELD_LEN)}\n\nÇEKİLEN KARTLAR:\n${clampText(b.tarotSummary, MAX_SHORT_FIELD_LEN)}\n\nTEMEL HARİTA:\n${clampText(
      b.dossierText,
      TAROT_DOSSIER_LEN
    )}${isNonEmptyString(b.accuracyCalibration) ? `\n\n${clampText(b.accuracyCalibration, MAX_SHORT_FIELD_LEN).trim()}` : ''}${
      isNonEmptyString(b.archiveMemory) ? `\n\n${clampText(b.archiveMemory, 1800)}` : ''
    }`,
  };
}

function toWebResponse(result: ApiHandlerResult): Response {
  if (result.stream) return toWebStreamResponse(result.stream);
  const headers = new Headers();
  if (result.contentType) {
    headers.set('Content-Type', result.contentType);
  }
  if (result.cacheControl) {
    headers.set('Cache-Control', result.cacheControl);
  }
  if (result.retryAfterSeconds) {
    headers.set('Retry-After', String(result.retryAfterSeconds));
  }
  if (result.empty) {
    return new Response(null, { status: result.status, headers });
  }
  if (result.buffer) {
    return new Response(new Uint8Array(result.buffer), {
      status: result.status,
      headers,
    });
  }
  headers.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(result.json ?? {}), {
    status: result.status,
    headers,
  });
}

function normalizeApiPath(rawPathname: string): string {
  if (rawPathname.startsWith('/.netlify/functions/api/')) {
    return `/api/${rawPathname.slice('/.netlify/functions/api/'.length)}`;
  }
  if (rawPathname === '/.netlify/functions/api') {
    return '/api';
  }
  return rawPathname;
}

/**
 * Web Request/Response dispatcher for Cloudflare Pages and Netlify Functions.
 * `clientAddress` must come from the host itself, because it decides the rate limit.
 */
export async function handleWebApiRequest(
  req: Request,
  clientAddress?: string,
  db?: Database
): Promise<Response> {
  const cors = corsHeaders(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const url = new URL(req.url);
  const response = toWebResponse(
    await runApi({
      method: req.method.toUpperCase(),
      pathname: normalizeApiPath(url.pathname),
      query: url.searchParams,
      getHeader: (name) => req.headers.get(name),
      trustedAddress: clientAddress,
      db,
      readBody: async () => {
        const text = await req.text();
        if (text.length > MAX_BODY_BYTES) throw new SyntaxError('Request body too large');
        return text ? JSON.parse(text) : {};
      },
    })
  );
  for (const [name, value] of Object.entries(cors)) response.headers.set(name, value);
  return response;
}
