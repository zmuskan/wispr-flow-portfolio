import { useEffect, useRef } from "react";

// The original footstep synth from the walking cursor. It used to start by itself;
// now it only plays after the visitor turns it on.
function step(ctx, left) {
  const t = ctx.currentTime;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.18, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    const fade = Math.exp(-8.5 * (i / data.length));
    const tone = Math.sin((i / ctx.sampleRate) * (left ? 220 : 190) * Math.PI * 2) * 0.22;
    data[i] = ((Math.random() * 2 - 1) * 0.35 + tone) * fade;
  }
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  filter.type = "lowpass";
  filter.frequency.value = left ? 2500 : 2200;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.14, t + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(t);
}

export function useFootsteps(active) {
  const ctx = useRef(null);
  useEffect(() => {
    if (!active) return undefined;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return undefined;
    ctx.current ??= new Ctor();
    ctx.current.resume();
    let left = true;
    const play = () => {
      step(ctx.current, left);
      left = !left;
    };
    play();
    const timer = setInterval(play, 400);
    return () => clearInterval(timer);
  }, [active]);
  useEffect(() => () => {
    ctx.current?.close();
    ctx.current = null;
  }, []);
}
