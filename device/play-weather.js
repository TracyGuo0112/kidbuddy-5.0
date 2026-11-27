import { createWeatherEnvironment } from './weather-environment.js';

const flakes = Array.from({ length: 10 }, (_, i) => `<i style="--i:${i}"></i>`).join('');
const raincoat = '<img src="./assets/weather/raincoat.webp" alt="穿雨衣的波波">';

const sceneCostumeOverlay = {
  birthday: `<svg class="weather-costume weather-costume-birthday" viewBox="0 0 240 240" aria-hidden="true">
    <g transform="rotate(-8 120 56)">
      <polygon points="120,16 86,74 154,74" fill="#ff7aa8" stroke="#fff3c4" stroke-width="4" stroke-linejoin="round"/>
      <path d="M97 56 L143 56 M106 39 L134 39" stroke="#ffe14d" stroke-width="5" stroke-linecap="round"/>
      <circle cx="120" cy="14" r="9" fill="#ffe14d" stroke="#fff" stroke-width="2.5"/>
      <circle cx="104" cy="64" r="4" fill="#8ce8ff"/><circle cx="132" cy="64" r="4" fill="#a8f58c"/>
    </g>
  </svg>`,
  sunny: `<svg class="weather-costume weather-costume-sunny" viewBox="0 0 240 240" aria-hidden="true">
    <g stroke="#2a2214" stroke-width="4" stroke-linejoin="round">
      <rect x="66" y="102" width="46" height="28" rx="12" fill="#232933" fill-opacity=".86"/>
      <rect x="128" y="102" width="46" height="28" rx="12" fill="#232933" fill-opacity=".86"/>
      <path d="M112 114 Q120 109 128 114" fill="none" stroke="#ffdf22" stroke-width="4.5"/>
      <path d="M74 110 L86 110 M136 110 L148 110" stroke="#ffffff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
    </g>
  </svg>`,
  cloudy: `<svg class="weather-costume weather-costume-cloudy" viewBox="0 0 240 240" aria-hidden="true">
    <g transform="rotate(-6 120 56)">
      <path d="M74 68 Q68 50 86 44 Q94 26 118 28 Q138 24 148 42 Q168 46 164 68 Z" fill="#cfdbe6" stroke="#6c7d91" stroke-width="4" stroke-linejoin="round"/>
      <path d="M76 66 Q120 74 162 66" fill="none" stroke="#8ea1b5" stroke-width="4" stroke-linecap="round"/>
    </g>
    <path d="M84 180 Q120 194 156 180 L142 204 Q120 212 98 204 Z" fill="#8fa7bf" stroke="#dce6f0" stroke-width="3" stroke-linejoin="round"/>
  </svg>`,
  snow: `<svg class="weather-costume weather-costume-snow" viewBox="0 0 240 240" aria-hidden="true">
    <path d="M72 68 Q120 20 168 68 Z" fill="#4f95d9" stroke="#e9f5ff" stroke-width="4" stroke-linejoin="round"/>
    <rect x="66" y="62" width="108" height="18" rx="9" fill="#eef7ff" stroke="#7cb6eb" stroke-width="3"/>
    <circle cx="120" cy="26" r="10" fill="#ffffff" stroke="#7cb6eb" stroke-width="3"/>
    <path d="M74 176 Q120 194 166 176 Q168 192 156 196 Q120 208 84 196 Q72 192 74 176 Z" fill="#e85858" stroke="#fff0f0" stroke-width="3"/>
    <rect x="136" y="184" width="18" height="32" rx="7" fill="#d94444" stroke="#fff0f0" stroke-width="2.5"/>
  </svg>`,
};

// 仅负责主屏「个人生日 / 当天天气」视觉换装与轻量氛围，不弹额外联动气泡、不跳转二级故事页。
export function createWeatherPlay({ state, render }) {
  const environment = createWeatherEnvironment(state.device);

  function currentScene() {
    if (!state.device.powered || !state.device.activated || state.mode !== 'home') return 'normal';
    return environment.current().scene;
  }

  return {
    setPreview(scene) {
      environment.setPreview(scene);
      render();
    },
    previewValue: environment.previewValue,
    homeTag() {
      const scene = currentScene();
      return scene === 'normal' ? '' : scene;
    },
    homeFace() {
      const scene = currentScene();
      if (scene === 'rain') return raincoat;
      return '';
    },
    homeCostume() {
      const scene = currentScene();
      return sceneCostumeOverlay[scene] || '';
    },
    homeAtmosphere() {
      const scene = currentScene();
      if (scene === 'rain' || scene === 'snow') {
        return `<div class="weather-home-art pm-${scene}" aria-hidden="true"><div class="pm-fall">${flakes}</div></div>`;
      }
      if (scene === 'birthday') {
        return '<div class="weather-home-art pm-birthday" aria-hidden="true"><span>🎂</span></div>';
      }
      if (scene === 'sunny') {
        return '<div class="weather-home-art pm-sunny" aria-hidden="true"><span>☀️</span></div>';
      }
      if (scene === 'cloudy') {
        return '<div class="weather-home-art pm-cloudy" aria-hidden="true"><span>☁️</span></div>';
      }
      return '';
    },
  };
}
