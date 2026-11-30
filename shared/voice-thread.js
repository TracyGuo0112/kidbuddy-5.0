// 家长与孩子之间的语音消息，家长端和设备端共用一份（同源 localStorage + 事件同步）。
export const voiceThreadKey = 'kidbuddy.voice-thread.v1';
const changeEvent = 'kidbuddy-voice-thread-change';
const maxMessages = 40;

const storage = () => {
  try { return globalThis.localStorage; } catch { return null; }
};

const identifier = () => `voice-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;

const normalize = (value) => {
  const messages = Array.isArray(value?.messages) ? value.messages : [];
  return {
    version: 1,
    messages: messages
      .filter((message) => message && typeof message.id === 'string' && (message.from === 'parent' || message.from === 'child') && Number.isFinite(message.at))
      .map((message) => ({
        id: message.id,
        from: message.from,
        sender: typeof message.sender === 'string' ? message.sender : '',
        ...(message.role === 'friend' || message.role === 'family' ? { role: message.role } : {}),
        ...(typeof message.to === 'string' && message.to.trim() ? { to: message.to.trim() } : {}),
        at: message.at,
        ...(typeof message.clipId === 'string' && /^[a-z0-9-]+$/i.test(message.clipId) ? { clipId: message.clipId } : {}),
        ...(message.secret === true ? { secret: true } : {}),
        seconds: Number.isFinite(message.seconds) ? Math.max(1, Math.min(60, message.seconds)) : 5,
        played: message.played === true,
      }))
      .sort((first, second) => first.at - second.at)
      .slice(-maxMessages),
  };
};

export function readVoiceThread(storageArea = storage()) {
  try { return normalize(JSON.parse(storageArea?.getItem(voiceThreadKey) || 'null')); }
  catch { return normalize(null); }
}

function writeVoiceThread(messages, storageArea = storage()) {
  const next = normalize({ messages });
  try { storageArea?.setItem(voiceThreadKey, JSON.stringify(next)); } catch { /* memory only */ }
  try {
    globalThis.window?.dispatchEvent?.(new CustomEvent(changeEvent, { detail: next }));
  } catch { /* older environments */ }
  return next;
}

export function appendVoiceMessage({ from, sender = '', role, to = '', seconds = 5, at = Date.now(), clipId, secret = false }, storageArea = storage()) {
  const thread = readVoiceThread(storageArea);
  const message = {
    id: identifier(),
    from: from === 'child' ? 'child' : 'parent',
    sender,
    ...(role === 'friend' || role === 'family' ? { role } : {}),
    ...(typeof to === 'string' && to.trim() ? { to: to.trim() } : {}),
    at,
    seconds,
    ...(clipId ? { clipId } : {}),
    ...(secret ? { secret: true } : {}),
    played: false,
  };
  return { thread: writeVoiceThread([...thread.messages, message], storageArea), message };
}

export function markVoicePlayed(id, storageArea = storage()) {
  const thread = readVoiceThread(storageArea);
  if (!thread.messages.some((message) => message.id === id && !message.played)) return thread;
  return writeVoiceThread(thread.messages.map((message) => (message.id === id ? { ...message, played: true } : message)), storageArea);
}

export function subscribeVoiceThread(callback) {
  const onStorage = (event) => {
    if (event.key !== voiceThreadKey && event.key !== null) return;
    callback(readVoiceThread());
  };
  const onLocal = () => callback(readVoiceThread());
  globalThis.window?.addEventListener?.('storage', onStorage);
  globalThis.window?.addEventListener?.(changeEvent, onLocal);
  return () => {
    globalThis.window?.removeEventListener?.('storage', onStorage);
    globalThis.window?.removeEventListener?.(changeEvent, onLocal);
  };
}
