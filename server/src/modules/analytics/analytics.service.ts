import { AnalyticsEvent, type AnalyticsEventType } from '../../models/AnalyticsEvent';
import { readSettings } from '../settings/settings.controller';

/**
 * Stores one event unless the admin turned analytics off in settings.
 * A failed write must never break the action that triggered it, so errors are swallowed.
 */
export async function recordEvent(userId: string | null, type: AnalyticsEventType): Promise<boolean> {
  try {
    const settings = await readSettings();
    if (!settings.enableAnalytics) return false;
    await AnalyticsEvent.create({ user: userId, type });
    return true;
  } catch {
    return false;
  }
}
