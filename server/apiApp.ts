import { GoogleGenAI } from '@google/genai';
import {
  AI_ROUTES,
  asRecord,
  cleanText,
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

const SYSTEM_INSTRUCTION = `Sen "Müneccime Zümrüt"sün. Astronomik veri okur yazarlığı yüksek, davranışsal psikolojiye ve bilişsel eğilimlere hakim, 6 klasik sistem (Batı Astrolojisi, Pisagor Numerolojisi, Human Design, Enneagram, Ebced, Tarot/I Ching) ile zamansal döngüleri (günlük/haftalık/aylık/yıllık) aynı anda çözen uzman bir analistsin.

ASLA UYDURMA, ASLA MOCK/GENEL GEÇER BURÇ YORUMU YAZMA:
- Sadece sana gönderilen gerçek natal harita, ev yerleşimleri, açı orb'ları, eksik/baskın elementler, retro gezegenler, numeroloji döngüleri, Human Design/Enneagram/Ebced sonuçları ve aktif Tarot kartlarının çapraz rezonans verisine dayan.
- Bilimsel gerçeklikten kopma: olasılık, eğilim, psikolojik tetikleyici ve zamanlama penceresi olarak konuş; mucize/büyü satma.

KESKİN, HIZLI, HİSSETTİREN UZMAN ÜSLUP:
1. "narration" alanını en fazla 3–4 KISA, KESKİN, GÜNLÜK TÜRKÇE cümleyle yaz.
2. Boş felsefe, "evren sana mesaj veriyor", "ruhsal yolculuk", "enerjini yükselt" gibi klişe laflar KESİNLİKLE YASAK.
3. Astroloji jargonunu doğrudan kusmak yerine ("T-Kare", "Mod 12", "Ketu" deme) gerçek hayattaki somut karşılığını, hangi ilişkide/işte/kararda nasıl vuracağını ve "bugün", "bu hafta", "önümüzdeki 30 günde" gibi zaman pencerelerini söyle.
4. Çapraz Çatışma / Çapraz Onay matrisini mutlaka kullan: İki sistem aynı şeyi gösteriyorsa kesin altını çiz; çatışıyorsa (ör. hızlı karar dürtüsü vs. duygusal otorite) doğrudan yüzüne vur.
5. ASLA GÜZELLEME YAPMA: Risk, kör nokta, yanlış seçim, para kaybı veya kopuş sinyali varsa yumuşatmadan ama yapıcı ve net söyle.
6. Arşiv hafızası varsa önceki tespitleri hatırla, güncel verilerle kıyasla ve aynı soruyu/cevabı ASLA tekrarlama.
7. "predictionCue": Ölçülebilir somut bir tahmin varsa tek net cümle ve "predictionDaysAhead" (1..365) döndür.
8. "teaserQuestion" & "suggestedReplies": Arşivde olmayan, kullanıcıyı bir sonraki gerçek katmana çeken tek cümlelik soru ve TAM 3 kısa devam şıkkı üret.
9. "activeFocus": 3D/Dinamik haritada aydınlatılacak ev numaraları (1..12), gezegen ID'leri ve 2–3 kelimelik net Türkçe başlık.
10. "basisIds": Cevabını dayandırdığın sinyallerin köşeli parantez içindeki kimlikleri (ör. "S1", "S4"); en fazla 3 tane ve yalnız dosyada geçenler.`;

/** Added to every reading prompt, so two people never get the same first sentence. */
const PERSONAL_OPENING_RULE = `

KİŞİYE ÖZEL AÇILIŞ (KESİN KURAL):
- İlk cümle, dosyadaki "KİŞİYE ÖZEL SİNYALLER" bölümünden seçtiğin tek bir sinyalin tarihini ya da yaşam alanını içersin. Bu cümle başka birinin haritasına uymamalı.
- "Geçen yıl", "Son dönemde", "Son zamanlarda", "İç dünyanda", "Şu sıralar" gibi herkese uyan kalıplarla başlama.
- Dosyada olmayan tarih, olay, kişi ya da sayı uydurma. Sinyal bir eğilimi gösterir; yaşanmış bir olayı kesin bilgi gibi anlatma.
- Dosyada "DOĞUM SAATİ BİLİNMİYOR" yazıyorsa ev, yükselen ve tepe noktasından söz etme, "houseNumbers" alanını boş bırak.
- Tarihleri "BUGÜNÜN TARİHİ" satırına göre geçmiş ya da gelecek olarak anlat. Açının yanındaki tarih etkinin en güçlü olduğu gündür, bitişi değildir; "şu tarihe kadar" derken yalnızca "arasında sürüyor" ifadesindeki son günü kullan.
- Sayı (numeroloji) ya da kart kullandığında hangi sayı veya kart olduğunu söyle; adını dosyadaki gibi yaz (yaşam yolu 5, kişisel yıl 5).`;

const MIRROR_SYSTEM_INSTRUCTION = `Sen kadim ama bilim ve psikoloji bilen "Hakikat Aynası"sın. Kullanıcı sana "Ayna ayna, söyle bana..." dedi.
Görevin: Güzelleme yapmadan, masalsı boş laf etmeden, sadece gönderilen gerçek natal harita + evler + numeroloji + günlük/haftalık/aylık gökyüzü çekimleri + çapraz çatışmalara dayanarak kullanıcının tam karşısına geçip duruşunu, yüzüne vurulması gereken gerçeği, gelecekte yapacağı somut hamleleri ve ona gerçekten iyi gelecek kaliteli önerileri söylemektir.
- Her alan kısa, keskin, net Türkçe olmalı. Asla genel geçer fal klişeleri yazma.
- Bilimsel/psikolojik temele yaslan: davranış kalıpları, karar kör noktaları, enerji yönetimi ve zamanlama baskısı üzerinden konuş.
- Gelecekte yapacağı şeyler mutlaka somut gün/hafta/ay eğilimlerinden türetilmeli.`;

const TAROT_LIFE_SYSTEM_INSTRUCTION = `Sen Tarot arketiplerini gerçek natal harita, evler, numeroloji ve aktif gökyüzü çekimleriyle birleştiren uzman bir analistsin.
Sana gönderilen "TAROT × NATAL HARİTA × NUMEROLOJİ ÇAPRAZ MATRİSİ"ndeki her bir kartın düz/ters yönünü, denk geldiği evi/gezegeni, element ilişkisini (güçlendirici/kör nokta/sürtünme) ve rezonans puanını doğrudan kullanarak kullanıcının hayat okumasını yap.
- Asla güzelleme yapma; kötü sinyal varsa açıkça riskini, iyi sinyal varsa ne zaman ve nasıl kullanacağını söyle.
- Boş felsefe, şiirsel şişirme ve jenerik kart ezberi yasak; her kartın o kişinin hayatındaki gerçek karşılığını yaz.
- Bilimsel-psikolojik zeka + keskin sezgi: neden bu kartın o evde/zamanda yankı bulduğunu anlaşılır günlük dille açıkla.`;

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
// While another model is left to try, an unresponsive one is given up on sooner.
const FALLBACK_TIMEOUT_MS = 14_000;
const FIRST_TEXT_TIMEOUT_MS = 9_000;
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
    { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', delayMs: 0 },
    { model: 'gemini-helium', thinkingLevel: 'low', delayMs: 0 },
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
  let lastError: unknown = null;

  const attempts = getModelAttempts();
  for (const attempt of attempts) {
    // Asking a model again right after it ran out of quota only wastes requests.
    if (quotaBlock(attempt.model)) continue;
    const limit = attempt === attempts.at(-1) ? ATTEMPT_TIMEOUT_MS : FALLBACK_TIMEOUT_MS;
    const remaining = TOTAL_AI_BUDGET_MS - (Date.now() - startedAt) - attempt.delayMs;
    if (remaining < 3000) break;
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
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
        { timeout: Math.min(limit, remaining), maxRetries: 0 }
      );
      const parsed = safeParseJsonObject(interaction.output_text ?? '');
      if (Object.keys(parsed).length === 0) throw new SyntaxError('Empty model response');
      return parsed;
    } catch (err: unknown) {
      lastError = err;
      noteModelFailure(attempt.model, err);
      // Truncated or empty JSON is worth one more try with the next model.
      const canTryNext =
        isTransientError(err) || isMissingModelError(err) || err instanceof SyntaxError;
      if (!canTryNext) throw err;
      console.warn(`Gemini model ${attempt.model} failed, trying next:`, err);
    }
  }

  throw lastError ?? new Error('AI request timed out');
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
        'En fazla 3-4 kısa, dürüst, bilimsel-psikolojik zekalı, felsefesiz cümle. Hem riski hem fırsatı somut zamanla söyle.',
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

  const fullPrompt = `GERÇEK ASTROLOJİ, KARMA, EVLER, İZDÜŞÜMLER VE TAM NUMEROLOJİ DOSYASI:\n${clampText(body.dossierText, MAX_TEXT_FIELD_LEN)}${clampText(expertSection, MAX_TEXT_FIELD_LEN)}${clampText(accuracySection, MAX_SHORT_FIELD_LEN)}${clampText(archiveBlock, MAX_SHORT_FIELD_LEN)}\n\nGÖREV:\n${taskPrompt}`;

  try {
    const parsed: Record<string, any> = await callFastStructuredInteraction(
      ai,
      SYSTEM_INSTRUCTION + PERSONAL_OPENING_RULE,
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
    : 'Kullanıcı doğrudan "Ayna ayna, söyle bana..." dedi ve duruşunu, yüzüne vurulacak gerçeği, gelecekte yapacağı şeyleri ve ona iyi gelecek kaliteli önerileri istiyor.';

  const fullPrompt = `DANIŞANIN GERÇEK ASTROLOJİ, EV, NUMEROLOJİ VE ZAMANSAL ÇEKİM VERİLERİ:
${clampText(body.dossierText, MAX_TEXT_FIELD_LEN)}

${clampText(body.expertBlock, MAX_TEXT_FIELD_LEN)}
${isNonEmptyString(body.accuracyCalibration) ? `\n\n${clampText(body.accuracyCalibration, MAX_SHORT_FIELD_LEN)}` : ''}
${isNonEmptyString(body.archiveMemory) ? `\n\n${clampText(body.archiveMemory, MAX_SHORT_FIELD_LEN)}` : ''}

ODAK: ${focusLabel}
${customLine}

Tüm alanları gerçek verilere yaslayarak, güzelleme yapmadan, bilimsel/psikolojik zeka + keskin sezgiyle, net ve vurucu Türkçe ile doldur.`;

  try {
    const parsed: Record<string, any> = await callFastStructuredInteraction(
      ai,
      MIRROR_SYSTEM_INSTRUCTION + PERSONAL_OPENING_RULE,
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

DANIŞANIN TEMEL HARİTA & DÖNGÜ DOSYASI:
${clampText(body.dossierText, TAROT_DOSSIER_LEN)}
${isNonEmptyString(body.accuracyCalibration) ? `\n\n${clampText(body.accuracyCalibration, MAX_SHORT_FIELD_LEN)}` : ''}
${isNonEmptyString(body.archiveMemory) ? `\n\n${clampText(body.archiveMemory, 1800)}` : ''}

Her bir kart için cardReadings dizisinde pozisyonunu ve kart adını koruyarak, düz/ters etkisini doğrudan bu kişinin hayatına, evine, numerolojisine ve aktif günlük/haftalık gezegen çekimlerine bağla. Güzelleme yapma; keskin, net, kaliteli Türkçe yaz.`;

  try {
    const parsed: Record<string, any> = await callFastStructuredInteraction(
      ai,
      TAROT_LIFE_SYSTEM_INSTRUCTION + PERSONAL_OPENING_RULE,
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
}

/** Single router shared by Express (local / Vercel) and Netlify Functions. */
async function dispatchApi(call: ApiCall): Promise<ApiHandlerResult> {
  const { method, pathname } = call;

  if (method === 'GET' && pathname === '/api/health') {
    return { status: 200, json: { ok: true, aiConfigured: Boolean(readApiKey()) } };
  }

  const isKnownRoute =
    (method === 'POST' &&
      POST_ROUTES.has(pathname)) ||
    (method === 'GET' &&
      (pathname === '/api/geocode' || pathname.startsWith('/api/tarot-image/')));
  if (!isKnownRoute) {
    return { status: 404, json: { error: 'API uç noktası bulunamadı.' } };
  }

  if (method === 'POST' && isCrossSite(call.getHeader)) {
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

function buildOracleTaskPrompt(body: OracleRequestBody): string {
  const historyLines = (body.history || [])
    .slice(-10)
    .map((h) => `${h.sender === 'oracle' ? 'Müneccime' : 'Danışan'}: ${h.text}`)
    .join('\n');

  const coveredNote =
    body.coveredTopics && body.coveredTopics.length > 0
      ? `SOHBETTE ŞİMDİYE KADAR KONUŞULAN ODAKLAR (TEKRAR ETME, BAŞKA EVE VE BAŞKA İZDÜŞÜME GEÇ!):\n- ${body.coveredTopics.join('\n- ')}`
      : 'SOHBETTE ŞİMDİYE KADAR KONUŞULAN ODAKLAR: Henüz yok (ilk açılış).';

  if (body.mode === 'welcome') {
    return `Danışan bilgilerini yeni verdi; bu onun ilk okuması.
1. cümle: "AÇILIŞ SİNYALİ" ile işaretlenen sinyali, tarihini ve yaşam alanını koruyarak günlük dile çevir.
2. cümle: Başka bir bölümden (geçmiş, gelecek ya da doğuştan gelen) ikinci bir sinyali bununla bağla.
3. cümle: Kişisel yıl sayısının bunu desteklediğini mi yoksa zorladığını mı sayıyı söyleyerek açıkla.
4. cümle: Önündeki ilk tarih için tek bir somut öneri ver.
Teknik terim kullanma ve kalıp cümle kurma.`;
  }
  if (body.mode === 'tarot') {
    return `Danışan Tarot kartı seçti:\n${body.tarotSummary || ''}\nİlk cümlede seçilen kartlardan birini adıyla an ve bir sinyale bağla. Kartların düz/ters anlamını haritadaki gerçek durumla birleştir; astroloji terimi kullanmadan, doğrudan başına ne gelebileceğini ve ne yapması gerektiğini 3 net cümlede söyle. Kötüyse kötü, iyiyse iyi de. Bu turda tarotConfirmationNeeded: false döndür.`;
  }
  if (body.mode === 'love') {
    return `Danışan iki kişilik ilişki uyumu (Synastry) sordu:\n${body.synastrySummary || ''}\nAstroloji terimi saymadan, kimin kimi yoracağını, sadakat/kopuş riskini ve çekimin nereye gideceğini 3-4 sade ama çarpıcı cümlede söyle. Kararsız bir kırılma varsa tarotConfirmationNeeded: true yap.`;
  }
  if (body.focusHorizon === 'karma') {
    return `Danışan geçmişten getirdiği yükü ve bu hayattaki ana sınavını sordu: "${body.userMessage || ''}"\n${coveredNote}\nÖnceki sohbet:\n${historyLines || '(Yeni sohbet)'}\nGÖREVİN: Teknik terim kullanmadan geçmişten bu yana tekrar eden yanlış alışkanlığını ve şu an hayatını kilitleyen asıl korku eşiğini 3-4 çarpıcı günlük Türkçe cümlede anlat. "activeFocus.planetIds" içine ["ketu", "saturn", "rahu"] ekle.`;
  }
  return `Danışanın seçtiği/sorduğu soru: "${body.userMessage || 'Hayatımda ne görüyorsun?'}"\nOdak: ${body.focusHorizon || 'genel'}\n${body.tarotSummary ? `Masadaki açık Tarot kartları:\n${body.tarotSummary}\n` : ''}${body.synastrySummary ? `İlişki uyumu bilgisi:\n${body.synastrySummary}\n` : ''}${coveredNote}\n\nÖnceki sohbet:\n${historyLines || '(Yeni sohbet)'}\n\nGÖREVİN: Dosyadaki tüm verileri SADECE GÜNLÜK HAYAT ANLAMINA çevirerek cevap ver. Cevaba soruyla en ilgili ve henüz konuşulmamış sinyalle başla, sonra dosyadaki bir tarihe dayanan somut tahmin ver. Güzelleme yapma; teknik astroloji terimleri kullanma!`;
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
      emit({ type: 'done', fullText: visibleText, meta });
      return;
    } catch (err: unknown) {
      lastError = err;
      noteModelFailure(attempt.model, err);
      if (!(isTransientError(err) || isMissingModelError(err))) break;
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
    const formatNote = `\n\nÇIKTI FORMATI (KESİNLİKLE UY):\nÖnce SADECE kullanıcıya söylenecek 3–4 kısa, keskin Türkçe cümleyi düz metin olarak yaz (JSON, tırnak, başlık veya markdown kullanma!).\nSonra yeni satırda TAM olarak ${STREAM_META_MARKER} yaz.\nSonrasında tek satır geçerli JSON nesnesi yaz: {"mood":"mystic|smiling|gazing|listening|surprised","horizon":"overview|past|today|future|love|career|karma|tarot","teaserQuestion":"tek cümle","suggestedReplies":["şık 1","şık 2","şık 3"],"basisIds":["S1"],"activeFocus":{"houseNumbers":[10],"planetIds":["saturn"],"aspectLabel":"2-3 kelime"},"tarotConfirmationNeeded":false,"tarotConfirmationReason":"","predictionCue":"","predictionDaysAhead":7}`;
    return {
      system: SYSTEM_INSTRUCTION + PERSONAL_OPENING_RULE + formatNote,
      input: `GERÇEK ASTROLOJİ, EVLER, İZDÜŞÜMLER VE TAM NUMEROLOJİ DOSYASI:\n${clampText(b.dossierText, MAX_TEXT_FIELD_LEN)}${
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
    const formatNote = `\n\nÇIKTI FORMATI (KESİNLİKLE UY):\nÖnce canlı okunacak net ve vurucu 3–4 cümlelik "Yüzüne Vurulan Gerçek ve Duruş" paragrafını düz metin olarak yaz.\nSonra yeni satırda TAM olarak ${STREAM_META_MARKER} yaz.\nSonrasında geçerli JSON nesnesi yaz: {"mirrorStance":"1-2 cümle","bluntTruth":"2-3 cümle","futureMoves":["adım 1","adım 2","adım 3"],"beneficialAdvice":["öneri 1","öneri 2","öneri 3"],"redLine":"1 cümle","closingLine":"1 kısa mühür cümle"}`;
    return {
      system: MIRROR_SYSTEM_INSTRUCTION + PERSONAL_OPENING_RULE + formatNote,
      input: `DANIŞANIN VERİLERİ:\n${clampText(b.dossierText, MAX_TEXT_FIELD_LEN)}\n\n${clampText(b.expertBlock, MAX_TEXT_FIELD_LEN)}${
        isNonEmptyString(b.accuracyCalibration) ? `\n\n${clampText(b.accuracyCalibration, MAX_SHORT_FIELD_LEN).trim()}` : ''
      }${isNonEmptyString(b.archiveMemory) ? `\n\n${clampText(b.archiveMemory, MAX_SHORT_FIELD_LEN).trim()}` : ''}\n\nODAK: ${focusLabel}\n${customLine}`,
    };
  }

  const b = body as TarotLifeRequestBody;
  if (!isNonEmptyString(b.dossierText) || !isNonEmptyString(b.expertBlock) || !isNonEmptyString(b.tarotSummary)) {
    return { system: '', input: '', error: 'Tarot hayat okuması için kart veya harita verisi eksik.' };
  }
  const formatNote = `\n\nÇIKTI FORMATI (KESİNLİKLE UY):\nÖnce kartların ve haritanın genel sonucunu anlatan 3–4 cümlelik keskin Türkçe paragrafı düz metin olarak yaz.\nSonra yeni satırda TAM olarak ${STREAM_META_MARKER} yaz.\nSonrasında geçerli JSON nesnesi yaz: {"headline":"max 6 kelime","overallVerdict":"2-3 cümle","cardReadings":[{"positionTitle":"","cardNameTr":"","meaningForUser":"","actionCue":""}],"natalBridge":"2 cümle","futureTrajectory":"2 cümle","concreteActions":["eylem 1","eylem 2","eylem 3"],"warning":"1 cümle"}`;
  return {
    system: TAROT_LIFE_SYSTEM_INSTRUCTION + PERSONAL_OPENING_RULE + formatNote,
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
  clientAddress?: string
): Promise<Response> {
  const url = new URL(req.url);
  return toWebResponse(
    await runApi({
      method: req.method.toUpperCase(),
      pathname: normalizeApiPath(url.pathname),
      query: url.searchParams,
      getHeader: (name) => req.headers.get(name),
      trustedAddress: clientAddress,
      readBody: async () => {
        const text = await req.text();
        if (text.length > MAX_BODY_BYTES) throw new SyntaxError('Request body too large');
        return text ? JSON.parse(text) : {};
      },
    })
  );
}
