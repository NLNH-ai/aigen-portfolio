(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const a = byId('brand'), b = byId('sales'), pair = [a,b];
  const play = byId('toggle'), slider = byId('clock'), notice = byId('notice');
  const markers = [...document.querySelectorAll('[data-time]')];
  // A chapter may begin before the representative frame its button jumps to.
  const starts = markers.map(button => Number(button.dataset.start ?? button.dataset.time));
  const sounds = [...document.querySelectorAll('[data-sound]')];
  const notes = document.querySelectorAll('.captions p');
  const length = Number(slider.max);
  let running = false, sequence = 0, frame = 0, resume = false;
  let sound = b.defaultMuted ? 'brand' : 'sales', active = -1, pending = null, fallback = false;
  let held = null;

  function display(t) {
    const current = Math.min(length, Math.max(0,t));
    slider.value = String(current);
    slider.style.setProperty('--pos', current / length * 100 + '%');
    slider.setAttribute('aria-valuetext', current.toFixed(1) + '초');
    byId('elapsed').textContent = current.toFixed(1);
    const point = starts.reduce((last,start,i) => current >= start ? i : last, 0);
    if (point !== active) {
      active = point;
      markers.forEach((button,i) => {
        button.setAttribute('aria-pressed', String(point === i));
        notes[i].hidden = point !== i;
      });
    }
  }

  function resetSync() {
    for (const video of pair) if (video.playbackRate !== 1) video.playbackRate = 1;
  }

  function audio(id) {
    resetSync();
    sound = id;
    const selected = pair.find(video => video.id === id);
    for (const video of pair) if (video !== selected) video.muted = true;
    if (selected) selected.muted = false;
    for (const button of sounds) button.setAttribute('aria-pressed', String(button.dataset.sound === id));
  }

  function stop(ended = false) {
    ++sequence;
    running = false;
    held = null;
    cancelAnimationFrame(frame);
    pair.forEach(video => video.pause());
    resetSync();
    play.querySelector('span').textContent = ended ? '다시 재생' : '두 편 재생';
    play.querySelector('path').setAttribute('d','M3 2L16 9 3 16Z');
    if (ended) display(length);
  }

  function seek(t) {
    resetSync();
    display(t);
    pending = t;
    if (pair.some(video => video.readyState === 0)) return;
    pending = null;
    pair.forEach(video => { video.currentTime = Math.min(t, video.duration); });
  }

  function tick() {
    if (!running) return;
    if (a.ended || b.ended) return stop(true);
    const lead = sound === 'sales' ? b : a;
    const follow = lead === a ? b : a;
    const offset = lead.currentTime - follow.currentTime;
    const gap = Math.abs(offset);
    const behind = offset > 0 ? follow : lead;
    const ahead = behind === a ? b : a;
    // Never skip footage to catch up. Hold the faster stream during buffering.
    if (held) {
      const other = held === a ? b : a;
      if (!other.seeking && other.readyState >= 3 && held.currentTime - other.currentTime <= .025) {
        const video = held;
        held = null;
        playClip(video);
      }
    } else if (!ahead.seeking && ahead.readyState >= 3 &&
               (gap > .20 || (gap > .06 && behind.readyState < 3))) {
      held = ahead;
      held.pause();
      resetSync();
    } else if (!lead.seeking && !follow.seeking && lead.readyState >= 3 && follow.readyState >= 3) {
      if (gap < .035) {
        if (follow.playbackRate !== 1) follow.playbackRate = 1;
      } else if (gap > .075) {
        // Hold one speed until aligned. Reconfiguring a decoder every frame adds jitter.
        const rate = offset > 0 ? 1.15 : .85;
        if (follow.playbackRate !== rate) follow.playbackRate = rate;
      }
    }
    display(lead.currentTime);
    frame = requestAnimationFrame(tick);
  }

  function individual() {
    if (fallback) return;
    fallback = true;
    stop();
    document.body.classList.remove('ready');
    document.querySelector('.transport').hidden = true;
    document.querySelector('.cuts').hidden = true;
    notice.textContent = '두 편을 함께 재생하기 어렵습니다. 각 영상의 재생 버튼이나 단독 보기 링크를 이용해 주세요.';
    notice.hidden = false;
    pair.forEach(v => { v.controls = true; v.muted = false; });
  }

  async function playClip(video) {
    const run = sequence;
    try {
      await video.play();
    } catch {
      if (running && sequence === run && held !== video) individual();
    }
  }

  function start() {
    if (fallback) return;
    if (Number(slider.value) >= length || pair.some(v => v.ended)) seek(0);
    ++sequence;
    running = true;
    play.querySelector('span').textContent = '일시 정지';
    play.querySelector('path').setAttribute('d','M4 2H8V16H4ZM11 2H15V16H11Z');
    pair.forEach(playClip);
    tick();
  }

  function toggle() { if (running) stop(); else start(); }
  play.addEventListener('click',toggle);
  markers.forEach(el => el.addEventListener('click', () => {
    const pos = Number(el.dataset.time);
    if (!running) stop();
    seek(pos);
  }));
  sounds.forEach(el => el.addEventListener('click', () => audio(el.dataset.sound)));
  slider.addEventListener('input',() => {
    if (running) { resume = true; stop(); }
    seek(Number(slider.value));
  });
  slider.addEventListener('change',() => {
    if (resume && Number(slider.value) < length) start();
    resume = false;
  });
  document.querySelectorAll('[data-open]').forEach(link => {
    link.addEventListener('click',() => { if (!fallback) stop(); });
  });
  for (const v of pair) {
    v.controls = false;
    v.addEventListener('click',() => { if (!fallback) toggle(); });
    v.addEventListener('loadedmetadata',() => { if (pending !== null) seek(pending); });
    v.addEventListener('error',individual);
    v.addEventListener('ended',() => { if (running) stop(true); });
    v.addEventListener('play',() => { if (fallback) (v === a ? b : a).pause(); });
    v.addEventListener('pause',() => {
      if (running && v.paused && v !== held && !v.ended && !v.seeking) stop();
    });
  }
  document.addEventListener('visibilitychange',() => { if (document.hidden && running) stop(); });
  if (pair.some(v => v.error)) return individual();
  document.body.classList.add('ready');
  document.querySelector('.cuts').hidden = false;
  document.querySelector('.transport').hidden = false;
  display(0);
  audio(sound);
})();
