import { readCompanion, recordBeanSynthesis } from '../shared/growth-ledger.js';
import { beanAlbumEnabled, beanColors, beanRecipe, collectBean, noteBeanListening } from '../shared/sound-bean.js';
import { createBeanCamera } from './sound-bean-camera.js';

export function createBeanRound({ state, update, colorChanged, speak, speakSequence, stopSpeech, tone = () => {} }) {
  let model;
  let timer;
  let transientAudio;
  let storyAudio;
  let motionListener;
  let accounted = 0;
  const camera = createBeanCamera({
    onUpdate() {
      update();
    },
    onColor: colorChanged,
  });
  const volume = () => Math.max(0, Math.min(1, Number(state.device.volume) / 100 || 0));
  function stopSound() {
    if (transientAudio) {
      transientAudio.pause();
      transientAudio = null;
    }
  }
  function accountStory() {
    if (!storyAudio || !model?.award) return;
    const heard = Math.floor(storyAudio.currentTime);
    if (heard > accounted) {
      noteBeanListening(model.award.event.id, heard - accounted, state.device.network);
      accounted = heard;
    }
  }
  function stopStory() {
    if (!storyAudio) return;
    accountStory();
    storyAudio.onended = storyAudio.onpause = storyAudio.onplay = storyAudio.ontimeupdate = storyAudio.onerror = null;
    storyAudio.pause();
    storyAudio = null;
    accounted = 0;
  }
  function stopMotion() {
    if (motionListener) window.removeEventListener('devicemotion', motionListener);
    motionListener = null;
  }
  function stop() {
    clearTimeout(timer);
    stopMotion();
    camera.stop();
    stopSound();
    stopStory();
    stopSpeech();
    model = null;
  }
  function later(ms, callback) {
    clearTimeout(timer);
    const current = model;
    timer = setTimeout(() => {
      if (model === current && current) callback();
    }, ms);
  }
  function start() {
    stop();
    model = {
      phase: 'capture',
      palette: false,
      colors: [],
      photos: [],
      shakes: 0,
      drop: false,
      recipe: null,
      award: null,
      storyError: false,
    };
    if (state.camera.enabled) camera.start();
    speak(
      state.camera.enabled
        ? '把镜头对准喜欢的颜色，点中间抓进瓶子里吧！'
        : '相机现在休息啦。可以请爸爸妈妈打开拍照权限。',
    );
  }
  function startStory() {
    if (!model?.recipe) return;
    clearTimeout(timer);
    stopSpeech();
    stopSound();
    stopStory();
    model.phase = 'story';
    model.storyError = false;
    const audio = new Audio(model.recipe.audio);
    storyAudio = audio;
    audio.volume = volume();
    audio.onpause = audio.onplay = () => {
      if (storyAudio === audio) update();
    };
    audio.ontimeupdate = () => {
      if (storyAudio !== audio) return;
      if (Math.floor(audio.currentTime) - accounted >= 5) accountStory();
      update(false);
    };
    audio.onerror = () => {
      if (storyAudio === audio) {
        model.storyError = true;
        update();
      }
    };
    audio.onended = () => {
      if (storyAudio === audio) {
        accountStory();
        update();
      }
    };
    audio.play().catch(() => {
      if (storyAudio === audio) update();
    });
    update();
  }
  function replay() {
    if (!storyAudio || model.storyError) return startStory();
    if (!storyAudio.paused) {
      storyAudio.pause();
      accountStory();
    } else {
      if (storyAudio.ended) {
        accountStory();
        accounted = 0;
        storyAudio.currentTime = 0;
      }
      storyAudio.play().catch(() => {
        if (model) update();
      });
    }
  }
  function reveal() {
    clearTimeout(timer);
    stopMotion();
    camera.stop();
    stopSpeech();
    model.recipe = beanRecipe(model.colors[0], model.colors[1]);
    // Migrate historical repeats before this round becomes a stored event.
    readCompanion();
    model.award = collectBean(model.recipe, model.colors, model.photos, Boolean(state.device.network));
    Object.assign(model.award, recordBeanSynthesis({ fresh: model.award.fresh, recipeId: model.recipe.id }));
    model.photos = [];
    model.phase = 'reveal';
    const fx = new Audio('./assets/sound-beans/' + model.recipe.id + '-fx.m4a');
    transientAudio = fx;
    fx.volume = volume();
    fx.play().catch(() => {});
    update();
    later(2500, () => {
      model.phase = 'reward';
      update();
      const r = model.recipe;
      const energySay = model.award.energyDelta > 0 ? `还获得 ${model.award.energyDelta} 点能量！` : '';
      const praise =
        r.id === 'dark'
          ? '哇，黑漆漆的原来是夜晚的声音，去亮一点的地方还能抓到彩虹色哦！'
          : model.award.fresh
            ? '哇，调出了' + r.name + '！我把这个声音收进图鉴啦。'
            : '又调出了一颗' + r.name + '！';
      speakSequence([{ text: praise }, { text: energySay }, { text: '点下面听《' + r.story + '》吧！' }]);
    });
  }
  function shake() {
    if (model?.phase !== 'mix') return;
    model.shakes++;
    tone(390 + model.shakes * 120, 0.12, 'triangle', 0.16);
    navigator.vibrate?.(30);
    if (model.shakes >= 3) reveal();
    else update();
  }
  function mix() {
    camera.stop();
    model.phase = 'mix';
    model.drop = false;
    speak('摇一摇，或者点三下瓶子，把颜色混在一起！');
    let last = 0;
    motionListener = (e) => {
      const a = e.acceleration;
      if (a && Math.hypot(a.x || 0, a.y || 0, a.z || 0) > 13 && Date.now() - last > 270) {
        last = Date.now();
        shake();
      }
    };
    window.addEventListener('devicemotion', motionListener);
    update();
    later(3000, reveal);
  }
  function usePalette() {
    if (model?.phase !== 'capture' || model.drop) return;
    camera.stop();
    stopSpeech();
    model.palette = true;
    update();
  }
  function capture(swatch) {
    if (model?.phase !== 'capture' || model.drop || !state.camera.enabled) return;
    const color = model.palette ? swatch : camera.read();
    if (!Object.hasOwn(beanColors, color)) return;
    const image = !model.palette && beanAlbumEnabled() ? camera.photo() : null;
    model.colors.push(color);
    model.photos.push(image);
    model.drop = true;
    tone(1150, 0.055, 'triangle', 0.15);
    navigator.vibrate?.(17);
    if (color === 'dark') {
      reveal();
      return;
    }
    update();
    if (model.colors.length === 1) {
      const adjectives = { red: '红彤彤', blue: '蓝盈盈', white: '白花花', green: '绿油油', yellow: '金灿灿' };
      speak('抓到一团' + adjectives[color] + '的能量！再拍第二种颜色吧！');
      later(490, () => {
        model.drop = false;
        update();
      });
    } else later(520, mix);
  }
  function cameraPolicy() {
    if (model?.phase === 'capture' && !state.camera.enabled && (model.palette || camera.kind !== 'off')) {
      clearTimeout(timer);
      camera.stop();
      model.palette = false;
      model.photos = [];
      model.colors = [];
      model.drop = false;
      update();
    }
  }
  return {
    start,
    stop,
    restore(snapshot) {
      model = snapshot.model;
      if (model.phase === 'capture' && !model.palette && state.camera.enabled) camera.start();
    },
    endStory() {
      stopStory();
      model.phase = 'reward';
    },
    usePalette,
    capture,
    mix: shake,
    startStory,
    replay,
    cameraPolicy,
    camera,
    get model() {
      return model;
    },
    get audio() {
      return storyAudio;
    },
    selectRecipe(recipe, award) {
      stop();
      model = { phase: 'reward', recipe, award, colors: recipe.colors, photos: [] };
    },
    setVolume() {
      if (transientAudio) transientAudio.volume = volume();
      if (storyAudio) storyAudio.volume = volume();
    },
  };
}
