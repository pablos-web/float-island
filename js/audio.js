export function createAudio() {
  let ctx, master, on = false;

  function tone(freq, length, volume, type = 'sine', delay = 0) {
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + Math.min(.4, length / 4));
    g.gain.exponentialRampToValueAtTime(.001, t + length);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + length);
  }

  function noise() {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer; source.loop = true; source.start();
    return source;
  }

  // A looping noise layer whose filter slowly sweeps, used for wind and water
  function layer(type, freq, volume, sweep, rate) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    f.type = type; f.frequency.value = freq; g.gain.value = volume;
    lfo.frequency.value = rate; depth.gain.value = sweep;
    lfo.connect(depth); depth.connect(f.frequency); lfo.start();
    noise().connect(f); f.connect(g); g.connect(master);
  }

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    layer('lowpass', 420, .22, 220, .08);    // wind
    layer('bandpass', 1800, .025, 300, .5);  // waterfall
    const scale = [261.6, 293.7, 329.6, 392, 440, 523.3];
    const note = () => scale[Math.floor(Math.random() * scale.length)];
    const music = () => {
      if (!on) return;
      tone(note() / 2, 7, .07);
      tone(note(), 4, .04, 'triangle', 1.5);
    };
    music.timer = setInterval(music, 3500);
    return music;
  }

  let music;
  return {
    toggle() {
      if (!ctx) music = init();
      on = !on;
      ctx.resume();
      master.gain.setTargetAtTime(on ? .9 : 0, ctx.currentTime, .3);
      if (on) music();
      return on;
    },
    play(name) {
      if (!on) return;
      if (name === 'crystal') [784, 988, 1175, 1568].forEach((f, i) => tone(f, 2, .12, 'sine', i * .12));
      if (name === 'windmill') [110, 147, 196].forEach((f, i) => tone(f, .7, .18, 'triangle', i * .18));
      if (name === 'cottage') { tone(660, .15, .2, 'square'); tone(440, .3, .1, 'triangle', .1); }
    }
  };
}
