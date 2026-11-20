import { describeSchedule } from '../shared/listening-schedule.js';

const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const daysText = (days = []) => {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  if (sorted.length === 7) return '每天';
  if (sorted.length === 5 && sorted.every((day) => day >= 1 && day <= 5)) return '工作日';
  return sorted.map((day) => WEEK[day]).join('、');
};

export function renderStudy({ schedule, scheduleLabel, list, albumTitle }) {
  const items = list?.items || [];
  const done = items.filter((item) => item.doneAt).length;
  const scheduleState = schedule ? schedule.enabled ? '已开启' : '已关闭' : '未设置';
  const scheduleBody = schedule
    ? `<p class="study-text">${escape(schedule.enabled ? scheduleLabel : describeSchedule(schedule))}</p>
       <p class="study-meta">${daysText(schedule.days)} · ${schedule.duration} 分钟</p>`
    : `<p class="study-text">还没有设置熏听</p>
       <p class="study-meta">请爸爸妈妈在 App 里选好时间和内容，到点会自动播放。</p>`;
  const listBody = items.length
    ? `<ul class="study-items">${items.map((item, index) => `
        <li><button class="study-item${item.doneAt ? ' is-done' : ''}" type="button" data-action="study-play" data-album="${escape(item.albumId)}" aria-label="${item.doneAt ? '重听' : '学习'}${escape(albumTitle(item.albumId))}">
          <span class="study-index" aria-hidden="true">${item.doneAt ? '✓' : index + 1}</span>
          <span class="study-item-title">${escape(albumTitle(item.albumId))}</span>
          <span class="study-play" aria-hidden="true">${item.doneAt ? '重听' : '开始'}</span>
        </button></li>`).join('')}</ul>
      ${done < items.length ? '<button class="study-start" type="button" data-action="study-start" aria-label="开始学下一项">开始学</button>' : '<p class="study-meta study-finish">今天的清单都学完啦</p>'}`
    : `<p class="study-empty">还没有学习清单。<br>请爸爸妈妈在 App 的资源页挑选内容。</p>`;
  return `<section class="study-page" aria-label="陪你学">
    <h3 class="device-title page-title">陪你学</h3>
    <div class="study-card">
      <div class="study-card-head"><b>熏听计划</b><span>${scheduleState}</span></div>
      ${scheduleBody}
    </div>
    <div class="study-card">
      <div class="study-card-head"><b>学习清单</b><span>${items.length ? `${done}/${items.length}` : '空的'}</span></div>
      ${listBody}
    </div>
  </section>`;
}
