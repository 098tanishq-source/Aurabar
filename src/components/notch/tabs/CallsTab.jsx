import React, { useState, useEffect, useRef } from 'react';
import { HeadphoneIcon, CameraIcon, MicIcon, MicOffIcon, ChevronDownIcon } from '../NotchIcons';

export default function CallsTab({ isActive, playTestTone }) {
  const [isMicMuted, setIsMicMuted] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [speakerLevel, setSpeakerLevel] = useState(48);
  const [micLevel, setMicLevel] = useState(0);
  const [isTestingMic, setIsTestingMic] = useState(false);
  const [audioOutputs, setAudioOutputs] = useState(['Headphones', 'Speakers']);
  const [audioInputs, setAudioInputs] = useState(['Default mic']);
  const [outIdx, setOutIdx] = useState(0);
  const [inIdx, setInIdx] = useState(0);
  const videoRef = useRef(null);

  useEffect(() => {
    if (!isActive || !navigator.mediaDevices?.enumerateDevices) return;
    navigator.mediaDevices
      .enumerateDevices()
      .then((devs) => {
        const clean = (label) => label.replace(/\s*\(.*?\)\s*/g, '').slice(0, 18);
        const outs = [...new Set(devs.filter((d) => d.kind === 'audiooutput' && d.label).map((d) => clean(d.label)))];
        const ins = [...new Set(devs.filter((d) => d.kind === 'audioinput' && d.label).map((d) => clean(d.label)))];
        if (outs.length) setAudioOutputs(outs);
        if (ins.length) setAudioInputs(ins);
      })
      .catch((err) => console.warn('[AuraBar] Audio device scan failed:', err.message));
  }, [isActive]);

  useEffect(() => {
    let stream = null;
    if (isCameraOn && isActive && videoRef.current) {
      navigator.mediaDevices
        ?.getUserMedia({ video: true, audio: false })
        .then((s) => {
          stream = s;
          if (videoRef.current) videoRef.current.srcObject = s;
        })
        .catch((err) => {
          console.warn('[AuraBar] Camera preview unavailable:', err.message);
          setIsCameraOn(false);
        });
    }
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, [isCameraOn, isActive]);

  useEffect(() => {
    if (!isTestingMic || !isActive) {
      setMicLevel(0);
      return undefined;
    }
    let stream = null;
    let rafId = null;
    let ctx = null;

    navigator.mediaDevices
      ?.getUserMedia({ audio: true, video: false })
      .then((s) => {
        stream = s;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        ctx = new AudioCtx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        ctx.createMediaStreamSource(s).connect(analyser);
        const samples = new Uint8Array(analyser.frequencyBinCount);

        const poll = () => {
          analyser.getByteTimeDomainData(samples);
          let sum = 0;
          for (let i = 0; i < samples.length; i++) {
            const v = (samples[i] - 128) / 128;
            sum += v * v;
          }
          setMicLevel(Math.min(100, Math.round(Math.sqrt(sum / samples.length) * 380)));
          rafId = requestAnimationFrame(poll);
        };
        rafId = requestAnimationFrame(poll);
      })
      .catch((err) => {
        console.warn('[AuraBar] Mic test unavailable:', err.message);
        setIsTestingMic(false);
      });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
    };
  }, [isTestingMic, isActive]);

  const handleSpeakerTest = () => {
    setSpeakerLevel(92);
    setTimeout(() => setSpeakerLevel(64), 180);
    setTimeout(() => setSpeakerLevel(48), 420);
    playTestTone?.();
  };

  return (
    <div style={{ display: 'flex', gap: '16px', height: '100%', alignItems: 'center' }}>
      <div style={{ width: '164px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        {isCameraOn ? (
          <>
            <div style={{ width: '160px', height: '98px', borderRadius: '12px', overflow: 'hidden', backgroundColor: 'var(--aura-bg)', border: '1px solid var(--aura-border)' }}>
              <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
            </div>
            <button
              type="button"
              onClick={() => setIsMicMuted((m) => !m)}
              style={{
                height: '34px',
                padding: '0 16px',
                borderRadius: '999px',
                border: 'none',
                backgroundColor: isMicMuted ? 'var(--aura-danger)' : 'var(--aura-positive)',
                color: 'var(--aura-text)',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              {isMicMuted ? <MicOffIcon size={14} color="var(--aura-text)" /> : <MicIcon size={14} color="var(--aura-text)" />}
              <span>{isMicMuted ? 'Muted' : 'Live mic'}</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              aria-label={isMicMuted ? 'Unmute microphone' : 'Mute microphone'}
              onClick={() => setIsMicMuted((m) => !m)}
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                border: 'none',
                backgroundColor: isMicMuted ? 'var(--aura-danger)' : 'var(--aura-positive)',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer'
              }}
            >
              {isMicMuted ? <MicOffIcon size={32} color="var(--aura-text)" /> : <MicIcon size={32} color="var(--aura-text)" />}
            </button>
            <div style={{ textAlign: 'center', lineHeight: 1.3 }}>
              <div style={{ fontSize: '13.5px', fontWeight: 700, color: isMicMuted ? 'var(--aura-danger)' : 'var(--aura-positive)' }}>
                {isMicMuted ? 'Muted' : 'Live mic'}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--aura-text-muted)' }}>
                {isMicMuted ? 'Tap to unmute' : 'Tap to mute'}
              </div>
            </div>
          </>
        )}
      </div>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
        <div>
          <div style={{ fontSize: '15px', fontWeight: 700 }}>Ready for calls</div>
          <div style={{ fontSize: '12px', color: 'var(--aura-text-muted)', marginTop: '2px' }}>
            Check your audio devices and camera before joining.
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
          <div className="aura-card" style={{ height: '38px', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 6px 0 12px' }}>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                transformOrigin: 'left center',
                transform: `scaleX(${speakerLevel / 100})`,
                backgroundColor: 'rgba(56, 189, 248, 0.2)',
                borderBottom: '2px solid var(--aura-info)',
                transition: 'transform 0.18s ease',
                pointerEvents: 'none'
              }}
            />
            <button
              type="button"
              onClick={() => setOutIdx((i) => (i + 1) % audioOutputs.length)}
              style={{ position: 'relative', zIndex: 1, background: 'none', border: 'none', fontSize: '12.5px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
            >
              <HeadphoneIcon size={15} color="var(--aura-text)" />
              <span>{audioOutputs[outIdx]}</span>
              <ChevronDownIcon size={12} color="var(--aura-text-muted)" />
            </button>
            <button type="button" className="aura-btn" onClick={handleSpeakerTest} style={{ position: 'relative', zIndex: 1, height: '26px', padding: '0 12px', fontSize: '11.5px', fontWeight: 600 }}>
              Test
            </button>
          </div>

          <div className="aura-card" style={{ height: '38px', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 6px 0 12px' }}>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                transformOrigin: 'left center',
                transform: `scaleX(${micLevel / 100})`,
                backgroundColor: 'rgba(48, 209, 88, 0.2)',
                borderBottom: micLevel > 2 ? '2px solid var(--aura-positive)' : 'none',
                transition: 'transform 0.08s linear',
                pointerEvents: 'none'
              }}
            />
            <button
              type="button"
              onClick={() => setInIdx((i) => (i + 1) % audioInputs.length)}
              style={{ position: 'relative', zIndex: 1, background: 'none', border: 'none', fontSize: '12.5px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
            >
              {isMicMuted ? <MicOffIcon size={15} color="var(--aura-text-muted)" /> : <MicIcon size={15} color="var(--aura-positive)" />}
              <span>{audioInputs[inIdx]}</span>
              <ChevronDownIcon size={12} color="var(--aura-text-muted)" />
            </button>
            <button
              type="button"
              className={isTestingMic ? 'aura-btn-primary' : 'aura-btn'}
              onClick={() => setIsTestingMic((t) => !t)}
              style={{ position: 'relative', zIndex: 1, height: '26px', padding: '0 12px', fontSize: '11.5px' }}
            >
              {isTestingMic ? 'Stop' : 'Test'}
            </button>
          </div>

          <button
            type="button"
            className={isCameraOn ? 'aura-btn-primary' : 'aura-btn'}
            onClick={() => setIsCameraOn((c) => !c)}
            style={{ alignSelf: 'flex-start', height: '34px', padding: '0 14px', fontSize: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '7px' }}
          >
            <CameraIcon size={14} color={isCameraOn ? 'var(--aura-text-inverse)' : 'var(--aura-text)'} />
            <span>{isCameraOn ? 'Camera on' : 'Check camera'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}