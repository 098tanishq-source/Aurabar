let lastSentHash = '';

function readQueue() {
  const nodes = document.querySelectorAll(
    'ytmusic-player-queue #contents ytmusic-player-queue-item, ytmusic-player-queue-item'
  );
  const items = [];
  const seen = new Set();

  nodes.forEach((el) => {
    const title = (
      el.querySelector('.song-title')?.textContent ||
      el.querySelector('yt-formatted-string.song-title')?.textContent ||
      ''
    ).trim();
    if (!title) return;

    const artist = (
      el.querySelector('.byline')?.textContent ||
      el.querySelector('yt-formatted-string.byline')?.textContent ||
      ''
    ).trim();
    const duration = (el.querySelector('.duration')?.textContent || '').trim();
    const cover = el.querySelector('yt-img-shadow img, img#img, img')?.src || '';
    const selected = el.hasAttribute('selected') || el.getAttribute('aria-selected') === 'true';

    const dedupKey = `${items.length}:${title}:${artist}`;
    if (seen.has(dedupKey)) return;
    seen.add(dedupKey);

    items.push({ index: items.length, title, artist, duration, cover, selected });
  });

  return items;
}

function playQueueIndex(index) {
  const nodes = document.querySelectorAll(
    'ytmusic-player-queue #contents ytmusic-player-queue-item, ytmusic-player-queue-item'
  );
  const target = nodes[index];
  if (!target) return;

  const playBtn = target.querySelector(
    'ytmusic-play-button-renderer #button, ytmusic-play-button-renderer, .play-button, #play-button'
  );
  if (playBtn) {
    playBtn.click();
  } else {
    target.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    target.click();
  }
}

function syncQueue(force = false) {
  const items = readQueue();
  const hash = JSON.stringify(items);
  if (!force && hash === lastSentHash) return;
  lastSentHash = hash;

  chrome.runtime.sendMessage({ type: 'AURABAR_YTM_QUEUE', payload: { items } }, (res) => {
    if (chrome.runtime.lastError) return;
    if (res?.command?.action === 'play-index') {
      playQueueIndex(res.command.index);
    }
  });
}

const observer = new MutationObserver(() => syncQueue(false));
observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['selected'] });

setInterval(() => syncQueue(true), 1200);
syncQueue(true);