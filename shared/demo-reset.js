import { clearCompanionSession, companionKey, theatreEndingsKey } from './growth-ledger.js';
import { callLogKey } from './call-log.js';
import { commerceKey } from './commerce.js';
import { aiIntroductionKey, deviceAgeGroupKey, deviceControlsKey, parentControlsKey } from './device-controls.js';
import { devicePreferencesKey } from './device-preferences.js';
import { deviceFocusKey, parentFocusKey } from './focus-plan.js';
import { guardCameraKey, guardChatKey, guardSosKey, guardUsageKey, pendingDailyLimitKey, sosNoticeDismissedKey } from './guard-activity.js';
import { clearSoundBeans } from './sound-bean.js';
import { clearFamilyPlay } from './family-play.js';
import { familyMembersKey } from './family-members.js';
import { deviceScheduleKey, parentScheduleKey, scheduleRunKey } from './listening-schedule.js';
import { membershipCacheKey } from './membership-rules.js';
import { notifySettingsKey } from './notify-settings.js';
import { personalLibraryKey } from './personal-library-store.js';
import { listeningDiaryKey } from './listening-diary.js';
import { studyListKey } from './study-list.js';
import { voiceThreadKey } from './voice-thread.js';
import { firmwareVersionKey } from './demo-version.js';
import { deviceWhitelistKey, parentWhitelistKey } from './content-whitelist.js';

export const setupKey = 'kidbuddy-parent-setup-v1';

export const emptyFamilySetup = () => ({ profile: null, bound: false, started: false, progress: null });
export const familyBinding = setup => setup.bound ? 'bound' : setup.progress?.step ? 'scanned' : 'unbound';

export function hasFamilySetup() {
  try { return localStorage.getItem(setupKey) !== null; }
  catch { return true; } // Never replace a family if storage cannot be inspected.
}

export function readFamilySetup() {
  try {
    const saved = JSON.parse(localStorage.getItem(setupKey));
    // A family explicitly signed out of an older build should start at the connection screen.
    if (!saved || (saved.account === '' && saved.lastAccount)) return emptyFamilySetup();
    const profile = saved.profile ?? null;
    return { profile, bound: Boolean(profile && (saved.bound ?? true)), started: Boolean(saved.started), progress: saved.progress ?? null };
  } catch { return emptyFamilySetup(); }
}
export const pendingCommandsKey = 'kidbuddy.parent-commands.v1';

const deviceKeys = [
  aiIntroductionKey, deviceAgeGroupKey, deviceControlsKey, deviceFocusKey, deviceScheduleKey, deviceWhitelistKey,
  membershipCacheKey, scheduleRunKey, 'kidbuddy.play-greetings.v1', 'kidbuddy.play-weather.city.v1', theatreEndingsKey,
];
const accountKeys = [
  ...deviceKeys, setupKey, 'kidbuddy.activity-center.v1', callLogKey, commerceKey, familyMembersKey, guardChatKey, guardCameraKey, guardSosKey, sosNoticeDismissedKey,
  guardUsageKey, notifySettingsKey, parentControlsKey, parentFocusKey, parentScheduleKey, parentWhitelistKey,
  pendingCommandsKey, pendingDailyLimitKey, personalLibraryKey, studyListKey, voiceThreadKey,
  devicePreferencesKey, 'kidbuddy.traffic-demo.v1', companionKey, 'kidbuddy.companion.v2', 'kidbuddy.companion.v1', listeningDiaryKey,
];
const clear = (keys) => {
  try { keys.forEach((key) => localStorage.removeItem(key)); }
  catch { /* The preview can continue without storage. */ }
};

export const clearFactoryData = () => clear(deviceKeys);
export const clearAccountData = () => { clear(accountKeys); clearCompanionSession(); clearFamilyPlay(); clearSoundBeans(); };
export const clearDemoData = () => { clearAccountData(); clear([firmwareVersionKey]); };
