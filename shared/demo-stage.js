// 演示布景：把两端状态一步推到「已绑定 + VIP 在期 + 有使用记录」。
//
// 只写 localStorage，不碰业务对象：刷新后各页面按自己的正常启动流程读这些键，
// 所以布景出来的状态和手工点 6 步走出来的状态是同一条路径，不会出现"只在布景里生效"的分支。

import { commerceKey } from './commerce.js';
import { personalLibraryKey } from './personal-library-store.js';
import { companionKey } from '../device/companion-progress.js';
import { guardChatKey, guardUsageKey, guardDate } from './guard-activity.js';
import { listeningDiaryKey } from './listening-diary.js';
import { familyMembersKey } from './family-members.js';
import { deviceScheduleKey, parentScheduleKey, writeSchedule } from './listening-schedule.js';
import { defaultFocusPlan, deviceFocusKey, parentFocusKey, writeFocusPlan } from './focus-plan.js';
import { demoActivityCenter } from './activity-center.js';
import { clearAccountData, clearDemoData, setupKey } from './demo-reset.js';

const day = 24 * 60 * 60 * 1000;

const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}; 

const demoFamily = {
  profile: { name: '朵朵', gender: 'girl', birthday: '2020-05-01', role: '妈妈' },
  bound: true,
  started: true,
  progress: null,
};

export function preparePlayPreview() {
  try {
    if (!localStorage.getItem(setupKey)) write(setupKey, demoFamily);
  } catch { /* The regular pairing flow is still available. */ }
}

export function stageDemo(now = Date.now()) {
  clearAccountData();
  const ok = [
    write(setupKey, demoFamily),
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
        { albumId: 'science-animals', episodeId: 'science-animals-episode-02', elapsed: 600, playedAt: now - 3 * 60 * 60 * 1000 },
        { albumId: 'science-universe', episodeId: 'science-universe-episode-01', elapsed: 95, playedAt: now - 26 * 60 * 60 * 1000 },
      ],
    }),
    write(listeningDiaryKey, [{
      albumId: 'science-animals', episodeId: 'science-animals-episode-02', date: guardDate(now - 3 * 3600000),
      firstPlayedAt: now - 3 * 3600000 - 600000, playedAt: now - 3 * 3600000, elapsed: 600,
      completedAt: now - 3 * 3600000, ranges: [[0, 600]],
    }]),
    write(guardUsageKey, { date: guardDate(new Date(now)), dailyLimit: 60, usedSeconds: 23 * 60 }),
    write(companionKey, {
      points: 55, cards: ['elephant'], cardUnlockedAt: { elephant: now - 3 * 60 * 60 * 1000 },
      completions: { 'science-animals-episode-02': now - 3 * 60 * 60 * 1000 },
      daily: { date: guardDate(new Date(now)), listenSeconds: 18 * 60, listen: 15, chat: 8, cards: 1 },
    }),
    write(guardChatKey, [
      { id: 'demo-chat-1', question: '孙悟空为什么能大闹天宫？', answer: '孙悟空学会了七十二变和筋斗云，本领很大，又觉得天庭没有尊重自己，于是大闹天宫。', askedAt: now - 60 * 60 * 1000 },
      { id: 'demo-chat-elephant', question: '大象用鼻子也能打招呼吗？', answer: '可以呀，两头熟悉的大象会轻轻碰一碰鼻子。', askedAt: now - 3 * 60 * 60 * 1000 },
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

export const resetDemo = clearDemoData;
