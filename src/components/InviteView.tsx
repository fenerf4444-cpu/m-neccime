import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { BirthInput } from '../types';
import { buildRelationship } from '../services/analysis/relationship';
import { answerInvite, isOwnInvite, openInvite, type InviteLink } from '../services/inviteService';
import { LinkError } from '../services/linkClient';
import { readName } from '../services/nameService';
import { PRIMARY } from './ReadingParts';
import { RelationshipReport } from './analysis/RelationshipReport';
import { Lead, Note, PersonFields, emptyPerson, toBirthInput, type PersonDraft } from './analysis/shared';

interface InviteViewProps {
  link: InviteLink;
  /** The visitor's own chart when they already use the app. */
  own: BirthInput | null;
  noPlace: BirthInput['location'];
  onClose: () => void;
  /** A visitor who is new here goes on to their own chart with what they typed. */
  onStart: (input: BirthInput) => void;
}

type Opened = { from: BirthInput; answered: boolean };

export const InviteView: React.FC<InviteViewProps> = ({ link, own, noPlace, onClose, onStart }) => {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [draft, setDraft] = useState<PersonDraft>(() =>
    own
      ? { name: readName(own).given.join(' ') || own.name, birthDate: own.birthDate, birthTime: own.birthTime, timeUnknown: Boolean(own.timeUnknown), location: own.location }
      : emptyPerson(noPlace)
  );
  const [mine, setMine] = useState<BirthInput | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isOwn] = useState(() => isOwnInvite(link.id));

  useEffect(() => {
    if (isOwn) return;
    let stale = false;
    setError(null);
    openInvite(link)
      .then((result) => !stale && setOpened(result))
      .catch((err) => !stale && setError(err instanceof Error ? err.message : 'Davet açılamadı.'));
    return () => {
      stale = true;
    };
  }, [link, isOwn, attempt]);

  const report = useMemo(() => (opened && mine ? buildRelationship(mine, opened.from) : null), [opened, mine]);
  useEffect(() => {
    if (report) window.scrollTo(0, 0);
  }, [report]);

  const submit = async () => {
    if (!opened) return;
    if (!draft.name.trim()) return setError('Adını yaz.');
    if (!draft.location.city) return setError('Doğum yerini listeden seç.');
    const input = toBirthInput(draft, 'Sen');
    setError(null);
    setIsSending(true);
    try {
      if (!opened.answered) await answerInvite(link, input);
      setMine(input);
    } catch (err) {
      // Someone answered while this page was open: the result can still be seen, nothing is sent.
      if (err instanceof LinkError && err.status === 409) setOpened({ ...opened, answered: true });
      setError(err instanceof Error ? err.message : 'Cevabın gönderilemedi.');
    } finally {
      setIsSending(false);
    }
  };

  const name = opened?.from.name ?? '';
  return (
    <article className="max-w-3xl mx-auto px-5 sm:px-2 pt-5 pb-12 space-y-9">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-[#B9B2A0]">İlişki uyumu</p>
        <button type="button" aria-label="Daveti kapat" onClick={onClose} className="w-11 h-11 -mr-2 flex items-center justify-center text-[#D8D2C2] cursor-pointer">
          <X className="w-5 h-5" />
        </button>
      </div>

      {isOwn && (
        <Lead kicker="Bu senin linkin" title="Karşındakine gönder">
          Cevabı gelince Analiz sayfasında, İlişki bölümünde göreceksin.
        </Lead>
      )}

      {!isOwn && !opened && !error && (
        <div role="status" aria-label="Davet açılıyor" className="space-y-3">
          <span className="reading-shimmer block h-8 w-3/4 rounded-full" />
          <span className="reading-shimmer block h-4 w-full rounded-full" />
        </div>
      )}

      {!opened && error && (
        <div className="space-y-5">
          <Lead kicker="Davet açılmadı" title={error} />
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className={PRIMARY}>Yeniden dene</button>
        </div>
      )}

      {opened && !report && (
        <>
          <Lead kicker={`${name} seni davet etti`} title={`${name} ile uyumun nasıl?`}>
            Doğum bilgilerini yaz, iki haritayı yan yana koyayım. Yüzde vermem; neyin kolay, neyin emek istediğini söylerim.
          </Lead>
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <PersonFields value={draft} onChange={setDraft} nameLabel="Adın" />
            {error && <p role="alert" className="text-[15px] text-[#F0B088]">{error}</p>}
            <button type="submit" disabled={isSending} className={PRIMARY}>{isSending ? 'Gönderiliyor' : opened.answered ? 'Uyumumuzu göster' : 'Gönder ve uyumumuzu göster'}</button>
            <Note>
              {opened.answered
                ? 'Bu davet daha önce cevaplandı. Yazdıkların bu telefonda kalır, kimseye gitmez.'
                : `Yazdıkların şifrelenir ve yalnız ${name} görebilir. Göndermek istemiyorsan sayfayı kapat.`}
            </Note>
          </form>
        </>
      )}

      {report && mine && (
        <div className="space-y-11">
          <RelationshipReport report={report} />
          <Note>Haritalar ilişkinin sonucunu söylemez. Güveni, saygıyı ve güvenliği her zaman yaşadıkların gösterir.</Note>
          <div className="border-t border-[#D4AF37]/25 pt-7 space-y-4">
            <h2 className="font-retro text-2xl leading-snug font-semibold text-[#FFF8E3]">{own ? 'Bugün seni ne bekliyor?' : 'Kendi haritanı da aç'}</h2>
            <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{own ? 'Günün ve haftan hazır.' : 'Bilgilerin yazılı, tek dokunuş yeter. Günün, haftan ve önündeki yıl seni bekliyor.'}</p>
            <button type="button" onClick={() => (own ? onClose() : onStart(mine))} className={PRIMARY}>{own ? 'Günüme git' : 'Haritamı aç'}</button>
          </div>
        </div>
      )}
    </article>
  );
};
