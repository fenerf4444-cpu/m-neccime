import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
}

interface MirrorRequestBody {
  focus?: string;
  customQuestion?: string;
  dossierText: string;
  expertBlock: string;
  archiveMemory?: string;
}

interface TarotLifeRequestBody {
  question?: string;
  spreadName: string;
  dossierText: string;
  expertBlock: string;
  tarotSummary: string;
  archiveMemory?: string;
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
9. "activeFocus": 3D/Dinamik haritada aydınlatılacak ev numaraları (1..12), gezegen ID'leri ve 2–3 kelimelik net Türkçe başlık.`;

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

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Dedicated module-scope v1beta client for Gemini TTS audio generation
const audioAi: GoogleGenAI | null =
  process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    ? new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        apiVersion: 'v1beta',
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      })
    : null;

const ttsAudioCache = new Map<string, string>(); // key: `${voice}::${text}` -> base64 wav

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|timeout/i.test(msg);
}

async function callFastStructuredInteraction(
  ai: GoogleGenAI,
  systemInstruction: string,
  inputText: string,
  schema: Record<string, unknown>
): Promise<string> {
  const attempts: { model: string; thinkingLevel: 'low' | 'minimal'; delayMs: number }[] = [
    { model: 'gemini-4-hydrogen', thinkingLevel: 'low', delayMs: 0 },
    { model: 'gemini-helium', thinkingLevel: 'low', delayMs: 450 },
    { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', delayMs: 650 },
  ];

  let lastError: unknown = null;

  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    try {
      const interaction = await ai.interactions.create({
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
      });
      return (interaction.output_text ?? '{}').trim();
    } catch (err: unknown) {
      lastError = err;
      if (!isTransientError(err)) {
        throw err;
      }
    }
  }

  throw lastError;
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
          description: 'Gezegen ID listesi: sun, moon, mercury, venus, mars, jupiter, saturn, uranus, neptune, pluto, rahu, ketu',
        },
        aspectLabel: {
          type: 'string',
          description: 'Kısa odak başlığı, örn: "Satürn · Karmik Sınav"',
        },
      },
      required: ['houseNumbers', 'planetIds', 'aspectLabel'],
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
      description: 'Yüzüne vurulan acı ama gerçek tespit: kendi kendini nasıl sabote ettiğin ve haritandaki/numerolojindeki çatışma (2-3 net cümle).',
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
            description: 'Bu kartın düz/ters haliyle bu kişinin gerçek hayatındaki, evindeki ve döngüsündeki net karşılığı (2 kısa cümle).',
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
      description: 'Çekilen kartların natal haritadaki ev, element ve numerolojiyle neden tam örtüştüğü veya çatıştığı (2 net cümle).',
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

async function handleGeocodeRequest(req: Request, res: Response) {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) {
    res.json({ results: [] });
    return;
  }

  // Try Open-Meteo Geocoding API first (returns district/province/country + IANA timezone cleanly)
  try {
    const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      q
    )}&count=8&language=tr&format=json`;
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
        }>;
      };
      if (Array.isArray(omData.results) && omData.results.length > 0) {
        const results = omData.results.map((item) => {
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
          };
        });
        res.json({ results });
        return;
      }
    }
  } catch {
    // fallback to Nominatim
  }

  // Fallback: OpenStreetMap Nominatim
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
          city?: string;
          province?: string;
          state?: string;
          country?: string;
          country_code?: string;
        };
      }>;
      const results = nomData.map((item) => {
        const addr = item.address || {};
        const district = addr.town || addr.county || addr.city_district || addr.suburb || item.name;
        const city = addr.province || addr.city || addr.state || item.name || q;
        const lon = parseFloat(item.lon);
        const tz =
          addr.country_code === 'tr' ? 3 : getTimezoneOffsetHours(undefined, lon);
        return {
          district: district && district !== city ? district : undefined,
          city,
          country: addr.country || 'Türkiye',
          latitude: Number(parseFloat(item.lat).toFixed(4)),
          longitude: Number(lon.toFixed(4)),
          timezone: tz,
        };
      });
      res.json({ results });
      return;
    }
  } catch {
    // return empty gracefully so client preset fallback handles offline mode
  }

  res.json({ results: [] });
}

const tarotImageCache = new Map<string, { buffer: Buffer; contentType: string }>();

async function handleTarotImageProxy(req: Request, res: Response) {
  const fileName = String(req.params.fileName || '').trim();
  if (!/^[A-Za-z0-9_.-]+\.(jpg|jpeg|png)$/i.test(fileName)) {
    res.status(400).json({ error: 'Geçersiz kart görseli adı.' });
    return;
  }

  const cached = tarotImageCache.get(fileName);
  if (cached) {
    res.setHeader('Content-Type', cached.contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(cached.buffer);
    return;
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
      res.status(404).end();
      return;
    }

    const contentType = imgResp.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) {
      res.status(404).end();
      return;
    }

    const arrayBuf = await imgResp.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    if (tarotImageCache.size < 100) {
      tarotImageCache.set(fileName, { buffer, contentType });
    }
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(buffer);
  } catch {
    res.status(404).end();
  }
}

async function handleOracleRequest(req: Request, res: Response) {
  const ai = createGeminiClient();
  if (!ai) {
    res.status(500).json({
      error:
        'GEMINI_API_KEY tanımlı değil. Lütfen AI Studio Secrets panelinden geçerli bir Gemini API anahtarı ekleyin.',
    });
    return;
  }

  const body = req.body as OracleRequestBody;
  if (!body || !body.dossierText) {
    res.status(400).json({ error: 'Astrolojik dosya bilgisi eksik.' });
    return;
  }

  const historyLines = (body.history || [])
    .slice(-10)
    .map((h) => `${h.sender === 'oracle' ? 'Müneccime' : 'Danışan'}: ${h.text}`)
    .join('\n');

  const coveredNote =
    body.coveredTopics && body.coveredTopics.length > 0
      ? `SOHBETTE ŞİMDİYE KADAR KONUŞULAN ODAKLAR (TEKRAR ETME, BAŞKA EVE VE BAŞKA İZDÜŞÜME GEÇ!):\n- ${body.coveredTopics.join('\n- ')}`
      : 'SOHBETTE ŞİMDİYE KADAR KONUŞULAN ODAKLAR: Henüz yok (ilk açılış).';

  let taskPrompt = '';
  if (body.mode === 'welcome') {
    taskPrompt =
      'Danışan bilgilerini yeni verdi ve senden hiç astroloji terimi duymadan hayatına dair gerçek bir okuma bekliyor! ÖNCE geçmişte özellikle geçen yıl veya son dönemde yaşadığı en belirgin hayal kırıklığını, yorgunluğu veya kırılmayı dosyadaki verilerden yakalayıp nokta atışı yüzüne söyle ki "nereden bildin?" desin; HEMEN ARDINDAN önündeki günlerde/aylarda karşısına çıkacak en somut riski veya kapıyı günlük dille anlat (toplam 3-4 cümle, sıfır teknik jargon!).';
  } else if (body.mode === 'tarot') {
    taskPrompt = `Danışan Tarot kartı seçti:\n${body.tarotSummary || ''}\nKartların düz/ters anlamını haritadaki gerçek durumla birleştir; astroloji terimi kullanmadan, doğrudan başına ne gelebileceğini ve ne yapması gerektiğini 3 net cümlede söyle. Kötüyse kötü, iyiyse iyi de. Bu turda tarotConfirmationNeeded: false döndür.`;
  } else if (body.mode === 'love') {
    taskPrompt = `Danışan iki kişilik ilişki uyumu (Synastry) sordu:\n${body.synastrySummary || ''}\nAstroloji terimi saymadan, kimin kimi yoracağını, sadakat/kopuş riskini ve çekimin nereye gideceğini 3-4 sade ama çarpıcı cümlede söyle. Kararsız bir kırılma varsa tarotConfirmationNeeded: true yap.`;
  } else if (body.focusHorizon === 'karma') {
    taskPrompt = `Danışan geçmişten getirdiği yükü ve bu hayattaki ana sınavını sordu: "${body.userMessage || ''}"
${coveredNote}
Önceki sohbet:
${historyLines || '(Yeni sohbet)'}
GÖREVİN: Teknik terim kullanmadan geçmişten bu yana tekrar eden yanlış alışkanlığını (insan seçimi, para veya korku) ve şu an hayatını kilitleyen asıl korku eşiğini 3-4 çarpıcı günlük Türkçe cümlede anlat. "activeFocus.planetIds" içine ["ketu", "saturn", "rahu"] ekle.`;
  } else {
    taskPrompt = `Danışanın seçtiği/sorduğu soru: "${body.userMessage || 'Hayatımda ne görüyorsun?'}"
Odak: ${body.focusHorizon || 'genel'}
${body.tarotSummary ? `Masadaki açık Tarot kartları:\n${body.tarotSummary}\n` : ''}${
      body.synastrySummary ? `İlişki uyumu bilgisi:\n${body.synastrySummary}\n` : ''
    }${coveredNote}

Önceki sohbet:
${historyLines || '(Yeni sohbet)'}

GÖREVİN: Dosyadaki tüm verileri (geçmiş yıl olayları, bugünkü gökyüzü, ilerleyen dönemler, kalıplar, numeroloji) SADECE GÜNLÜK HAYAT ANLAMINA çevirerek cevap ver. Mümkünse önce geçmişten küçük bir iz doğrula, sonra geleceğe dair zaman pencereli somut tahmin ver. Güzelleme yapma; teknik astroloji terimleri kullanma!`;
  }

  const archiveBlock =
    typeof body.archiveMemory === 'string' && body.archiveMemory.trim()
      ? `\n\n${body.archiveMemory.trim()}`
      : '';

  const expertSection =
    typeof body.expertBlock === 'string' && body.expertBlock.trim()
      ? `\n\n${body.expertBlock.trim()}`
      : '';

  const fullPrompt = `GERÇEK ASTROLOJİ, KARMA, EVLER, İZDÜŞÜMLER VE TAM NUMEROLOJİ DOSYASI:\n${body.dossierText}${expertSection}${archiveBlock}\n\nGÖREV:\n${taskPrompt}`;

  try {
    const rawText = await callFastStructuredInteraction(
      ai,
      SYSTEM_INSTRUCTION,
      fullPrompt,
      ORACLE_RESPONSE_SCHEMA
    );
    const parsed = JSON.parse(rawText);

    res.json({
      mood: parsed.mood || 'mystic',
      horizon: parsed.horizon || body.focusHorizon || 'overview',
      narration: parsed.narration || '',
      teaserQuestion: parsed.teaserQuestion || '',
      suggestedReplies: Array.isArray(parsed.suggestedReplies)
        ? parsed.suggestedReplies.slice(0, 4)
        : [],
      activeFocus: parsed.activeFocus || undefined,
      tarotConfirmationNeeded: Boolean(parsed.tarotConfirmationNeeded),
      tarotConfirmationReason: parsed.tarotConfirmationReason || undefined,
      predictionCue: typeof parsed.predictionCue === 'string' && parsed.predictionCue.trim()
        ? parsed.predictionCue.trim()
        : undefined,
      predictionDaysAhead:
        typeof parsed.predictionDaysAhead === 'number' && parsed.predictionDaysAhead > 0
          ? Math.min(365, Math.round(parsed.predictionDaysAhead))
          : undefined,
    });
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : '';
    console.error('Oracle Gemini error:', err);

    if (/PERMISSION_DENIED|API_KEY_INVALID|403|400/i.test(rawMsg)) {
      res.status(400).json({
        error:
          'Gemini API anahtarı geçersiz veya yetkisiz görünüyor. Lütfen Settings > Secrets panelinden anahtarı kontrol edin.',
      });
      return;
    }

    if (isTransientError(err)) {
      res.status(503).json({
        error:
          'Küre şu an aşırı yoğunluk nedeniyle geçici olarak yanıt veremedi. Birkaç saniye içinde Tekrar Dene butonuna basabilirsin.',
      });
      return;
    }

    res.status(502).json({
      error: 'Küreyle bağlantı kurulurken beklenmedik bir sorun oluştu. Lütfen tekrar dene.',
    });
  }
}

async function handleTtsRequest(req: Request, res: Response) {
  if (!audioAi) {
    res.status(503).json({ error: 'Gemini ses motoru için API anahtarı tanımlı değil.' });
    return;
  }

  const rawText = String((req.body as { text?: string })?.text || '')
    .replace(/\s+/g, ' ')
    .replace(/✦|★|·/g, ', ')
    .trim();

  if (!rawText) {
    res.status(400).json({ error: 'Seslendirilecek metin boş.' });
    return;
  }

  const clippedText = rawText.slice(0, 1200);
  const requestedVoice = String((req.body as { voice?: string })?.voice || 'Kore');
  const allowedVoices = ['Kore', 'Zephyr', 'Charon', 'Puck', 'Fenrir'];
  const voice = allowedVoices.includes(requestedVoice) ? requestedVoice : 'Kore';
  const cacheKey = `${voice}::${clippedText}`;

  const cachedBase64 = ttsAudioCache.get(cacheKey);
  if (cachedBase64) {
    const buf = Buffer.from(cachedBase64, 'base64');
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buf);
    return;
  }

  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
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
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'Ses üretilemedi.' });
      return;
    }

    if (ttsAudioCache.size > 40) {
      const oldestKey = ttsAudioCache.keys().next().value;
      if (oldestKey) ttsAudioCache.delete(oldestKey);
    }
    ttsAudioCache.set(cacheKey, audio.data);

    const wavBuffer = Buffer.from(audio.data, 'base64');
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(wavBuffer);
  } catch (err) {
    console.error('Gemini TTS error:', err);
    res.status(503).json({ error: 'Yapay zeka sesi şu an yanıt veremedi.' });
  }
}

async function handleMirrorRequest(req: Request, res: Response) {
  const ai = createGeminiClient();
  if (!ai) {
    res.status(500).json({
      error: 'GEMINI_API_KEY tanımlı değil. Lütfen Secrets panelinden anahtarı ekleyin.',
    });
    return;
  }

  const body = req.body as MirrorRequestBody;
  if (!body?.dossierText || !body?.expertBlock) {
    res.status(400).json({ error: 'Ayna analizi için harita ve sentez verisi eksik.' });
    return;
  }

  const focusLabel = body.focus?.trim() || 'genel hayat, gelecek hamleleri ve kör noktalar';
  const customLine = body.customQuestion?.trim()
    ? `Kullanıcının aynaya sorduğu özel soru: "${body.customQuestion.trim()}"`
    : 'Kullanıcı doğrudan "Ayna ayna, söyle bana..." dedi ve duruşunu, yüzüne vurulacak gerçeği, gelecekte yapacağı şeyleri ve ona iyi gelecek kaliteli önerileri istiyor.';

  const fullPrompt = `DANIŞANIN GERÇEK ASTROLOJİ, EV, NUMEROLOJİ VE ZAMANSAL ÇEKİM VERİLERİ:
${body.dossierText}

${body.expertBlock}
${body.archiveMemory ? `\n\n${body.archiveMemory}` : ''}

ODAK: ${focusLabel}
${customLine}

Tüm alanları gerçek verilere yaslayarak, güzelleme yapmadan, bilimsel/psikolojik zeka + keskin sezgiyle, net ve vurucu Türkçe ile doldur.`;

  try {
    const rawText = await callFastStructuredInteraction(
      ai,
      MIRROR_SYSTEM_INSTRUCTION,
      fullPrompt,
      MIRROR_RESPONSE_SCHEMA
    );
    const parsed = JSON.parse(rawText);
    res.json({
      mirrorStance: parsed.mirrorStance || '',
      bluntTruth: parsed.bluntTruth || '',
      futureMoves: Array.isArray(parsed.futureMoves) ? parsed.futureMoves.slice(0, 4) : [],
      beneficialAdvice: Array.isArray(parsed.beneficialAdvice) ? parsed.beneficialAdvice.slice(0, 5) : [],
      redLine: parsed.redLine || '',
      closingLine: parsed.closingLine || '',
    });
  } catch (err: unknown) {
    console.error('Mirror Gemini error:', err);
    if (isTransientError(err)) {
      res.status(503).json({
        error: 'Ayna şu an yoğunluk nedeniyle geçici olarak yanıt veremedi. Birkaç saniye sonra tekrar dene.',
      });
      return;
    }
    res.status(502).json({ error: 'Ayna bağlantısı kurulurken beklenmedik bir sorun oluştu.' });
  }
}

async function handleTarotLifeRequest(req: Request, res: Response) {
  const ai = createGeminiClient();
  if (!ai) {
    res.status(500).json({
      error: 'GEMINI_API_KEY tanımlı değil. Lütfen Secrets panelinden anahtarı ekleyin.',
    });
    return;
  }

  const body = req.body as TarotLifeRequestBody;
  if (!body?.dossierText || !body?.expertBlock || !body?.tarotSummary) {
    res.status(400).json({ error: 'Tarot hayat okuması için kart veya harita verisi eksik.' });
    return;
  }

  const fullPrompt = `AÇILIM TÜRÜ: ${body.spreadName}
ODAKLANILAN NİYET / SORU: "${body.question?.trim() || 'Hayatımın genel akışı, risklerim ve önümdeki dönemeçler'}"

${body.expertBlock}

ÇEKİLEN KARTLAR ÖZETİ:
${body.tarotSummary}

DANIŞANIN TEMEL HARİTA & DÖNGÜ DOSYASI:
${body.dossierText.slice(0, 4500)}
${body.archiveMemory ? `\n\n${body.archiveMemory.slice(0, 1800)}` : ''}

Her bir kart için cardReadings dizisinde pozisyonunu ve kart adını koruyarak, düz/ters etkisini doğrudan bu kişinin hayatına, evine, numerolojisine ve aktif günlük/haftalık gezegen çekimlerine bağla. Güzelleme yapma; keskin, net, kaliteli Türkçe yaz.`;

  try {
    const rawText = await callFastStructuredInteraction(
      ai,
      TAROT_LIFE_SYSTEM_INSTRUCTION,
      fullPrompt,
      TAROT_LIFE_RESPONSE_SCHEMA
    );
    const parsed = JSON.parse(rawText);
    res.json({
      headline: parsed.headline || 'Hayat Okuması',
      overallVerdict: parsed.overallVerdict || '',
      cardReadings: Array.isArray(parsed.cardReadings) ? parsed.cardReadings : [],
      natalBridge: parsed.natalBridge || '',
      futureTrajectory: parsed.futureTrajectory || '',
      concreteActions: Array.isArray(parsed.concreteActions) ? parsed.concreteActions.slice(0, 4) : [],
      warning: parsed.warning || '',
    });
  } catch (err: unknown) {
    console.error('Tarot Life Gemini error:', err);
    if (isTransientError(err)) {
      res.status(503).json({
        error: 'Tarot yorum motoru şu an yoğun. Birkaç saniye sonra tekrar dene.',
      });
      return;
    }
    res.status(502).json({ error: 'Tarot hayat okuması alınırken beklenmedik bir sorun oluştu.' });
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/oracle', handleOracleRequest);
  app.post('/api/mirror', handleMirrorRequest);
  app.post('/api/tarot-life', handleTarotLifeRequest);
  app.post('/api/tts', handleTtsRequest);
  app.get('/api/geocode', handleGeocodeRequest);
  app.get('/api/tarot-image/:fileName', handleTarotImageProxy);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Geçersiz istek.';
    res.status(400).json({ error: message });
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API uç noktası bulunamadı.' });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
