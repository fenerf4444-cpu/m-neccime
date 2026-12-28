/** What differs between the website and the phone app. */

export const isNativeApp = (): boolean => false;

/** Address of a server route. The website serves its own. */
export const apiUrl = (path: string): string => path;

export async function shareText(content: { title: string; text: string; url: string }): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  if (navigator.share) {
    try {
      await navigator.share(content);
      return 'shared';
    } catch (err) {
      // Closing the share sheet is a choice, not a failure.
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(`${content.text}\n${content.url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}
