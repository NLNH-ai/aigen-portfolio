const player = document.getElementById('player');
const versions = document.querySelector('.versions');
const buttons = versions.querySelectorAll('button');

function selectLanguage(lang) {
  const file = document.querySelector('figcaption a[hreflang="' + lang + '"]');
  if (!file || player.lang === lang) return;

  const playing = !player.paused && !player.ended;
  const position = player.ended ? 0 : player.currentTime;
  const rate = player.playbackRate;
  player.lang = lang;
  player.setAttribute('aria-label', 'TEUM Lime Soda, ' + (lang === 'ko' ? '한국어' : 'English'));
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === lang)));
  player.onloadedmetadata = () => {
    player.onloadedmetadata = null;
    if (position > 0) player.currentTime = Math.min(position, player.duration);
    player.playbackRate = rate;
  };
  player.src = file.href;
  if (playing) player.play().catch(() => {
    // Native controls remain available when the browser requires another tap.
  });
}

const url = new URL(location.href);
if (url.searchParams.get('lang') === 'ko') selectLanguage('ko');
player.preload = 'metadata';
buttons.forEach(button => button.addEventListener('click', () => {
  const lang = button.dataset.lang;
  selectLanguage(lang);
  url.searchParams.set('lang', lang);
  history.replaceState(null, '', url);
}));
versions.hidden = false;
