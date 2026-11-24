import { companionKey } from '../device/companion-progress.js';
import { callLogKey } from './call-log.js';
import { commerceKey } from './commerce.js';
import { aiIntroductionKey, deviceAgeGroupKey, deviceControlsKey, parentControlsKey } from './device-controls.js';
import { devicePreferencesKey } from './device-preferences.js';
import { deviceFocusKey, parentFocusKey } from './focus-plan.js';
import { guardChatKey, guardUsageKey, pendingDailyLimitKey } from './guard-activity.js';
import { clearSoundBeans } from './sound-bean.js';
import { clearFamilyPlay } from './family-play.js';
import { familyMembersKey } from './family-members.js';
import { deviceScheduleKey, parentScheduleKey, scheduleRunKey } from './listening-schedule.js';
import { membershipCacheKey } from './membership-rules.js';
import { notifySettingsKey } from './notify-settings.js';
import { personalLibraryKey } from './personal-library-store.js';
import { listeningDiaryKey } from './listening-diary.js';
import { studyListKey } from './study-list.js';
import { trafficDemoKey } from './traffic-demo.js';
import { voiceThreadKey } from './voice-thread.js';
import { firmwareVersionKey } from './demo-version.js';

export const setupKey = 'kidbuddy-parent-setup-v1';

export const emptyFamilySetup = () => ({ profile: null, bound: false, started: false, progress: null });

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
  aiIntroductionKey, deviceAgeGroupKey, deviceControlsKey, deviceFocusKey, deviceScheduleKey,
  membershipCacheKey, scheduleRunKey, 'kidbuddy.play-greetings.v1', 'kidbuddy.play-weather.city.v1', 'kidbuddy.play-theatre-endings.v1',
];
const accountKeys = [
  ...deviceKeys, 'kidbuddy.activity-center.v1', callLogKey, commerceKey, familyMembersKey, guardChatKey,
  guardUsageKey, notifySettingsKey, parentControlsKey, parentFocusKey, parentScheduleKey,
  pendingCommandsKey, pendingDailyLimitKey, personalLibraryKey, studyListKey, voiceThreadKey,
  devicePreferencesKey, trafficDemoKey, companionKey, 'kidbuddy.companion.v1', listeningDiaryKey,
];
const clear = (keys) => {
  try { keys.forEach((key) => localStorage.removeItem(key)); }
  catch { /* The preview can continue without storage. */ }
};

export const clearFactoryData = () => clear(deviceKeys);
export const clearAccountData = () => { clear(accountKeys); clearFamilyPlay(); clearSoundBeans(); };
export const clearDemoData = () => { clearAccountData(); clear([setupKey, firmwareVersionKey]); };
