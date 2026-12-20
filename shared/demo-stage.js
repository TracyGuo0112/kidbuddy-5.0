// 演示布景：把两端状态一步推到「已绑定 + VIP 在期 + 有使用记录」。
//
// 只写 localStorage，不碰业务对象：刷新后各页面按自己的正常启动流程读这些键，
// 所以布景出来的状态和手工点 6 步走出来的状态是同一条路径，不会出现"只在布景里生效"的分支。

import { commerceKey } from './commerce.js';
import { personalLibraryKey } from './personal-library-store.js';
import { companionKey, readCompanion } from './growth-ledger.js';
import { guardCameraKey, guardChatKey, guardUsageKey, guardDate } from './guard-activity.js';
import { beanEventPrefix } from './sound-bean.js';
import { cameraItems } from '../device/camera-art.js';
import { listeningDiaryKey } from './listening-diary.js';
import { signalSample, replySample } from './family-play.js';
import { familyMembersKey } from './family-members.js';
import { callLogKey } from './call-log.js';
import { voiceThreadKey } from './voice-thread.js';
import { deviceScheduleKey, parentScheduleKey } from './listening-schedule.js';
import { defaultFocusPlan, deviceFocusKey, parentFocusKey } from './focus-plan.js';
import { clearAccountData, clearDemoData, emptyFamilySetup, readFamilySetup, setupKey } from './demo-reset.js';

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

export function prepareShowcaseFamily() {
  const { profile } = readFamilySetup();
  return profile ? write(setupKey, { ...demoFamily, profile }) : stageDemo();
}

// Active VIP snapshots deliberately discard reminders. Seed them only on demo expiry.
export function demoReminders(now = Date.now()) {
  return [
    ['classics-under-sea', '海底两万里', '跟着潜艇潜入深海，猜猜黑暗里的鱼怎样找到同伴。'],
    ['science-magic-school-bus', '神奇校车', '搭校车钻进一滴水，和孩子一起追踪雨水的旅行。'],
  ].map(([albumId, title, benefit], index) => ({
    id: 'demo-' + albumId, albumId, title, benefit, createdAt: now - (2 - index) * 60000,
    origin: 'device', source: '设备点播', status: 'pending', readAt: null,
  }));
}

export function stageDemo(now = Date.now()) {
  clearAccountData();
  const schedule = { enabled: true, time: '20:30', albumId: 'stories-sleeping-beauty', content: '睡美人', days: [1, 2, 3, 4, 5], duration: 30 };
  const focus = { ...defaultFocusPlan(), enabled: false };
  const date = guardDate(now);
  const midnight = Date.parse(date + 'T00:00:00+08:00');
  const todayAt = minutesAgo => Math.max(midnight, now - minutesAgo * 60000);
  const progress = readCompanion();
  const discovery = (item, mode, minutesAgo) => {
    const { label, english, answers, cardId, albumId, albumTitle } = cameraItems[item];
    return { id: 'demo-camera-' + item, item, mode, at: todayAt(minutesAgo), label, english,
      answer: mode === 'word' ? english + '，' + label : answers['6-9'], cardId, albumId, albumTitle, photo: null };
  };
  const beanEvent = { id: 'demo-red-blue', recipe: 'red-blue', colors: ['red', 'blue'],
    at: todayAt(30), synced: true, listened: 0, syncedListened: 0 };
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
    write(guardUsageKey, { date, dailyLimit: 60, usedSeconds: 23 * 60 }),
    write(companionKey, { ...progress, points: 115, peakPoints: 115, highestStage: 3, bestFriendLocked: false,
      energy: 45, energyBeans: 45, energyEarnedTotal: 45, energySpentTotal: 0,
      lastActiveDate: date, decayAppliedDate: '', lastDecayNotice: null,
      cards: ['frog', 'thunder', 'dinosaur', 'apple'], cardUnlockedAt: { frog: todayAt(90), thunder: todayAt(60), dinosaur: todayAt(20), apple: todayAt(12) },
      cardSource: { frog: 'listen', thunder: 'chat', dinosaur: 'camera', apple: 'camera' },
      seedTravels: ['nezha', 'haxiaolang'], seedTravelCount: { nezha: 1, haxiaolang: 1 }, seedTravelUnlockedAt: { nezha: todayAt(35), haxiaolang: todayAt(25) }, seedTravelLastAt: { nezha: todayAt(35), haxiaolang: todayAt(25) },
      syncedSeedTravels: ['nezha', 'haxiaolang'], syncedSeedTravelCount: { nezha: 1, haxiaolang: 1 }, syncedSeedTravelUnlockedAt: { nezha: todayAt(35), haxiaolang: todayAt(25) }, syncedSeedTravelLastAt: { nezha: todayAt(35), haxiaolang: todayAt(25) },
      unlockedGuests: ['bobo', 'nezha', 'haxiaolang'], activeGuest: 'nezha', lastInteractionAt: todayAt(10),
      // Keep today's two exploration awards available for the live bottle and seed demos.
      energyLog: [
        { id: 'demo-log-1', at: todayAt(60), delta: 5, kind: 'chat', label: '和波波聊天', balance: 45 },
        { id: 'demo-log-2', at: todayAt(90), delta: 10, kind: 'listen', label: '听完故事', balance: 40 },
        { id: 'demo-log-3', at: todayAt(20) - day, delta: 10, kind: 'explore', label: '拍照识物', balance: 30 },
        { id: 'demo-log-4', at: todayAt(35) - day, delta: 10, kind: 'explore', label: '种子旅行探索', balance: 20 },
      ],
      redemptions: [],
      daily: { ...progress.daily, date, listenSeconds: 23 * 60, listenCount: 1, chatCount: 1, exploreCount: 0, feedCount: 0, passiveBond: 6, energyEarned: 15, cards: 4, cameraItems: ['dino', 'apple'] },
    }),
    write(beanEventPrefix + beanEvent.id, beanEvent),
    write(guardCameraKey, [discovery('apple', 'word', 12), discovery('dino', 'object', 20)]),
    write(guardChatKey, [
      { id: 'demo-chat-english', question: 'I like blue!', answer: 'Great job! You said blue! Now try, I love stories! 发音真清楚！接着试试“我爱听故事” I love stories！', askedAt: now - 40 * 60 * 1000, englishMode: true },
      { id: 'demo-chat-1', question: '孙悟空为什么能大闹天宫？', answer: '孙悟空学会了七十二变和筋斗云，本领很大，又觉得天庭没有尊重自己，于是大闹天宫。', askedAt: now - 60 * 60 * 1000, albumTitle: '西游记' },
      { id: 'demo-chat-elephant', question: '大象用鼻子也能打招呼吗？', answer: '可以呀，两头熟悉的大象会轻轻碰一碰鼻子。', askedAt: now - 3 * 60 * 60 * 1000 },
      { id: 'demo-chat-2', question: '为什么要多喝水？', answer: '喝水能让身体保持水分，运动出汗以后更要记得补水。', askedAt: now - 20 * 60 * 60 * 1000 },
    ]),
    write(familyMembersKey, ['爸爸', '奶奶']),
    write(callLogKey, { version: 1, entries: [
      { id: 'demo-call-dad', direction: 'in', name: '爸爸', duration: 78, missed: false, at: now - 52 * 60000 },
    ] }),
    write(voiceThreadKey, { version: 1, messages: [
      { id: 'demo-voice-dad', from: 'parent', sender: '爸爸', role: 'family', at: now - 48 * 60000, seconds: 8, played: true },
      { id: 'demo-voice-child-dad', from: 'child', sender: '', to: '爸爸', at: now - 44 * 60000, seconds: 6, played: true },
      { id: 'demo-voice-parent', from: 'parent', sender: '妈妈', role: 'family', at: now - 35 * 60000, seconds: signalSample.seconds, played: true, clipId: signalSample.clipId },
      { id: 'demo-voice-child', from: 'child', sender: '', to: '妈妈', at: now - 22 * 60000, seconds: replySample.seconds, played: false, clipId: replySample.clipId, secret: true },
      { id: 'demo-voice-friend', from: 'parent', sender: '乐乐', role: 'friend', at: now - 14 * 60000, seconds: 7, played: true },
      { id: 'demo-voice-child-friend', from: 'child', sender: '', to: '乐乐', at: now - 11 * 60000, seconds: 5, played: false },
    ] }),
    write(parentScheduleKey, schedule),
    write(deviceScheduleKey, schedule),
    write(parentFocusKey, focus),
    write(deviceFocusKey, focus),
  ];
  return ok.every(Boolean);
}

export function resetDemo() {
  clearDemoData();
  return write(setupKey, emptyFamilySetup());
}
