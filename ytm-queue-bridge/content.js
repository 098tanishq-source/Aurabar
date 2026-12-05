function readQueue() {
  const nodes = document.querySelectorAll('ytmusic-player-queue-item');
  const items = [];
  nodes.forEach((el, index) => {
    const title = el.querySelector('.song-title')?.textContent?.trim() || '';
    if (!title) return;
    const artist = el.querySelector('.byline')?.textContent?.trim() || '';
    const duration = el.querySelector('.duration')?.textContent?.trim() || '';
    const cover = el.querySelector('yt-img-shadow img, img#img, img')?.src || '';
    const selected = el.hasAttribute('selected');
    items.push({ index, title, artist, duration, cover, selected });
  });
  return items;
}

function playQueueIndex(index) {
  const nodes = document.querySelectorAll('ytmusic-player-queue-item');
  const target = nodes[index];
  if (!target) return;
  const playBtn = target.querySelector('ytmusic-play-button-renderer, .play-button, #play-button');
  if (playBtn) playBtn.click();
  else target.click();
}

setInterval(() => {
  const items = readQueue();
  chrome.runtime.sendMessage(
    { type: 'AURABAR_YTM_QUEUE', payload: { items } },
    (res) => {
      if (chrome.runtime.lastError) return;
      if (res?.command?.action === 'play-index') {
        playQueueIndex(res.command.index);
      }
    }
  );
}, 800);