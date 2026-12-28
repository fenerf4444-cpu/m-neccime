import React, { useState } from 'react';
import { NotableProfileEntry } from '../data/notables';
import { NOTABLE_PHOTOS } from '../data/notablePhotos';

export const portraitUrl = ({ id }: NotableProfileEntry) => `/unluler/${id}.webp`;

/** The person's photo, or their initials when no free one exists or it cannot be loaded. */
export const NotablePortrait: React.FC<{ notable: NotableProfileEntry; className?: string }> = ({
  notable,
  className = '',
}) => {
  const [failedId, setFailedId] = useState<string | null>(null);
  const frame = `rounded-full border border-[#D4AF37]/55 bg-[#0C171E] shrink-0 ${className}`;
  if (!NOTABLE_PHOTOS[notable.id] || failedId === notable.id) {
    const words = notable.name.split(' ');
    const initials = words[0][0] + (words.length > 1 ? words.at(-1)![0] : '');
    return (
      <span aria-hidden="true" className={`${frame} flex items-center justify-center font-retro font-bold text-[#F2D680]`}>
        {initials}
      </span>
    );
  }
  return (
    <img
      src={portraitUrl(notable)}
      alt={notable.name}
      width={320}
      height={320}
      loading="lazy"
      decoding="async"
      onError={() => setFailedId(notable.id)}
      className={`${frame} object-cover`}
    />
  );
};

const LINK = 'underline decoration-[#D4AF37]/40 underline-offset-2';

/** Who took the photo and under which licence; free licences ask for this. */
export const PhotoCredit: React.FC<{ notable: NotableProfileEntry; named?: boolean }> = ({ notable, named }) => {
  const photo = NOTABLE_PHOTOS[notable.id];
  if (!photo) return null;
  return (
    <span className="break-words">
      {named ? `${notable.name}: ` : 'Fotoğraf: '}
      <a href={photo.source} target="_blank" rel="noreferrer" className={LINK}>{photo.author}</a>
      {', '}
      {photo.licenseUrl ? (
        <a href={photo.licenseUrl} target="_blank" rel="noreferrer" className={LINK}>{photo.license}</a>
      ) : (
        photo.license
      )}
    </span>
  );
};
