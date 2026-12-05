chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== 'AURABAR_YTM_QUEUE') return;

  fetch('http://127.0.0.1:43821/ytm-queue', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(msg.payload)
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => sendResponse({ command: data?.command || null }))
    .catch(() => sendResponse({ command: null }));

  return true;
});