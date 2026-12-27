/** What a planet brings to the years it rules. Shared by the traditions that hand life over to planets in turn. */

export type LordId = 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'rahu' | 'ketu';

export const LORDS: Record<LordId, { nameTr: string; theme: string; advice: string; color: string }> = {
  sun: { nameTr: 'Güneş', theme: 'görünür olma, yetki ve kendi adınla iş yapma', advice: 'Arkada kalma, işini kendi adınla göster.', color: '#F5B83D' },
  moon: { nameTr: 'Ay', theme: 'ev, aile ve sık değişen duygular', advice: 'Önce evini ve uykunu düzene koy.', color: '#C9D3DE' },
  mercury: { nameTr: 'Merkür', theme: 'öğrenme, yazışma, ticaret ve anlaşma', advice: 'Konuş, yaz, sözünü kâğıda dök.', color: '#5CC8A8' },
  venus: { nameTr: 'Venüs', theme: 'sevgi, uzlaşma, para ve güzellik', advice: 'İlişkilerine zaman ayır, keyfe harcadığını say.', color: '#F08FB0' },
  mars: { nameTr: 'Mars', theme: 'mücadele, hız ve kopuş', advice: 'Gücünü tek işe ver, öfkeyle karar alma.', color: '#EF5B4C' },
  jupiter: { nameTr: 'Jüpiter', theme: 'büyüme, eğitim ve destek bulma', advice: 'Başvur, öğren, yardım iste. Abartma.', color: '#8E7BEF' },
  saturn: { nameTr: 'Satürn', theme: 'emek, sabır ve sınanma', advice: 'Acele etme, kalıcı olanı kur.', color: '#7F93A8' },
  rahu: { nameTr: 'Kuzey Düğüm', theme: 'yeni istekler, risk ve alışılmadık yollar', advice: 'Her parlayana koşma, önce sına.', color: '#4DA3E8' },
  ketu: { nameTr: 'Güney Düğüm', theme: 'bırakma, sadeleşme ve içe dönme', advice: 'Bitmiş olanı bırak, eşyanı ve yükünü azalt.', color: '#B08968' },
};

export interface LifePeriod {
  lord: LordId;
  start: Date;
  end: Date;
}

export const periodAt = <T extends { start: Date; end: Date }>(periods: T[], now: Date): T | undefined =>
  periods.find((p) => p.start <= now && now < p.end);
