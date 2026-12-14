import { useState, useEffect } from 'react';

const REF_WIDTH = 800;
const REF_HEIGHT = 400;

export default function useViewportScale() {
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth || REF_WIDTH,
    height: window.innerHeight || REF_HEIGHT,
    scale: Math.min(
      (window.innerWidth || REF_WIDTH) / REF_WIDTH,
      (window.innerHeight || REF_HEIGHT) / REF_HEIGHT
    )
  }));

  useEffect(() => {
    const update = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const rawScale = Math.min(width / REF_WIDTH, height / REF_HEIGHT);
      const scale = Math.max(0.75, Math.min(2.2, Number(rawScale.toFixed(3))));

      document.documentElement.style.setProperty('--ui-scale', String(scale));
      setViewport({ width, height, scale });
    };

    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return viewport;
}