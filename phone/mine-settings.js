import { playableAlbums, worldCollections } from './catalog.js';
import { voiceStories } from '../device/voice-stories.js';
import { durationOptions, normalizeSchedule } from '../shared/listening-schedule.js';
import { defaultFocusPlan, maxFocusSlots, normalizeFocusSlot } from '../shared/focus-plan.js';
import { familyMemberLimit, familyMembersKey, familyRoster, readFamilyMembers } from '../shared/family-members.js';
import { devicePreferencesKey, readDevicePreferences } from '../shared/device-preferences.js';
import { beanAlbumEnabled, enableBeanAlbum } from '../shared/sound-bean.js';
import { readNotifySettings, writeNotifySettings } from '../shared/notify-settings.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const checked = value => value ? 'checked' : '';
const recordedAlbums = playableAlbums.filter(album => album.episodes.some(episode => voiceStories[episode.id]?.src));
const errorBox = '<p class="form-error" role="alert" hidden></p>';
const submit = label => `<button type="submit" class="sheet-primary">${label}</button>`;
const daysOfWeek = days => `<div class="repeat-days">${[...'日一二三四五六'].map((day,i) =>
  `<label><input name="days" value="${i}" type="checkbox" ${checked(days.includes(i))}>周${day}</label>`).join('')}</div>`;
const option = (value, label, selected) => `<option value="${esc(value)}" ${value === selected ? 'selected' : ''}>${esc(label)}</option>`;
const selectedDays = root => [...root.querySelectorAll('[name=days]:checked')].map(input => Number(input.value));

function bedtimeForm(session) {
  const current = normalizeSchedule(session.schedule);
  const selected = current?.albumId || 'stories-sleeping-beauty';
  const legacy = current && !recordedAlbums.some(album => album.id === selected);
  const duration = current?.duration || 15;
  return `<form id="bedtime-form">
    <label class="settings-enabled">开启晚安仪式<input type="checkbox" name="enabled" ${checked(current?.enabled !== false)}></label>
    <label class="settings-field">开始时间<input required type="time" name="time" value="${current?.time || '20:30'}"></label>
    <label class="settings-field">播放时长上限<select name="duration">${[...new Set([...durationOptions,duration])].sort((a,b)=>a-b).map(n => option(n,n+' 分钟',duration)).join('')}</select></label>
    <label class="settings-field">睡前专辑<select name="album">${legacy ? option(selected,(current.content || selected)+'（暂无录音）',selected) : ''}${recordedAlbums.map(album=>option(album.id,album.title,selected)).join('')}</select></label>
    <p>故事播完会自动停止，最长播放到设定时长。</p>
    <fieldset><legend>重复星期</legend>${daysOfWeek(current?.days ?? [0,1,2,3,4,5,6])}</fieldset>
    ${errorBox}${submit('保存晚安安排')}</form>`;
}

function slotFields(slot) {
  return `<fieldset data-focus-slot><legend>禁用时段</legend>
    <label>开始 <input required type="time" name="start" value="${esc(slot.start)}"></label>
    <label>结束 <input required type="time" name="end" value="${esc(slot.end)}"></label>
    ${daysOfWeek(slot.days)}<button type="button" data-remove-slot>删除时段</button></fieldset>`;
}

function focusForm(session) {
  const plan = session.focusPlan ?? { ...defaultFocusPlan(), enabled: false };
  return `<form id="focus-form">
    <label class="settings-enabled">立即开启上课禁用<input type="checkbox" role="switch" name="immediate" ${checked(session.manualDisabled)}></label>
    <label class="settings-enabled">作息时段自动禁用<input type="checkbox" role="switch" name="enabled" ${checked(plan.enabled)}></label>
    <div id="focus-slots">${plan.slots.map(slotFields).join('')}</div>
    <button type="button" data-add-slot ${plan.slots.length >= maxFocusSlots ? 'disabled' : ''}>添加时段</button>
    ${errorBox}${submit('保存作息时段')}</form>`;
}

function limitForm(session) {
  const used = session.usedTodayMinutes || 0;
  return `<form id="limit-form"><p>今日已用 ${used} 分钟</p><fieldset><legend>每日使用上限</legend>
    ${[null,30,45,60,90].map(n => `<label><input required type="radio" name="limit" value="${n ?? ''}" ${checked((session.dailyLimit ?? null) === n)}>${n ? n+' 分钟' : '不限'}</label>`).join('')}
    </fieldset>${submit('保存时长上限')}</form>`;
}

function familyForm(session) {
  const role = session.familyRole || '家长';
  const roster = familyRoster(role, readFamilyMembers());
  return `<form id="family-members-form"><ul class="family-members">${roster.map((name,i) =>
    `<li>${esc(name)} ${i ? `<button type="button" data-remove-member="${esc(name)}" aria-label="删除${esc(name)}">删除</button>` : '<small>主联系人</small>'}</li>`).join('')}</ul>
    <label class="settings-field">成员名称<input required name="member" autocomplete="off"></label>
    ${errorBox}${submit('添加成员')}<p>家庭通讯录共可保存 ${familyMemberLimit} 人。</p></form>`;
}

function preferencesForm() {
  const prefs = readDevicePreferences();
  return `<form id="preferences-form">
    <label class="settings-enabled">来电自动接听<input type="checkbox" name="autoAnswer" ${checked(prefs.autoAnswer)}></label>
    <label class="settings-enabled">投播自动开始播放<input type="checkbox" name="autoPlay" ${checked(prefs.autoPlay)}></label>
    ${errorBox}${submit('保存偏好')}</form>`;
}

function privacyForm(session) {
  const camera = session.cameraEnabled !== false;
  return `<form id="privacy-form">
    <label class="settings-enabled">允许设备拍照<input type="checkbox" name="camera" ${checked(camera)}></label>
    <label class="settings-enabled">视角相册留存<input type="checkbox" name="beanAlbum" ${checked(beanAlbumEnabled())} ${camera ? '' : 'disabled'}></label>
    <p>仅在本机保存开启后拍下的孩子视角缩略图。</p>
    <small data-camera-hint ${camera ? 'hidden' : ''}>开启拍照权限后生效</small>${errorBox}${submit('保存隐私设置')}</form>`;
}

function whitelistForm({ whitelist }) {
  return `<form id="whitelist-form">
    <label class="settings-enabled">开启内容白名单<input type="checkbox" name="enabled" ${checked(whitelist?.enabled)}></label>
    <fieldset><legend>允许收听的分类</legend><div class="repeat-days">${worldCollections.map(({ id, title }) =>
      `<label><input type="checkbox" name="category" value="${id}" ${checked(whitelist?.categories.includes(id))}>${title}</label>`).join('')}</div></fieldset>
    ${errorBox}${submit('保存内容白名单')}</form>`;
}

export function createMineSettings({ getSession, openSheet, closeSheet, send, refresh }) {
  const sheet = document.getElementById('mine-sheet');
  const panels = {
    bedtime: ['晚安仪式', bedtimeForm], focus: ['上课禁用', focusForm],
    privacy: ['隐私与拍照权限', privacyForm],
    whitelist: ['内容白名单', whitelistForm],
    limit: ['每日使用时长', limitForm], family: ['家庭通讯录', familyForm], preferences: ['设备偏好', preferencesForm],
  };
  function open(panel) {
    const session = getSession();
    if (!session.bound) return;
    if (panel === 'ai') return send('ai', session.aiEnabled === false);
    if (panel === 'proactive') return send('proactive', session.proactiveEnabled === false);
    if (panel === 'vipReminders') {
      writeNotifySettings({ remindersEnabled: !readNotifySettings().remindersEnabled });
      return;
    }
    const entry = panels[panel === 'camera' ? 'privacy' : panel];
    if (entry) openSheet(entry[0], entry[1](session));
  }
  function error(form, text) {
    const node = form.querySelector('.form-error');
    node.textContent = text;
    node.hidden = false;
  }
  function saveMembers(form, members) {
    try { localStorage.setItem(familyMembersKey, JSON.stringify(members)); }
    catch { return error(form, '无法保存通讯录，请重试'); }
    open('family');
    sheet.querySelector('[name=member]')?.focus();
    refresh();
  }
  sheet.addEventListener('change', event => {
    if (getSession().bound && event.target.matches('#focus-form [name=immediate]')) send('focus', event.target.checked);
    if (event.target.matches('#privacy-form [name=camera]')) {
      event.target.form.elements.beanAlbum.disabled = !event.target.checked;
      event.target.form.querySelector('[data-camera-hint]').hidden = event.target.checked;
    }
  });
  sheet.addEventListener('click', event => {
    if (!getSession().bound) return;
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-remove-member')) {
      saveMembers(button.form, readFamilyMembers().filter(name => name !== button.dataset.removeMember));
    }
    if (button.matches('[data-add-slot],[data-remove-slot]')) {
      const slots = sheet.querySelector('#focus-slots');
      if (button.hasAttribute('data-remove-slot')) button.closest('[data-focus-slot]').remove();
      else if (slots.childElementCount < maxFocusSlots) slots.insertAdjacentHTML('beforeend', slotFields({ start: '08:00', end: '09:00', days: [1,2,3,4,5] }));
      sheet.querySelector('[data-add-slot]').disabled = slots.childElementCount >= maxFocusSlots;
    }
  });
  sheet.addEventListener('submit', event => {
    const form = event.target;
    if (!form.matches('#bedtime-form,#focus-form,#limit-form,#family-members-form,#preferences-form,#privacy-form,#whitelist-form')) return;
    event.preventDefault();
    const session = getSession();
    if (!session.bound) return closeSheet();
    const values = new FormData(form);
    switch (form.id) {
      case 'whitelist-form': {
        const enabled = values.has('enabled');
        const categories = values.getAll('category');
        if (enabled && !categories.length) return error(form, '开启白名单时，请至少选择一个分类');
        send('whitelist', { enabled, categories });
        break;
      }
      case 'privacy-form': {
        const camera = values.has('camera');
        if (!enableBeanAlbum(camera && values.has('beanAlbum'))) return error(form, '无法保存视角相册设置，请重试');
        if (camera !== (session.cameraEnabled !== false)) send('camera', camera);
        break;
      }
      case 'bedtime-form': {
        const album = recordedAlbums.find(item => item.id === values.get('album'));
        if (!album && values.has('enabled')) return error(form, '请先换选一本有录音的睡前专辑');
        const schedule = normalizeSchedule({ time: values.get('time'), days: selectedDays(form), duration: Number(values.get('duration')),
          albumId: album?.id ?? session.schedule?.albumId, content: album?.title ?? session.schedule?.content, enabled: values.has('enabled') });
        if (!schedule) return error(form, '请选择至少一个重复星期和有效的播放时间');
        send('schedule', schedule);
        break;
      }
      case 'focus-form': {
        const slots = [...form.querySelectorAll('[data-focus-slot]')].map(row => normalizeFocusSlot({
          start: row.querySelector('[name=start]').value, end: row.querySelector('[name=end]').value, days: selectedDays(row),
        }));
        if (slots.includes(null)) return error(form, '每段作息需至少选择一天，且结束时间须晚于开始时间');
        if (values.has('enabled') && !slots.length) return error(form, '请先添加一个禁用时段');
        send('focusPlan', { enabled: values.has('enabled'), slots });
        break;
      }
      case 'limit-form':
        send('dailyLimit', values.get('limit') ? Number(values.get('limit')) : null);
        break;
      case 'family-members-form': {
        const name = String(values.get('member') || '').trim();
        const members = readFamilyMembers();
        const roster = familyRoster(session.familyRole || '家长', members);
        if (!name) return error(form, '请输入成员名称');
        if (roster.includes(name)) return error(form, '该成员已在通讯录中');
        if (roster.length >= familyMemberLimit) return error(form, '家庭通讯录最多可保存 8 人');
        return saveMembers(form, [...members, name]);
      }
      case 'preferences-form':
        try { localStorage.setItem(devicePreferencesKey, JSON.stringify({ autoAnswer: values.has('autoAnswer'), autoPlay: values.has('autoPlay') })); }
        catch { return error(form, '无法保存设备偏好，请重试'); }
        refresh();
        break;
    }
    closeSheet();
  });
  return { open };
}
