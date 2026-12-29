(function () {
  "use strict";

  const cover = document.getElementById("cover");
  const coverBackgroundImage = document.getElementById("coverBackgroundImage");
  const storybook = document.getElementById("storybook");
  const openBookButton = document.getElementById("openBook");
  const blackCurtain = document.getElementById("blackCurtain");
  const chapterElements = Array.from(document.querySelectorAll(".chapter"));
  const chapterTabs = Array.from(document.querySelectorAll(".chapter-tab"));
  const chapterDots = Array.from(document.querySelectorAll("#chapterDots span"));
  const prevButton = document.getElementById("prevChapter");
  const nextButton = document.getElementById("nextChapter");
  const chapterCounter = document.getElementById("chapterCounter");
  const brandHome = document.getElementById("brandHome");
  const soundToggle = document.getElementById("soundToggle");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const state = {
    opened: false,
    opening: false,
    switching: false,
    activeChapter: 0,
    soundOn: true
  };
  const preloadState = {
    coverActionDue: false,
    chapterOneReady: false,
    started: false,
    enabled: false
  };

  const sequenceConfigs = {
    1: {
      duration: 8.4,
      cuts: [0, 2.7, 5.3],
      captions: ["课间，他悄悄戳了戳她的脸", "她转过身，双手轻轻捧住他的脸", "近一点，再近一点——目光撞在一起"],
      frame: document.getElementById("frame1"),
      layers: Array.from(document.querySelectorAll("#frame1 .scene-layer")),
      caption: document.getElementById("caption1"),
      progress: document.getElementById("progress1")
    },
    2: {
      duration: 9.6,
      cuts: [0, 3.1, 6.1],
      captions: ["", "", ""],
      frame: document.getElementById("frame2"),
      layers: Array.from(document.querySelectorAll("#frame2 .scene-layer")),
      caption: document.getElementById("caption2"),
      progress: document.getElementById("progress2")
    },
    3: {
      duration: 9.4,
      cuts: [0, 2.35, 4.7, 7.05],
      captions: ["街角小摊 · 一份热气腾腾的炒面", "红汤翻滚 · 把喜欢都涮进火锅里", "烛光西餐 · 今天也认真浪漫一次", "家常炒菜 · 最踏实的烟火气"],
      frame: document.getElementById("frame3"),
      layers: Array.from(document.querySelectorAll("#frame3 .scene-layer")),
      caption: document.getElementById("caption3"),
      progress: document.getElementById("progress3")
    },
    4: {
      duration: 9.3,
      cuts: [0, 3.1, 6.2],
      captions: ["海边 · 十指相扣，慢慢走", "成都 · 竹林里遇见圆滚滚的大熊猫", "西安 · 在钟楼下定格一张两个人的照片"],
      frame: document.getElementById("frame4"),
      layers: Array.from(document.querySelectorAll("#frame4 .scene-layer")),
      caption: document.getElementById("caption4"),
      progress: document.getElementById("progress4")
    }
  };

  let captionTimer = 0;
  const maxPreviewChapter = 2;

  class SequenceStage {
    constructor(id, config) {
      this.id = id;
      this.config = config;
      this.active = false;
      this.raf = 0;
      this.startedAt = 0;
      this.elapsed = 0;
      this.step = -1;
      this.loop = this.loop.bind(this);
    }

    setCaption(index, force) {
      if (index === this.step && !force) return;
      this.step = index;
      window.clearTimeout(captionTimer);
      this.config.caption.classList.add("is-changing");
      captionTimer = window.setTimeout(() => {
        this.config.caption.textContent = this.config.captions[index];
        this.config.caption.classList.remove("is-changing");
      }, reducedMotion.matches ? 1 : 95);
      this.config.layers.forEach((layer, layerIndex) => {
        layer.classList.toggle("is-active", layerIndex === index);
      });
      if (this.id === 3 && force !== "initial") {
        this.config.frame.classList.remove("is-flashing");
        void this.config.frame.offsetWidth;
        this.config.frame.classList.add("is-flashing");
        window.setTimeout(() => this.config.frame.classList.remove("is-flashing"), 1200);
      }
    }

    start() {
      if (this.active) return;
      this.active = true;
      this.startedAt = performance.now();
      this.elapsed = 0;
      this.step = -1;
      this.setCaption(0, "initial");
      this.updateProgress(0);
      this.raf = requestAnimationFrame(this.loop);
    }

    stop() {
      this.active = false;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }

    replay() {
      this.stop();
      this.start();
    }

    loop(now) {
      if (!this.active) return;
      this.elapsed = (now - this.startedAt) / 1000;
      const local = this.elapsed % this.config.duration;
      let index = 0;
      for (let i = 0; i < this.config.cuts.length; i += 1) {
        if (local >= this.config.cuts[i]) index = i;
      }
      this.setCaption(index);
      this.updateProgress(local / this.config.duration);
      this.raf = requestAnimationFrame(this.loop);
    }

    updateProgress(value) {
      this.config.progress.style.transform = "scaleX(" + Math.max(0, Math.min(1, value)).toFixed(4) + ")";
    }
  }

  const stages = {};
  Object.keys(sequenceConfigs).forEach((id) => {
    stages[id] = new SequenceStage(Number(id), sequenceConfigs[id]);
  });

  function playTone(kind) {
    if (!state.soundOn) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    let audio;
    try {
      audio = new AudioContextClass();
    } catch (error) {
      return;
    }
    const now = audio.currentTime;
    const master = audio.createGain();
    master.connect(audio.destination);

    function oscillator(frequency, start, duration, volume, wave) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = wave || "sine";
      osc.frequency.setValueAtTime(frequency, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(volume, now + start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.03);
    }

    if (kind === "flip") {
      const length = Math.floor(audio.sampleRate * 0.62);
      const buffer = audio.createBuffer(1, length, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / length) * Math.PI) * 0.34;
      }
      const source = audio.createBufferSource();
      const filter = audio.createBiquadFilter();
      const gain = audio.createGain();
      source.buffer = buffer;
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(1500, now + 0.46);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start(now);
      oscillator(392, 0.42, 0.32, 0.04);
    } else if (kind === "step") {
      oscillator(196, 0, 0.055, 0.024, "triangle");
      oscillator(262, 0.025, 0.06, 0.017, "triangle");
    } else if (kind === "chapter") {
      oscillator(523.25, 0, 0.12, 0.026);
      oscillator(659.25, 0.04, 0.14, 0.02);
    } else {
      oscillator(660, 0, 0.06, 0.018);
    }
    window.setTimeout(() => audio.close().catch(() => {}), kind === "flip" ? 900 : 430);
  }

  /* Chapter five interaction */
  const finalVisual = document.getElementById("finalVisual");
  const groomSprite = document.getElementById("groomSprite");
  const loveNote = document.getElementById("loveNote");
  const finalLove = document.getElementById("finalLove");
  const walkControls = document.getElementById("walkControls");
  const walkHint = document.getElementById("walkHint");
  const walkLeft = document.getElementById("walkLeft");
  const walkRight = document.getElementById("walkRight");
  const progress5 = document.getElementById("progress5");
  const finalCanvasLabel = "婚礼互动画面：用左右按钮控制穿西装、拿着手捧花的Q版男生行走，进入教堂后他走向穿婚纱的女生，随后单膝跪地，一手拿捧花，一手拿钻戒。";
  let finalTimers = [];
  const finalState = { mode: "walk", x: 50, direction: 1, busy: false, finalSent: false };

  function later(callback, delay) {
    const timer = window.setTimeout(callback, reducedMotion.matches ? Math.min(delay, 180) : delay);
    finalTimers.push(timer);
    return timer;
  }

  function setFinalProgress(value) {
    progress5.style.transform = "scaleX(" + Math.max(0, Math.min(1, value)).toFixed(4) + ")";
  }

  function setGroomX(value) {
    groomSprite.style.setProperty("--groom-x", value + "%");
  }

  function clearFinalTimers() {
    finalTimers.forEach((timer) => window.clearTimeout(timer));
    finalTimers = [];
  }

  function resetChapterFive() {
    clearFinalTimers();
    finalState.mode = "walk";
    finalState.x = 50;
    finalState.direction = 1;
    finalState.busy = false;
    finalState.finalSent = false;
    finalVisual.dataset.mode = "walk";
    groomSprite.classList.remove("is-hidden");
    setGroomX(50);
    loveNote.hidden = true;
    finalLove.hidden = true;
    walkControls.classList.remove("is-hidden");
    walkHint.textContent = "左右箭头控制方向";
    setFinalProgress(0.09);
    document.getElementById("frame5").setAttribute("aria-label", finalCanvasLabel);
  }

  function setFinalMode(mode) {
    finalState.mode = mode;
    finalVisual.dataset.mode = mode;
  }

  function enterChurch() {
    if (finalState.mode === "church" || finalState.mode === "final") return;
    setFinalMode("church");
    loveNote.hidden = true;
    walkControls.classList.add("is-hidden");
    groomSprite.classList.remove("is-hidden");
    finalState.x = -18;
    setGroomX(-18);
    setFinalProgress(0.58);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        finalState.x = 38;
        setGroomX(38);
        setFinalProgress(0.78);
      });
    });
    later(() => {
      groomSprite.classList.add("is-hidden");
      setFinalProgress(0.9);
    }, 2300);
    later(enterFinal, 2950);
  }

  function enterFinal() {
    if (finalState.finalSent) return;
    finalState.finalSent = true;
    clearFinalTimers();
    setFinalMode("final");
    groomSprite.classList.add("is-hidden");
    finalLove.hidden = false;
    walkControls.classList.add("is-hidden");
    setFinalProgress(1);
    document.getElementById("frame5").setAttribute(
      "aria-label",
      "Q版婚礼求婚最终画面：男生身穿西装单膝跪在女生面前，一手拿手捧花，一手拿钻戒，画面下方写着“我爱你”。"
    );
  }

  function beginFarWalk() {
    if (finalState.mode !== "walk") return;
    setFinalMode("far");
    finalState.x = 82;
    setGroomX(82);
    setFinalProgress(0.34);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        finalState.x = 113;
        setGroomX(113);
        setFinalProgress(0.48);
      });
    });
    later(enterChurch, 2350);
  }

  function handleLeftExit() {
    finalState.busy = true;
    walkControls.classList.add("is-hidden");
    walkHint.textContent = "走出了画面";
    setFinalProgress(0.25);
    later(() => {
      loveNote.hidden = false;
    }, 420);
    later(beginFarWalk, 1800);
  }

  function handleRightExit() {
    finalState.busy = true;
    walkControls.classList.add("is-hidden");
    walkHint.textContent = "走向婚礼教堂";
    setFinalProgress(0.42);
    later(enterChurch, 500);
  }

  function moveGroom(direction) {
    if (state.activeChapter !== 5 || finalState.mode !== "walk" || finalState.busy || state.switching) return;
    const dir = direction < 0 ? -1 : 1;
    finalState.direction = dir;
    finalState.x += dir * 11;
    setGroomX(finalState.x);
    walkHint.textContent = dir < 0 ? "正在向左走…" : "正在向右走…";
    setFinalProgress(0.09 + finalState.x / 100 * 0.2);
    if (finalState.x <= 5) {
      finalState.x = -12;
      setGroomX(-12);
      handleLeftExit();
    } else if (finalState.x >= 95) {
      finalState.x = 112;
      setGroomX(112);
      handleRightExit();
    }
  }

  function loadSceneImage(url, priority) {
    return new Promise(function (resolve) {
      const image = new Image();
      image.decoding = "async";
      if ("fetchPriority" in image) image.fetchPriority = priority;
      image.onload = resolve;
      image.onerror = resolve;
      image.src = url;
    });
  }

  function maybeEnableOpenBook() {
    if (preloadState.enabled || !preloadState.coverActionDue || !preloadState.chapterOneReady) return;
    preloadState.enabled = true;
    openBookButton.disabled = false;
  }

  function preloadScenes() {
    if (preloadState.started) return;
    preloadState.started = true;
    const first = Array.from(document.querySelectorAll('[data-chapter="1"] .scene-layer')).map(function (image) {
      return image.currentSrc || image.src;
    });
    const rest = Array.from(document.querySelectorAll('.chapter:not([data-chapter="1"]) .scene-layer')).map(function (image) {
      return image.currentSrc || image.src;
    });
    Promise.all(first.map(function (url) { return loadSceneImage(url, "high"); })).then(function () {
      preloadState.chapterOneReady = true;
      maybeEnableOpenBook();
      rest.forEach(function (url) { loadSceneImage(url, "low"); });
    });
    window.setTimeout(function () {
      preloadState.chapterOneReady = true;
      maybeEnableOpenBook();
    }, 6000);
  }

  function revealCoverAction() {
    window.setTimeout(function () {
      preloadState.coverActionDue = true;
      maybeEnableOpenBook();
    }, reducedMotion.matches ? 260 : 3150);
  }

  function prepareCover() {
    let completed = false;
    function finish() {
      if (completed) return;
      completed = true;
      cover.classList.add("is-ready");
      preloadScenes();
      revealCoverAction();
    }
    function finishAfterPaint() {
      requestAnimationFrame(function () {
        requestAnimationFrame(finish);
      });
    }
    if (!coverBackgroundImage) {
      finish();
      return;
    }
    if (coverBackgroundImage.complete && coverBackgroundImage.naturalWidth > 0) {
      finishAfterPaint();
    } else {
      coverBackgroundImage.addEventListener("load", finishAfterPaint, { once: true });
      coverBackgroundImage.addEventListener("error", finish, { once: true });
    }
    window.setTimeout(finish, 5000);
  }

  function openBook() {
    if (state.opened || state.opening || openBookButton.disabled) return;
    state.opening = true;
    playTone("flip");
    cover.classList.add("is-flipping");
    storybook.removeAttribute("inert");
    storybook.setAttribute("aria-hidden", "false");
    state.opened = true;
    window.setTimeout(() => {
      cover.classList.add("is-gone");
      state.opening = false;
      activateChapter(1, { flash: false, force: true, focusTab: true });
    }, reducedMotion.matches ? 240 : 1320);
  }

  function updateChapterChrome(chapter) {
    chapterCounter.textContent = String(chapter).padStart(2, "0") + " / " + String(maxPreviewChapter).padStart(2, "0");
    chapterTabs.forEach((tab) => {
      const active = Number(tab.dataset.go) === chapter;
      tab.classList.toggle("is-active", active);
      if (active) tab.setAttribute("aria-current", "true");
      else tab.removeAttribute("aria-current");
    });
    chapterDots.forEach((dot, index) => dot.classList.toggle("is-active", index === chapter - 1));
    prevButton.disabled = chapter <= 1;
    nextButton.disabled = chapter >= maxPreviewChapter;
  }

  function applyChapter(chapter, options) {
    const previous = state.activeChapter;
    if (previous && stages[previous]) stages[previous].stop();
    if (previous === 5) clearFinalTimers();

    chapterElements.forEach((element) => {
      const active = Number(element.dataset.chapter) === chapter;
      element.hidden = !active;
      element.classList.toggle("is-active", active);
    });
    state.activeChapter = chapter;
    updateChapterChrome(chapter);
    if (chapter === 5) resetChapterFive();
    else stages[chapter].start();
    storybook.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
    if (options && options.focusTab) {
      const activeTab = chapterTabs[chapter - 1];
      if (activeTab) activeTab.focus({ preventScroll: true });
    }
  }

  function activateChapter(chapter, options) {
    const target = Math.max(1, Math.min(maxPreviewChapter, Number(chapter) || 1));
    const opts = options || {};
    if (state.switching || !state.opened) return;
    if (target === state.activeChapter && !opts.force) return;
    if (opts.flash === false || !state.activeChapter || reducedMotion.matches) {
      applyChapter(target, opts);
      return;
    }
    state.switching = true;
    playTone("chapter");
    blackCurtain.classList.remove("is-flashing");
    void blackCurtain.offsetWidth;
    blackCurtain.classList.add("is-flashing");
    window.setTimeout(() => applyChapter(target, opts), 185);
    window.setTimeout(() => {
      blackCurtain.classList.remove("is-flashing");
      state.switching = false;
    }, 690);
  }

  function replayChapter(chapter) {
    const id = Number(chapter);
    if (state.activeChapter !== id) return;
    if (id === 5) resetChapterFive();
    else stages[id].replay();
    playTone("tick");
  }

  openBookButton.disabled = true;
  storybook.setAttribute("inert", "");
  prevButton.disabled = true;
  openBookButton.addEventListener("click", openBook);
  chapterTabs.forEach((tab) => tab.addEventListener("click", () => activateChapter(Number(tab.dataset.go))));
  prevButton.addEventListener("click", () => {
    if (state.activeChapter > 1) activateChapter(state.activeChapter - 1);
  });
  nextButton.addEventListener("click", () => {
    if (state.activeChapter < maxPreviewChapter) activateChapter(state.activeChapter + 1);
  });
  brandHome.addEventListener("click", (event) => {
    event.preventDefault();
    if (state.opened) activateChapter(1, { force: true });
  });
  document.querySelectorAll("[data-replay]").forEach((button) => {
    button.addEventListener("click", () => replayChapter(button.dataset.replay));
  });
  walkLeft?.addEventListener("click", () => {
    moveGroom(-1);
    playTone("step");
  });
  walkRight?.addEventListener("click", () => {
    moveGroom(1);
    playTone("step");
  });
  soundToggle.addEventListener("click", () => {
    state.soundOn = !state.soundOn;
    soundToggle.setAttribute("aria-pressed", String(state.soundOn));
    soundToggle.setAttribute("aria-label", state.soundOn ? "关闭提示音" : "开启提示音");
    if (state.soundOn) playTone("tick");
  });
  document.addEventListener("keydown", (event) => {
    if (!state.opened || state.switching || state.activeChapter !== 5) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveGroom(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      moveGroom(1);
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (state.activeChapter && state.activeChapter < 5) {
      if (document.hidden) stages[state.activeChapter].stop();
      else if (state.opened) stages[state.activeChapter].start();
    }
  });

  prepareCover();

  window.SixthYearApp = {
    open: openBook,
    goToChapter: function (chapter) {
      activateChapter(chapter, { force: true, flash: false });
    },
    replay: replayChapter,
    move: moveGroom,
    getState: function () {
      return {
        opened: state.opened,
        activeChapter: state.activeChapter,
        soundOn: state.soundOn,
        chapter5: state.activeChapter === 5 ? {
          mode: finalState.mode,
          x: finalState.x,
          direction: finalState.direction,
          busy: finalState.busy,
          finalSent: finalState.finalSent
        } : null
      };
    }
  };
}());
