(() => {
  const clips = Array.from(document.querySelectorAll('figure'), figure => ({
    video: figure.querySelector('video'),
    range: figure.querySelector('input'),
    clock: figure.querySelector('.readout'),
    start: 0
  }))
  const markers = Array.from(document.querySelectorAll('.markers button'))
  const captions = document.querySelectorAll('.captions p')
  const sounds = document.querySelectorAll('[data-sound]')
  const toggle = document.querySelector('#toggle')
  const hint = document.querySelector('#hint')
  const controls = document.querySelectorAll('.timeline, .transport, .cuts')
  const atEnd = clip => clip.video.ended || clip.video.currentTime >= Number(clip.range.max)
  let preferred = 'sales'
  let playing = false
  let frame = 0
  let held = null
  let generation = 0
  let native = false

  function displayTime(clip) {
    const {video, range, clock} = clip
    range.value = video.currentTime
    range.style.setProperty('--pos', 100 * video.currentTime / range.max + '%')
    const label = video.currentTime.toFixed(1) + '초'
    if (clock.textContent !== label) clock.textContent = label
    range.setAttribute('aria-valuetext', label)
  }

  function updateControls() {
    const remaining = clips.filter(clip => !atEnd(clip))
    if (!remaining.length) select(markers.length - 1)
    const single = remaining.length === 1 ? remaining[0].video.id : null
    const audible = preferred === 'none' ? 'none' : single || preferred
    for (const {video} of clips) video.muted = video.id !== audible
    for (const button of sounds) {
      const side = button.dataset.sound
      button.disabled = !!single && side !== 'none' && side !== single
      button.setAttribute('aria-pressed', side === audible)
    }
    toggle.querySelector('span').textContent = playing ? '일시 정지'
      : !remaining.length ? '다시 재생' : single ? '계속 재생' : '두 편 재생'
    toggle.querySelector('path').setAttribute('d', playing ? 'M3 2h4v14H3zM11 2h4v14h-4z' : 'M3 2L16 9 3 16Z')
    hint.textContent = single ? (single === 'brand' ? '브랜드형' : '판매형') + '만 남았습니다.'
      : remaining.length ? '두 편 모두 원래 속도로 재생됩니다.' : '두 편을 모두 재생했습니다.'
  }

  function pause() {
    playing = false
    generation++
    held = null
    cancelAnimationFrame(frame)
    for (const {video} of clips) video.pause()
    clips.forEach(displayTime)
    updateControls()
  }

  function fallback() {
    if (native) return
    pause()
    native = true
    document.body.classList.remove('ready')
    controls.forEach(el => { el.hidden = true })
    for (const {video} of clips) {
      video.controls = true
      video.muted = preferred === 'none'
    }
    const notice = document.querySelector('#notice')
    notice.hidden = false
    notice.textContent = '동시 재생이 어려운 환경입니다. 각 영상을 따로 재생하거나 단독 보기를 이용해 주세요.'
  }

  function playClip(clip) {
    const request = generation
    clip.video.play().catch(() => {
      if (playing && generation === request && held !== clip) fallback()
    })
  }

  // Compare elapsed time since the selected pair of frames, not absolute timestamps.
  function tick() {
    if (!playing) return
    clips.forEach(displayTime)
    if (clips.every(atEnd)) return pause()
    const [brand, sales] = clips
    const gap = (brand.video.currentTime - brand.start) - (sales.video.currentTime - sales.start)
    if (held) {
      if (clips.some(atEnd) || (held === brand ? gap : -gap) <= 0.025) {
        const clip = held
        held = null
        if (!atEnd(clip)) playClip(clip)
      }
    } else if (!clips.some(atEnd) && Math.abs(gap) > 0.15) {
      held = gap > 0 ? brand : sales
      held.video.pause()
    }
    frame = requestAnimationFrame(tick)
  }

  function select(index) {
    markers.forEach((button, i) => button.setAttribute('aria-pressed', i === index))
    captions.forEach((p, i) => { p.hidden = i !== index })
  }

  function start() {
    if (clips.every(atEnd)) {
      select(0)
      for (const {video} of clips) video.currentTime = 0
    }
    playing = true
    updateControls()
    for (const clip of clips) {
      clip.start = clip.video.currentTime
      if (!atEnd(clip)) playClip(clip)
    }
    tick()
  }

  function changePosition(index, change) {
    const resume = playing
    pause()
    change()
    select(index)
    clips.forEach(displayTime)
    updateControls()
    if (resume && !clips.every(atEnd)) start()
  }

  function togglePlay() {
    if (!native) playing ? pause() : start()
  }

  toggle.addEventListener('click', togglePlay)
  for (const clip of clips) {
    const {video, range} = clip
    video.controls = false
    video.addEventListener('click', togglePlay)
    video.addEventListener('ended', () => { if (!native) updateControls() })
    video.addEventListener('error', fallback)
    range.addEventListener('input', () => {
      const time = range.valueAsNumber
      changePosition(-1, () => { video.currentTime = time })
    })
  }
  markers.forEach((button, index) => {
    button.addEventListener('click', () => changePosition(index, () => {
      for (const {video} of clips) video.currentTime = Number(button.dataset[video.id]) / 24
    }))
  })
  for (const button of sounds) {
    button.addEventListener('click', () => {
      preferred = button.dataset.sound
      updateControls()
    })
  }
  for (const link of document.querySelectorAll('a')) {
    link.addEventListener('click', () => { if (!native) pause() })
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) pause()
  })
  document.body.classList.add('ready')
  controls.forEach(el => { el.hidden = false })
  updateControls()
  if (clips.some(clip => clip.video.error)) fallback()
})()
