const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav-links');
menuButton?.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
});
nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  nav.classList.remove('is-open'); menuButton?.setAttribute('aria-expanded','false');
}));
document.addEventListener('keydown', e => {
  if(e.key === 'Escape' && nav?.classList.contains('is-open')) {
    nav.classList.remove('is-open'); menuButton?.setAttribute('aria-expanded','false'); menuButton?.focus();
  }
});
const scenarios = {
  failed: {source:'원문 있음',analysis:'분석 실패',writing:'작성 완료',kind:'warn',description:'분석에 실패해도 원문이 있으면 작성 상태를 유지합니다. 담당자는 분석 오류와 학생의 미작성을 따로 확인할 수 있습니다.'},
  success: {source:'원문 있음',analysis:'분석 완료',writing:'작성 완료',kind:'good',description:'원문과 최신 분석이 모두 있는 상태입니다. 학생이 작성한 내용과 분석 기준일을 함께 확인합니다.'},
  unknown: {source:'접근 실패',analysis:'분석 대기',writing:'미확인',kind:'muted',description:'원문을 읽지 못한 상태를 미작성으로 처리하지 않습니다. 먼저 연결과 수집 상태를 확인하도록 미확인으로 표시합니다.'}
};
document.querySelectorAll('[data-scenario]').forEach(button => button.addEventListener('click', () => {
  const demo=button.closest('.state-demo'); const value=scenarios[button.dataset.scenario];
  demo.querySelectorAll('[data-scenario]').forEach(b => b.setAttribute('aria-pressed',String(b === button)));
  for(const name of ['source','analysis','writing']) demo.querySelector('[data-output="'+name+'"]').textContent=value[name];
  demo.querySelector('[data-output="description"]').textContent=value.description;
  demo.dataset.kind=value.kind;
}));
document.querySelectorAll('[data-print]').forEach(button => button.addEventListener('click',()=>window.print()));

// The field is an illustration of flow, not a live system or telemetry display.
(() => {
  const body = document.body;
  const motionButton = document.querySelector('.motion-toggle');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const preferenceKey = 'aigen-portfolio-motion';
  let preference = null;
  try {
    const saved = window.localStorage.getItem(preferenceKey);
    if (saved === 'paused' || saved === 'running') preference = saved;
  } catch (_) { /* Motion works even when storage is unavailable. */ }
  let paused = preference === 'paused' || (preference === null && reducedMotion.matches);
  let syncField = () => {};

  const revealElements = Array.from(document.querySelectorAll(
    '.section-heading,.intro-split,.project-row,.feature-grid,.evidence,.learning-top,.question,.about-grid,.case-section'
  ));
  let revealObserver;
  if ('IntersectionObserver' in window) {
    try {
      revealObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });
      revealElements.forEach((element, index) => {
        element.classList.add('reveal');
        element.style.setProperty('--reveal-delay', `${Math.min(index % 3, 2) * 65}ms`);
        revealObserver.observe(element);
      });
      body.classList.add('motion-ready');
    } catch (_) {
      revealElements.forEach(element => element.classList.add('is-visible'));
    }
  }

  function updateMotion() {
    body.classList.toggle('motion-paused', paused);
    body.dataset.motion = paused ? 'paused' : 'running';
    if (motionButton) {
      motionButton.setAttribute('aria-pressed', String(paused));
      motionButton.textContent = paused ? '모션 켜기' : '모션 끄기';
    }
    if (paused) revealElements.forEach(element => element.classList.add('is-visible'));
    syncField();
  }
  motionButton?.addEventListener('click', () => {
    paused = !paused;
    preference = paused ? 'paused' : 'running';
    try { window.localStorage.setItem(preferenceKey, preference); } catch (_) {}
    updateMotion();
  });
  const onReducedMotionChange = () => {
    if (preference === null) {
      paused = reducedMotion.matches;
      updateMotion();
    }
  };
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', onReducedMotionChange);
  else reducedMotion.addListener(onReducedMotionChange);

  const progress = document.querySelector('#reading-progress');
  const header = document.querySelector('.site-header');
  let scrollFrame = 0;
  let checkFieldPosition = () => {};
  function updateScroll() {
    scrollFrame = 0;
    const range = document.documentElement.scrollHeight - window.innerHeight;
    const portion = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
    if (progress) progress.style.transform = `scaleX(${portion})`;
    header?.classList.toggle('is-scrolled', window.scrollY > 32);
    checkFieldPosition();
  }
  function requestScrollUpdate() {
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScroll);
  }
  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate, { passive: true });
  window.addEventListener('load', requestScrollUpdate, { once: true });
  updateScroll();

  const canvas = document.querySelector('#flow-field');
  const fieldHost = canvas?.closest('.hero') || canvas?.parentElement;
  const context = canvas?.getContext?.('2d', { alpha: false });
  if (canvas && fieldHost && context) {
    canvas.setAttribute('aria-hidden', 'true');
    let width = 1;
    let height = 1;
    let pathCount = 36;
    let fieldFrame = 0;
    let resizeFrame = 0;
    let lastDraw = 0;
    let elapsed = 0;
    let inView = false;
    let pointerX = 0;
    let pointerY = 0;
    let easedX = 0;
    let easedY = 0;
    const frameInterval = 1000 / 30;

    function pointOnPath(progressAlongPath, index, time) {
      const fraction = index / Math.max(1, pathCount - 1);
      const x = progressAlongPath * (width + 160) - 80;
      const curve = Math.sin(progressAlongPath * Math.PI * 1.45 + fraction * 2.6 + time * 0.13);
      const smallerCurve = Math.sin(progressAlongPath * Math.PI * 3.8 - fraction * 2 + time * 0.08);
      const y = height * (-0.05 + fraction * 1.12)
        + curve * height * 0.13 + smallerCurve * height * 0.035
        + easedY * 23 * Math.sin(progressAlongPath * Math.PI)
        + easedX * 14 * Math.cos(fraction * Math.PI);
      return { x, y };
    }

    function draw(time) {
      context.fillStyle = '#0b1018';
      context.fillRect(0, 0, width, height);
      const glow = context.createRadialGradient(
        width * 0.77 + easedX * 30, height * 0.44 + easedY * 22, 0,
        width * 0.77, height * 0.44, Math.max(width * 0.5, height * 0.65)
      );
      glow.addColorStop(0, 'rgba(244,150,88,0.10)');
      glow.addColorStop(0.5, 'rgba(45,78,99,0.045)');
      glow.addColorStop(1, 'rgba(11,16,24,0)');
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      for (let index = 0; index < pathCount; index++) {
        context.beginPath();
        for (let segment = 0; segment <= 50; segment++) {
          const point = pointOnPath(segment / 50, index, time);
          if (segment === 0) context.moveTo(point.x, point.y);
          else context.lineTo(point.x, point.y);
        }
        const accent = index % 7 === 0;
        context.strokeStyle = accent ? 'rgba(244,150,88,0.22)' : 'rgba(141,170,185,0.10)';
        context.lineWidth = accent ? 1.1 : 0.75;
        context.stroke();
        if (index % 5 === 0) {
          const phase = (index * 0.173 + time * (0.024 + (index % 3) * 0.004)) % 1;
          const point = pointOnPath(phase, index, time);
          context.beginPath();
          context.arc(point.x, point.y, 8, 0, Math.PI * 2);
          context.fillStyle = 'rgba(244,150,88,0.07)';
          context.fill();
          context.beginPath();
          context.arc(point.x, point.y, 2.2, 0, Math.PI * 2);
          context.fillStyle = 'rgba(244,150,88,0.72)';
          context.fill();
        }
      }
    }

    function canAnimate() { return !paused && inView && !document.hidden; }
    function tick(timestamp) {
      fieldFrame = 0;
      if (!canAnimate()) return;
      if (!lastDraw || timestamp - lastDraw >= frameInterval) {
        const step = lastDraw ? Math.min(timestamp - lastDraw, 80) / 1000 : 0;
        elapsed += step;
        lastDraw = timestamp;
        easedX += (pointerX - easedX) * 0.055;
        easedY += (pointerY - easedY) * 0.055;
        draw(elapsed);
      }
      fieldFrame = window.requestAnimationFrame(tick);
    }
    syncField = () => {
      if (canAnimate()) {
        if (!fieldFrame) {
          lastDraw = 0;
          fieldFrame = window.requestAnimationFrame(tick);
        }
      } else if (fieldFrame) {
        window.cancelAnimationFrame(fieldFrame);
        fieldFrame = 0;
        lastDraw = 0;
      }
    };

    function measure() {
      resizeFrame = 0;
      const box = fieldHost.getBoundingClientRect();
      width = Math.max(1, box.width);
      height = Math.max(1, box.height);
      const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      pathCount = width < 720 ? 26 : 40;
      inView = box.bottom > 0 && box.top < window.innerHeight;
      draw(elapsed);
      syncField();
    }
    function requestMeasure() {
      if (!resizeFrame) resizeFrame = window.requestAnimationFrame(measure);
    }
    if ('ResizeObserver' in window) new ResizeObserver(requestMeasure).observe(fieldHost);
    else window.addEventListener('resize', requestMeasure, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        inView = entries[0].isIntersecting;
        syncField();
      }, { threshold: 0 }).observe(fieldHost);
    } else {
      checkFieldPosition = () => {
        const box = fieldHost.getBoundingClientRect();
        inView = box.bottom > 0 && box.top < window.innerHeight;
        syncField();
      };
    }
    fieldHost.addEventListener('pointermove', event => {
      if (paused || event.pointerType === 'touch') return;
      const box = fieldHost.getBoundingClientRect();
      pointerX = Math.max(-1, Math.min(1, (event.clientX - box.left) / box.width * 2 - 1));
      pointerY = Math.max(-1, Math.min(1, (event.clientY - box.top) / box.height * 2 - 1));
    }, { passive: true });
    fieldHost.addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; }, { passive: true });
    document.addEventListener('visibilitychange', syncField);
    window.addEventListener('pagehide', () => {
      if (fieldFrame) window.cancelAnimationFrame(fieldFrame);
      fieldFrame = 0;
      if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
      resizeFrame = 0;
    });
    window.addEventListener('pageshow', syncField);
    measure();
  }
  updateMotion();
})();
