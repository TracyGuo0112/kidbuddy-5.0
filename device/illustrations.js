const safeId = (value, fallback) => String(value).replace(/[^a-zA-Z0-9_-]/g, '') || fallback;

export const flowerShell = () => `
  <svg viewBox="0 0 640 640" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="shell-gold" cx=".36" cy=".27" r=".76">
        <stop stop-color="color-mix(in srgb, var(--shell-color, #ffdc25) 60%, white)"/>
        <stop offset=".3" stop-color="var(--shell-color, #ffdc25)"/>
        <stop offset=".76" stop-color="var(--shell-color, #ffdc25)"/>
        <stop offset=".94" stop-color="color-mix(in srgb, var(--shell-color, #ffdc25) 92%, #b07800)"/>
        <stop offset="1" stop-color="color-mix(in srgb, var(--shell-color, #ffdc25) 82%, #7b4d00)"/>
      </radialGradient>
      <radialGradient id="shell-soft-rim" cx=".5" cy=".5" r=".5">
        <stop offset=".83" stop-color="#fffad1" stop-opacity="0"/>
        <stop offset=".95" stop-color="#fffad1" stop-opacity=".04"/>
        <stop offset=".985" stop-color="#fffad1" stop-opacity=".34"/>
        <stop offset="1" stop-color="#d6a51a" stop-opacity=".12"/>
      </radialGradient>
      <linearGradient id="shell-edge" x1="0" y1="0" x2=".8" y2="1">
        <stop stop-color="#fff5ae"/><stop offset=".42" stop-color="#e8b61c"/><stop offset="1" stop-color="#be870b"/>
      </linearGradient>
      <filter id="shell-soften"><feGaussianBlur stdDeviation="7"/></filter>
    </defs>
    <circle cx="320" cy="320" r="285" fill="url(#shell-gold)" stroke="url(#shell-edge)" stroke-width="2"/>
    <circle cx="320" cy="320" r="283" fill="url(#shell-soft-rim)"/>
    <path d="M68 278 A259 259 0 0 1 380 67" fill="none" stroke="#fffbd6" stroke-width="11" stroke-linecap="round" opacity=".37" filter="url(#shell-soften)"/>
    <path d="M115 482 A257 257 0 0 0 532 462" fill="none" stroke="#d9980a" stroke-width="7" stroke-linecap="round" opacity=".16" filter="url(#shell-soften)"/>
  </svg>`;

export const mascot = ({ mood = 'happy', id = 'mascot' } = {}) => {
  const uid = safeId(id, 'audio-emblem');
  const active = ['listening', 'speaking'].includes(mood);
  const heights = active ? [38, 72, 102, 72, 38] : [30, 58, 86, 58, 30];
  return `<svg viewBox="0 0 300 250" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" class="audio-emblem" data-mood="${safeId(mood, 'idle')}">
    <defs>
      <linearGradient id="${uid}-disc" x1="0" y1="0" x2=".75" y2="1">
        <stop stop-color="#fff2a3"/><stop offset=".45" stop-color="var(--accent-color, #ffdf22)"/><stop offset="1" stop-color="#f2b71b"/>
      </linearGradient>
    </defs>
    <circle cx="150" cy="125" r="105" fill="none" stroke="var(--accent-color, #ffdf22)" stroke-width="2" opacity=".16"/>
    <circle cx="150" cy="125" r="92" fill="var(--accent-color, #ffdf22)" opacity=".08"/>
    <circle cx="150" cy="125" r="78" fill="url(#${uid}-disc)"/>
    <g fill="#3d3216">${heights.map((height, index) => `<rect x="${103 + index * 20}" y="${125 - height / 2}" width="14" height="${height}" rx="7"/>`).join('')}</g>
  </svg>`;
};

const icons = {
  globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.5" ry="9.5"/><path d="M3 12h18M5 6.5c4 2 10 2 14 0M5 17.5c4-2 10-2 14 0"/>',
  english: '<path d="m3 18 5-13 5 13M5 13h6M16 5v13h5"/><path d="M16 5h3a3 3 0 0 1 0 6h-3m0 0h3a3.5 3.5 0 0 1 0 7"/>',
  book: '<path d="M12 6.5C8.8 3.8 5.5 4 2.5 5v14c3-1 6.3-1 9.5 1.5 3.2-2.5 6.5-2.5 9.5-1.5V5c-3-1-6.3-1.2-9.5 1.5Z"/><path d="M12 6.5v14"/>',
  music: '<path d="M9 17V5l11-2v12M9 8l11-2"/><ellipse cx="5.8" cy="18" rx="3.2" ry="2.8" fill="currentColor" stroke="none"/><ellipse cx="16.8" cy="16" rx="3.2" ry="2.8" fill="currentColor" stroke="none"/>',
  mic: '<rect x="8" y="2" width="8" height="13" rx="4"/><path d="M4.5 10.5v1a7.5 7.5 0 0 0 15 0v-1M12 19v3M8 22h8"/>',
  camera: '<path d="M8 6l1.5-2h5L16 6h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3Z"/><circle cx="12" cy="13" r="4"/>',
  hangup: '<path d="M3 16 1.8 12.5a1.8 1.8 0 0 1 .5-1.8c5.4-4.6 14-4.6 19.4 0a1.8 1.8 0 0 1 .5 1.8L21 16a1 1 0 0 1-1.3.6l-4-1.4a1 1 0 0 1-.7-1v-2.4a13 13 0 0 0-6 0v2.4a1 1 0 0 1-.7 1l-4 1.4A1 1 0 0 1 3 16Z" fill="currentColor" stroke="none"/>',
  play: '<path d="m8 4 12 8-12 8Z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="4.6"/>',
  playlist: '<path d="M4 5h16M10 12h10M4 19h16"/><path d="m3 9 4 3-4 3Z" fill="currentColor" stroke="none"/>',
  'play-in-order': '<path d="M4 5h12M4 11h12M4 17h7M20 4v16m-3-3 3 3 3-3"/>',
  'repeat-one': '<path d="M5 7h13l-3-3m3 3-3 3M19 17H6l3 3m-3-3 3-3M4 14V9a2 2 0 0 1 2-2m14 3v5a2 2 0 0 1-2 2"/><path d="m10 11 2-1v5"/>',
  previous: '<path d="M6 5v14M18 5 8 12l10 7Z" fill="currentColor"/>',
  next: '<path d="M18 5v14M6 5l10 7-10 7Z" fill="currentColor"/>',
  home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2Z"/>',
  back: '<path d="m14.5 5-7 7 7 7"/>',
  return: '<path d="m10 5-6 6 6 6M4 11h10a6 6 0 0 1 6 6v2"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  history: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
};

export const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${icons[name] || icons.arrow}</svg>`;
