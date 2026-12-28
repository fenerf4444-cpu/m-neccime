import type { Database } from '../../server/database.ts';
import { sendDueNotes } from '../../server/push/sendDue.ts';
import { SITE_URL, VAPID_PUBLIC_KEY } from '../../src/config/site.ts';

interface Env {
  DB: Database;
  VAPID_PRIVATE_KEY: string;
}

/** Runs on a timer and has no address of its own. */
export default {
  async scheduled(_event: unknown, env: Env): Promise<void> {
    await sendDueNotes(env.DB, { publicKey: VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY, subject: SITE_URL });
  },
};
