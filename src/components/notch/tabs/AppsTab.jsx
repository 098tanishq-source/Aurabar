import React from 'react';

const CAPTURE_ACTIONS = [
  { label: 'Screenshot', name: 'Screenshot' },
  { label: 'Snip', name: 'Snip' },
  { label: 'Record (OBS)', name: 'OBS Studio' }
];

const FALLBACK_APPS = [
  { id: 'n-code', name: 'VS Code' },
  { id: 'n-brave', name: 'Brave' },
  { id: 'n-discord', name: 'Discord' },
  { id: 'n-terminal', name: 'Terminal' }
];

export default function AppsTab({ apps, onUpdateApps, onLaunchApp, onCollapse }) {
  const list = Array.isArray(apps) && apps.length > 0 ? apps : FALLBACK_APPS;

  const handleRemove = (e, targetKey) => {
    e.stopPropagation();
    onUpdateApps?.(list.filter((item) => (item.id || item.name) !== targetKey));
  };

  const handleAdd = async () => {
    try {
      const picked = await window.electronAPI?.selectExecutable?.();
      if (!picked?.fileName) return;
      onUpdateApps?.([...list, { id: `notch-${Date.now()}`, name: picked.fileName, target: picked.filePath }]);
    } catch (err) {
      console.warn('[AuraBar] Failed to pick executable:', err.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '10px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
        {CAPTURE_ACTIONS.map((item) => (
          <button
            key={item.label}
            type="button"
            className="aura-btn"
            onClick={() => onLaunchApp?.({ name: item.name })}
            style={{ height: '40px', fontSize: '12px', fontWeight: 600 }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div
        className="aura-scroll"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))',
          gap: '8px',
          overflowY: 'auto',
          flex: 1,
          alignContent: 'start',
          paddingTop: '4px'
        }}
      >
        {list.map((appItem) => {
          const key = appItem.id || appItem.name;
          return (
            <div key={key} style={{ position: 'relative' }}>
              <button
                type="button"
                className="aura-btn"
                onClick={() => {
                  onCollapse?.();
                  onLaunchApp?.({ name: appItem.name, target: appItem.target });
                }}
                style={{
                  width: '100%',
                  height: '48px',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  padding: '0 8px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {appItem.name}
              </button>
              <button
                type="button"
                aria-label={`Remove ${appItem.name}`}
                onClick={(e) => handleRemove(e, key)}
                style={{
                  position: 'absolute',
                  top: '-5px',
                  right: '-5px',
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--aura-danger)',
                  color: 'var(--aura-text)',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'grid',
                  placeItems: 'center'
                }}
              >
                ×
              </button>
            </div>
          );
        })}

        <button
          type="button"
          className="aura-btn"
          onClick={handleAdd}
          style={{
            height: '48px',
            borderStyle: 'dashed',
            fontSize: '11.5px',
            fontWeight: 600,
            color: 'var(--aura-text-muted)'
          }}
        >
          + Add app
        </button>
      </div>
    </div>
  );
}