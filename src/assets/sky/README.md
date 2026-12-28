Five moving skies that take turns behind the app and in shared cards (see `src/services/skies.ts`).

- `sky-girdap`: a lone figure in front of a turning galaxy, cut from a video the owner of the app sent on
  28 December 2026 and confirmed on the same day as free to use here. 16 s, forward and then back.
- `sky-aurora`, `sky-karadelik`, `sky-dolunay`, `sky-bulutsu`: made for this app, drawn by the shaders in
  `scripts/sky`. 10 s (aurora 20 s), the end meets the start. The Moon is the NASA photograph in `../moon`.

Each has `.mp4` (no sound), `-still.webp` (the first frame, shown until the video plays, or instead of it)
and `-share.webp` (one sharp frame for shared pictures, loaded only when one is made).
