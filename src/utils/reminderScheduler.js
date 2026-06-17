import toastUtils from '../constants/toastUtil';
import notifee, { AndroidImportance, TimestampTrigger, TriggerType } from '@notifee/react-native';

// Maps a friendly slot name to a default time
const SLOT_TIMES = { Morning: '8:00 AM', Afternoon: '1:00 PM', Evening: '6:00 PM', Night: '10:00 PM' };

// Holds scheduled notification info keyed by `${medId}::${timeStr}`
// value: { timeoutId?: number, notifId?: string }
const timers = new Map();

function parseTimeStringToNextDate(timeStr) {
    const now = new Date();
    let time = timeStr?.trim();
    if (!time) return null;

    // If a named slot, map to time
    if (SLOT_TIMES[time]) time = SLOT_TIMES[time];

    // Try to parse formats like "8:00 AM", "08:00", "20:30"
    // Match hour:minute and optional AM/PM
    const re = /^(\d{1,2}):?(\d{2})?\s*(AM|PM|am|pm)?$/;
    const m = time.match(re);
    if (!m) return null;

    let hour = parseInt(m[1], 10);
    const minute = m[2] ? parseInt(m[2], 10) : 0;
    const ampm = m[3];

    if (ampm) {
        const up = ampm.toUpperCase();
        if (up === 'PM' && hour !== 12) hour += 12;
        if (up === 'AM' && hour === 12) hour = 0;
    }

    const target = new Date(now);
    target.setHours(hour, minute, 0, 0);
    if (target <= now) target.setDate(target.getDate() + 1);
    return target;
}

function scheduleTimeout(key, ms, cb) {
    cancelKey(key);
    const id = setTimeout(() => {
        try { cb(); } finally {
            // remove timeout id but keep notifId if present
            const v = timers.get(key) || {};
            delete v.timeoutId;
            timers.set(key, v);
        }
    }, ms);
    timers.set(key, { timeoutId: id });
}

export function cancelKey(key) {
    const info = timers.get(key);
    if (!info) return;
    if (info.timeoutId) clearTimeout(info.timeoutId);
    if (info.notifId) {
        try { notifee.cancelNotification(info.notifId); } catch (e) { /* ignore */ }
    }
    timers.delete(key);
}

export function cancelForMed(medId) {
    // cancel any timers whose key starts with medId::
    Array.from(timers.keys()).forEach(k => {
        if (k.startsWith(medId + '::')) cancelKey(k);
    });
}

export function scheduleForMed(med) {
    if (!med || !med.id) return;
    const times = [];
    if (med.customTime) times.push(med.customTime);
    if (med.times && Array.isArray(med.times)) times.push(...med.times);
    if (times.length === 0) return;

    times.forEach(async timeStr => {
        const parsed = parseTimeStringToNextDate(timeStr);
        if (!parsed) return;
        const key = `${med.id}::${timeStr}`;

        // create an Android notification channel if needed
        try {
            await notifee.createChannel({ id: 'reminders', name: 'Reminders', importance: AndroidImportance.HIGH });
        } catch (e) { /* ignore */ }

        // schedule a trigger notification (works even if app is backgrounded)
        try {
            const dose = (String(med.dose).match(/\d+/) || [''])[0];
            const label = dose ? `${dose} mg` : (med.dose || 'Dose');
            const trigger = { type: TriggerType.TIMESTAMP, timestamp: parsed.getTime() };
            const notifId = await notifee.createTriggerNotification({
                title: 'Reminder',
                body: `${med.name} · ${label}`,
                android: { channelId: 'reminders', sound: 'bell' },
            }, trigger);
            // store notifId so we can cancel later
            const existing = timers.get(key) || {};
            timers.set(key, { ...existing, notifId });
        } catch (e) {
            // fallback to in-memory JS timeout if trigger not supported
            const ms = parsed.getTime() - Date.now();
            scheduleTimeout(key, ms, () => {
                const dose = (String(med.dose).match(/\d+/) || [''])[0];
                const label = dose ? `${dose} mg` : (med.dose || 'Dose');
                toastUtils.showInfo('Reminder', `${med.name} · ${label}`);
                // reschedule for next day
                const nextMs = 24 * 60 * 60 * 1000;
                scheduleTimeout(key, nextMs, () => {
                    const dose2 = (String(med.dose).match(/\d+/) || [''])[0];
                    const label2 = dose2 ? `${dose2} mg` : (med.dose || 'Dose');
                    toastUtils.showInfo('Reminder', `${med.name} · ${label2}`);
                    scheduleForMed(med);
                });
            });
        }
    });
}

export function scheduleAll(meds) {
    if (!Array.isArray(meds)) return;
    meds.forEach(m => scheduleForMed(m));
}

export function clearAll() {
    Array.from(timers.keys()).forEach(k => cancelKey(k));
}

export default {
    scheduleForMed,
    scheduleAll,
    cancelForMed,
    cancelKey,
    clearAll,
};
