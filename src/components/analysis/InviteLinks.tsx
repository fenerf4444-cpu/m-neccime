import React, { useEffect, useState } from 'react';
import { ArrowRight, Link2, Trash2 } from 'lucide-react';
import type { BirthInput } from '../../types';
import { collectAnswers, createInvite, deleteInvite, inviteUrl, loadInvites, type SentInvite } from '../../services/inviteService';
import { shareText } from '../../services/platform';
import { readName } from '../../services/nameService';
import { PRIMARY, Section } from '../ReadingParts';
import { Note } from './shared';

const day = (ms: number) => new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });

/** Sends a link instead of asking for someone else's birth data, and shows who has answered. */
export const InviteLinks: React.FC<{ input: BirthInput; onOpen: (other: BirthInput) => void }> = ({ input, onOpen }) => {
  const [invites, setInvites] = useState<SentInvite[]>(() => loadInvites(input));
  const [isBusy, setIsBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    const look = () => {
      if (document.visibilityState !== 'visible') return;
      void collectAnswers(input).then((next) => {
        if (!stale) setInvites(next);
      });
    };
    setInvites(loadInvites(input));
    look();
    document.addEventListener('visibilitychange', look);
    return () => {
      stale = true;
      document.removeEventListener('visibilitychange', look);
    };
  }, [input]);

  const share = async (invite: SentInvite) => {
    const result = await shareText({
      title: 'Müneccime',
      text: `${readName(input).given.join(' ') || 'Biri'} seninle uyumunuzu merak ediyor. Doğum bilgilerini gir, ikiniz de sonucu görün.`,
      url: inviteUrl(invite),
    });
    setNotice(
      { shared: 'Link gitti. Cevap gelince burada görürsün.', copied: 'Link kopyalandı. Yapıştırıp gönder.', cancelled: null, failed: `Link paylaşılamadı. Elle kopyala: ${inviteUrl(invite)}` }[result]
    );
  };

  const send = async () => {
    setIsBusy(true);
    setNotice(null);
    try {
      const invite = await createInvite(input);
      setInvites(loadInvites(input));
      await share(invite);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Link hazırlanamadı.');
    } finally {
      setIsBusy(false);
    }
  };

  const remove = async (invite: SentInvite) => {
    if (confirming !== invite.id) {
      setConfirming(invite.id);
      return;
    }
    setConfirming(null);
    try {
      await deleteInvite(invite);
      setInvites(loadInvites(input));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Silinemedi.');
    }
  };

  return (
    <Section title="Linkle sor">
      <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">Doğum saatini bilmiyor musun? Linki gönder, kendisi yazsın. Sonucu ikiniz de görürsünüz.</p>
      <button type="button" disabled={isBusy} onClick={() => void send()} className={`${PRIMARY} inline-flex items-center gap-2`}>
        <Link2 className="w-5 h-5" /> {isBusy ? 'Hazırlanıyor' : 'Link gönder'}
      </button>
      {notice && <p role="status" className="text-[15px] leading-relaxed text-[#F2D680] break-words">{notice}</p>}
      {invites.length > 0 && (
        <ul className="divide-y divide-[#D4AF37]/16 border-y border-[#D4AF37]/16">
          {invites.map((invite) => (
            <li key={invite.id} className="min-h-16 flex items-center gap-2">
              <button
                type="button"
                onClick={() => (invite.answer ? onOpen(invite.answer) : void share(invite))}
                className="flex-1 min-w-0 min-h-14 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <span className="min-w-0">
                  <span className="block font-retro text-lg leading-snug text-[#FFF8E3] truncate">{invite.answer ? `${invite.answer.name} cevapladı` : 'Cevap bekleniyor'}</span>
                  <span className="block text-sm text-[#B9B2A0]">{day(invite.createdAt)} günü gönderdin</span>
                </span>
                <span className="shrink-0 inline-flex items-center gap-1.5 text-sm font-semibold text-[#F2D680]">
                  {invite.answer ? 'Uyumu gör' : 'Yeniden gönder'} <ArrowRight className="w-4 h-4" />
                </span>
              </button>
              <button
                type="button"
                aria-label={confirming === invite.id ? 'Silmek için bir daha dokun' : 'Daveti sil'}
                onClick={() => void remove(invite)}
                onBlur={() => setConfirming(null)}
                className="shrink-0 min-w-11 h-11 px-2 flex items-center justify-center text-sm font-semibold text-[#F0B088] cursor-pointer"
              >
                {confirming === invite.id ? 'Sil?' : <Trash2 className="w-4 h-4" />}
              </button>
            </li>
          ))}
        </ul>
      )}
      <Note>Adın ve doğum bilgilerin linkle birlikte şifreli gider, onları yalnız linki alan açabilir. Link 30 gün geçerli, silersen hemen kapanır.</Note>
    </Section>
  );
};
