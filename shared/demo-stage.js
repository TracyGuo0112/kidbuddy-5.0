// 演示布景：把两端状态一步推到「已绑定 + 已登录 + VIP 在期 + 有使用记录」。
//
// 只写 localStorage，不碰业务对象：刷新后各页面按自己的正常启动流程读这些键，
// 所以布景出来的状态和手工点 6 步走出来的状态是同一条路径，不会出现"只在布景里生效"的分支。

import { commerceKey } from './commerce.js';
import { personalLibraryKey } from './personal-library-store.js';
import { guardChatKey, guardUsageKey, pendingDailyLimitKey, guardDate } from './guard-activity.js';
import { familyMembersKey } from './family-members.js';
import { membershipCacheKey } from './membership-rules.js';
import { notifySettingsKey } from './notify-settings.js';
import { deviceScheduleKey, parentScheduleKey, writeSchedule } from './listening-schedule.js';
import { defaultFocusPlan, deviceFocusKey, parentFocusKey, writeFocusPlan } from './focus-plan.js';
import { activityCenterKey, demoActivityCenter } from './activity-center.js';

export const setupKey = 'kidbuddy-parent-setup-v1';
export const scheduleKey = parentScheduleKey;

const demoAccount = '13800000000';
const day = 24 * 60 * 60 * 1000;

const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}; 

export function stageDemo(now = Date.now()) {
  const ok = [
    write(setupKey, {
      consent: true,
      account: demoAccount,
      profile: { name: '朵朵', gender: 'girl', birthday: '2020-05-01', role: '妈妈', owner: demoAccount },
      bound: true,
      started: true,
      progress: null,
    }),
    write(commerceKey, {
      version: 1,
      vipActive: true,
      vipStatus: 'active',
      vipExpiresAt: now + 120 * day,
      reminders: [],
      orders: [],
    }),
    // 收听记录：专辑与集 id 必须真实存在，normalizeLibrary 会按目录过滤。
    write(personalLibraryKey, {
      subscriptions: ['classics-west'],
      recent: [
        { albumId: 'classics-west', episodeId: 'classics-west-episode-03', elapsed: 412, playedAt: now - 2 * 60 * 60 * 1000 },
        { albumId: 'science-universe', episodeId: 'science-universe-episode-01', elapsed: 95, playedAt: now - 26 * 60 * 60 * 1000 },
      ],
    }),
    write(guardUsageKey, { date: guardDate(), dailyLimit: 60, usedSeconds: 23 * 60 }),
    write(guardChatKey, [
      { id: 'demo-chat-1', question: '孙悟空为什么能大闹天宫？', answer: '孙悟空学会了七十二变和筋斗云，本领很大，又觉得天庭没有尊重自己，于是大闹天宫。', askedAt: now - 60 * 60 * 1000 },
      { id: 'demo-chat-2', question: '为什么要多喝水？', answer: '喝水能让身体保持水分，运动出汗以后更要记得补水。', askedAt: now - 20 * 60 * 60 * 1000 },
    ]),
    write(familyMembersKey, ['爸爸', '奶奶']),
    writeSchedule(parentScheduleKey, { time: '20:30', albumId: 'stories-sleeping-beauty', content: '睡美人', days: [1, 2, 3, 4, 5], duration: 30 }),
    writeSchedule(deviceScheduleKey, { time: '20:30', albumId: 'stories-sleeping-beauty', content: '睡美人', days: [1, 2, 3, 4, 5], duration: 30 }),
    writeFocusPlan(parentFocusKey, { ...defaultFocusPlan(), enabled: false }),
    writeFocusPlan(deviceFocusKey, { ...defaultFocusPlan(), enabled: false }),
    Boolean(demoActivityCenter(now)),
  ];
  return ok.every(Boolean);
}

export function resetDemo() {
  [setupKey, commerceKey, personalLibraryKey, guardChatKey, guardUsageKey, pendingDailyLimitKey, familyMembersKey, scheduleKey, deviceScheduleKey, parentFocusKey, deviceFocusKey, notifySettingsKey, membershipCacheKey, activityCenterKey]
    .forEach((key) => { try { localStorage.removeItem(key); } catch { /* 预览环境可能禁用存储 */ } });
}
