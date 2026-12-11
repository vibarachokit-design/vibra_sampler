/* =====================================================================
   Vibra Sampler · sintetizador, sampler estilo SK-5 y caja de ritmos
   Creado por Vibarachokit (Ibar Araya) · Estudio Creativo Vibarachokit
   ===================================================================== */
'use strict';
(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const NOTE = ['Do','Do#','Re','Re#','Mi','Fa','Fa#','Sol','Sol#','La','La#','Si'];
const nname = m => NOTE[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
const store = { get(k, d){ try { const v = localStorage.getItem('vs.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
                set(k, v){ try { localStorage.setItem('vs.' + k, JSON.stringify(v)); } catch {} } };
function toast(msg){ const t = document.createElement('div'); t.textContent = msg; $('#toast').appendChild(t); setTimeout(() => t.remove(), 2600); }

/* =====================================================================
   PRESETS (sonidos)
   ===================================================================== */
const PRESETS = [
  { id:'piano',  cat:'Teclas',   name:'Piano de cola',     type:'piano', p:{attack:.002,decay:2.6,sustain:.12,release:.35,cutoff:9000,res:.4,envAmt:.15,width:0,glide:0,vol:.9} },
  { id:'epiano', cat:'Teclas',   name:'Piano eléctrico',   type:'fm', cr:1, mr:1, idx:2.4, idxDec:.7, idxSus:.25, p:{attack:.003,decay:2.2,sustain:.3,release:.45,cutoff:7000,res:.6,envAmt:.15,width:0,glide:0,vol:.85} },
  { id:'organ',  cat:'Teclas',   name:'Órgano',            type:'organ', p:{attack:.008,decay:.2,sustain:1,release:.08,cutoff:8000,res:.3,envAmt:0,width:0,glide:0,vol:.55} },
  { id:'strings',cat:'Orquesta', name:'Cuerdas',           type:'sub', osc:[{w:'sawtooth',uni:5,g:.5},{w:'sawtooth',det:4,uni:3,g:.3}], p:{attack:.35,decay:.6,sustain:.85,release:.9,cutoff:3200,res:.7,envAmt:.12,width:16,glide:0,vol:.6} },
  { id:'brass',  cat:'Orquesta', name:'Metales',           type:'sub', osc:[{w:'sawtooth',uni:3,g:.6},{w:'square',oct:-1,g:.15}], p:{attack:.045,decay:.35,sustain:.7,release:.25,cutoff:850,res:1.6,envAmt:.62,width:8,glide:0,vol:.6} },
  { id:'choir',  cat:'Orquesta', name:'Coro "Aah"',        type:'choir', p:{attack:.28,decay:.6,sustain:.85,release:.8,cutoff:6000,res:.4,envAmt:.05,width:12,glide:0,vol:.75} },
  { id:'flute',  cat:'Orquesta', name:'Flauta',            type:'flute', p:{attack:.06,decay:.3,sustain:.85,release:.22,cutoff:7000,res:.3,envAmt:.1,width:0,glide:0,vol:.75} },
  { id:'pad',    cat:'Sintes',   name:'Pad atmosférico',   type:'sub', osc:[{w:'sawtooth',uni:4,g:.4},{w:'square',oct:-1,g:.18}], noise:.02, p:{attack:1.1,decay:1,sustain:.8,release:2.2,cutoff:1400,res:2,envAmt:.35,width:22,glide:0,vol:.6} },
  { id:'supersaw',cat:'Sintes',  name:'Supersaw (trance)', type:'sub', osc:[{w:'sawtooth',uni:7,g:.45}], p:{attack:.008,decay:.4,sustain:.8,release:.4,cutoff:5200,res:1,envAmt:.25,width:28,glide:0,vol:.55} },
  { id:'pluck',  cat:'Sintes',   name:'Pluck / arpa',      type:'ks', p:{attack:.001,decay:1.6,sustain:.25,release:.35,cutoff:6500,res:.6,envAmt:.3,width:0,glide:0,vol:.9} },
  { id:'bell',   cat:'Sintes',   name:'Campana FM',        type:'fm', cr:1, mr:3.5, idx:4, idxDec:1.2, idxSus:.08, p:{attack:.002,decay:2.8,sustain:.08,release:1.2,cutoff:12000,res:.3,envAmt:0,width:0,glide:0,vol:.7} },
  { id:'chip',   cat:'Sintes',   name:'Chip 8-bit',        type:'sub', osc:[{w:'pulse',g:.5}], p:{attack:.002,decay:.2,sustain:.6,release:.05,cutoff:14000,res:0,envAmt:0,width:0,glide:0,vol:.45} },
  { id:'subbass',cat:'Bajos',    name:'Bajo sub',          type:'sub', mono:true, osc:[{w:'sine',g:.9},{w:'triangle',g:.3}], p:{attack:.005,decay:.3,sustain:.9,release:.15,cutoff:600,res:.5,envAmt:.1,width:0,glide:.03,vol:.95} },
  { id:'acid',   cat:'Bajos',    name:'Bajo ácido 303',    type:'sub', mono:true, osc:[{w:'sawtooth',g:.8}], p:{attack:.003,decay:.25,sustain:.15,release:.08,cutoff:300,res:16,envAmt:.75,width:0,glide:.07,vol:.7} },
  { id:'reese',  cat:'Bajos',    name:'Bajo Reese (DnB)',  type:'sub', mono:true, osc:[{w:'sawtooth',det:-14,g:.45},{w:'sawtooth',det:14,g:.45},{w:'sine',oct:-1,g:.5}], p:{attack:.01,decay:.5,sustain:.9,release:.2,cutoff:750,res:3,envAmt:.2,width:0,glide:.05,vol:.7} },
  { id:'wobble', cat:'Bajos',    name:'Wobble (dubstep)',  type:'sub', mono:true, osc:[{w:'sawtooth',uni:3,g:.5},{w:'square',oct:-1,g:.3}], lfo:{dest:'filter',rate:'1/8',depth:.8}, p:{attack:.005,decay:.3,sustain:.95,release:.15,cutoff:500,res:8,envAmt:.1,width:10,glide:.04,vol:.65} },
];
const BANK_COLORS = ['#ff4f8b','#ffd23f','#2bd9c5','#4aa8ff'];

/* =====================================================================
   SONIDOS REALES (50 Best Free Synth Samples · LANDR)
   f: archivo · n: nombre · c: loop / bajo / shot · b: tempo · k: tonalidad
   r: nota raíz (MIDI) · bt: largo del loop en tiempos · fr: muestras a 44,1 kHz
   ===================================================================== */
const REAL = [
  {"f":"7b9-keyamin-120bpm.mp3","n":"Acorde 7b9 (multi)","c":"loop","b":120,"k":"Lam","r":69,"bt":32,"fr":705600},
  {"f":"softjunochords-2bar-keybmaj-61bpm.mp3","n":"Acordes Juno suaves","c":"loop","b":61,"k":"Si","r":71,"bt":8,"fr":347016},
  {"f":"ob-6chords-keyfmin-123bpm.mp3","n":"Acordes OB-6","c":"loop","b":125.0,"k":"Fam","r":65,"bt":32,"fr":677376},
  {"f":"prophet-chords-loop-glued-100bpm.mp3","n":"Acordes Prophet","c":"loop","b":100,"k":null,"r":60,"bt":16,"fr":423360},
  {"f":"arp-loop-keycmin-124bpm.mp3","n":"Arpegio","c":"loop","b":124,"k":"Dom","r":60,"bt":32,"fr":682838},
  {"f":"brighterday-8bar-keybmin-132bpm.mp3","n":"Brighter Day","c":"loop","b":132,"k":"Sim","r":71,"bt":32,"fr":641455},
  {"f":"edptk-celestial-1-keyf-min-120bpm.mp3","n":"Celestial","c":"loop","b":120,"k":"Fa#m","r":66,"bt":32,"fr":705600},
  {"f":"dr3-synth-loop-17-wet-140-bm.mp3","n":"DR3 sinte húmedo","c":"loop","b":140,"k":"Sim","r":71,"bt":16,"fr":302400},
  {"f":"gallophorse-4bar-keyamin-127bpm.mp3","n":"Galope","c":"loop","b":127,"k":"Lam","r":69,"bt":16,"fr":333355},
  {"f":"juno-pad-keyebmin-105bpm.mp3","n":"Juno pad","c":"loop","b":105,"k":"Mibm","r":63,"bt":32,"fr":806400},
  {"f":"synth-lead-keyemin-70bpm.mp3","n":"Lead de sinte","c":"loop","b":70,"k":"Mim","r":64,"bt":16,"fr":604800},
  {"f":"lofi-house-synth-122-bpm-a.mp3","n":"Lo-fi house A","c":"loop","b":122,"k":"La","r":69,"bt":16,"fr":347016},
  {"f":"lofi-house-synth-122-bpm-g-001.mp3","n":"Lo-fi house G","c":"loop","b":122,"k":"Sol","r":67,"bt":16,"fr":347016},
  {"f":"mc-202-melody-5-125bpm.mp3","n":"MC-202 melodía 5","c":"loop","b":125,"k":null,"r":60,"bt":8,"fr":169344},
  {"f":"mc-202-melody-9-b-125bpm.mp3","n":"MC-202 melodía 9B","c":"loop","b":125,"k":null,"r":60,"bt":8,"fr":169344},
  {"f":"jazzfeezy-lp-melody-4bar-keyamin-123bpm.mp3","n":"Melodía Jazzfeezy 123","c":"loop","b":123,"k":"Lam","r":69,"bt":32,"fr":688390},
  {"f":"jazzfeezy-lp-melody-4bar-keyamin-94bpm.mp3","n":"Melodía Jazzfeezy 94","c":"loop","b":94,"k":"Lam","r":69,"bt":16,"fr":450383},
  {"f":"op1-damage-keyamin-137bpm.mp3","n":"OP-1 Damage","c":"loop","b":137,"k":"Lam","r":69,"bt":16,"fr":309022},
  {"f":"landr-sess-synth-organ-03-keycmaj-90bpm.mp3","n":"Órgano de sesión","c":"loop","b":90,"k":"Do","r":60,"bt":64,"fr":1881600},
  {"f":"otv-dream-keyc-min-140bpm.mp3","n":"OTV Dream","c":"loop","b":140,"k":"Do#m","r":61,"bt":32,"fr":604800},
  {"f":"cs-fs-synth-pad-rev-layered-gbmin-160bpm.mp3","n":"Pad en reversa","c":"loop","b":160,"k":"Fa#m","r":66,"bt":32,"fr":529200},
  {"f":"nm-chainsaw-pad-2-130bpm-amin.mp3","n":"Pad motosierra","c":"loop","b":130,"k":"Lam","r":69,"bt":32,"fr":651323},
  {"f":"ftf-watermelon-kiwi-pad-keygmaj-113bpm.mp3","n":"Pad Watermelon Kiwi","c":"loop","b":113,"k":"Sol","r":67,"bt":32,"fr":749310},
  {"f":"pads-andalusia-keyg-min-118bpm.mp3","n":"Pads Andalucía","c":"loop","b":118,"k":"Labm","r":68,"bt":64,"fr":1435119},
  {"f":"pads-banger-keyc-min-149bpm.mp3","n":"Pads Banger","c":"loop","b":149,"k":"Do#m","r":61,"bt":32,"fr":568269},
  {"f":"short-edsclusive-1-keyamin-138bpm.mp3","n":"Short 1","c":"loop","b":138,"k":"Lam","r":69,"bt":8,"fr":153391},
  {"f":"synth-2-banger-keyc-min-149bpm.mp3","n":"Sinte Banger","c":"loop","b":149,"k":"Do#m","r":61,"bt":32,"fr":568269},
  {"f":"l-as-05-synth-phaser-keyamin-122bpm.mp3","n":"Sinte con phaser","c":"loop","b":122,"k":"Lam","r":69,"bt":16,"fr":347017},
  {"f":"horn-synth-loop-keyamin-127bpm.mp3","n":"Sinte trompeta","c":"loop","b":127,"k":"Lam","r":69,"bt":8,"fr":166677},
  {"f":"haviitz-sixfeet-synthfx-4bar-keygmin-87bpm.mp3","n":"Six Feet · efectos","c":"loop","b":87,"k":"Solm","r":67,"bt":16,"fr":486621},
  {"f":"start-1-edsclusive-keyamin-162bpm.mp3","n":"Start 1","c":"loop","b":162,"k":"Lam","r":69,"bt":32,"fr":522667},
  {"f":"whitesnd-01b-keyf-min-120bpm.mp3","n":"White Sound 01B","c":"loop","b":120,"k":"Fa#m","r":66,"bt":16,"fr":352800},
  {"f":"yelp-1-edsclusive-keyf-min-138bpm.mp3","n":"Yelp","c":"loop","b":138,"k":"Fa#m","r":66,"bt":16,"fr":306783},
  {"f":"jazzfeezy-lp-melody-4bar-keycmin-130bpm.mp3","n":"Bajo melódico Jazzfeezy","c":"bajo","b":130,"k":"Dom","r":60,"bt":32,"fr":651323},
  {"f":"juno-60-bass-133-f-125bpm.mp3","n":"Juno 60 · bajo 133","c":"bajo","b":125,"k":"Fa#","r":66,"bt":16,"fr":338688},
  {"f":"juno-60-bass-86-bb-125bpm.mp3","n":"Juno 60 · bajo 86","c":"bajo","b":125,"k":"Sib","r":70,"bt":8,"fr":169344},
  {"f":"chord-1-g.mp3","n":"Acorde 1","c":"shot","b":null,"k":"Sol","r":67,"bt":null,"fr":54557},
  {"f":"chord-2-f.mp3","n":"Acorde 2","c":"shot","b":null,"k":"Fa#","r":66,"bt":null,"fr":45268},
  {"f":"synth-chord-lead1-cmaj7.mp3","n":"Acorde lead Do maj7","c":"shot","b":null,"k":"Do","r":60,"bt":null,"fr":360144},
  {"f":"coy-crawlers-synth-105bpm-g.mp3","n":"Crawlers","c":"shot","b":105,"k":"Sol","r":67,"bt":null,"fr":201600},
  {"f":"l-phrase-musical-001-keydmin-123bpm.mp3","n":"Frase 001","c":"shot","b":123,"k":"Rem","r":62,"bt":null,"fr":515831},
  {"f":"l-phrase-musical-016-keycmin-123bpm.mp3","n":"Frase 016","c":"shot","b":123,"k":"Dom","r":60,"bt":null,"fr":214660},
  {"f":"l-phrase-musical-017-dmin-123bpm.mp3","n":"Frase 017","c":"shot","b":123,"k":"Rem","r":62,"bt":null,"fr":313774},
  {"f":"l-phrase-musical-022-keyamin-124bpm.mp3","n":"Frase 022","c":"shot","b":124,"k":"Lam","r":69,"bt":null,"fr":42563},
  {"f":"l-phrase-musical-024-120bpm.mp3","n":"Frase 024","c":"shot","b":120,"k":null,"r":60,"bt":null,"fr":203904},
  {"f":"pad-1-ebmaj7.mp3","n":"Pad Mib maj7","c":"shot","b":null,"k":"Mib","r":63,"bt":null,"fr":441000},
  {"f":"cautionpluck-c.mp3","n":"Pluck Caution","c":"shot","b":null,"k":"Do","r":60,"bt":null,"fr":229340},
  {"f":"soundtrack-bmaj-bmin-120bpm.mp3","n":"Soundtrack","c":"shot","b":120,"k":"Si","r":71,"bt":null,"fr":705600},
  {"f":"steel-stab-one-shot-d.mp3","n":"Stab metálico","c":"shot","b":null,"k":"Re","r":62,"bt":null,"fr":77175},
  {"f":"wt-fd-synth-matter-c.mp3","n":"Synth Matter","c":"shot","b":null,"k":"Do","r":60,"bt":null,"fr":230136}
];
const REAL_CATS = { loop:'Loops de sinte', bajo:'Bajos', shot:'One-shots y frases' };
const REAL_P = { attack:.002, decay:1, sustain:1, release:.3, cutoff:18000, res:0, envAmt:0, width:0, glide:0, vol:.9 };
const REAL_PRESETS = REAL.map((r, i) => ({ id:'real' + i, cat:'Reales', name:r.n, type:'real', real:r, ri:i, p:REAL_P }));

/* =====================================================================
   ESTADO
   ===================================================================== */
const S = {
  inst: store.get('inst', 'piano'),             // id de preset o 'bank0'..'bank3'
  P: null,                                      // parámetros de forma del sonido
  oct: store.get('oct', 4),
  hold: false,
  bpm: store.get('bpm', 124),
  fx: Object.assign({ rev:.22, revSize:2.6, delay:.15, fb:.38, delayDiv:'1/8.', chorus:.15, drive:0, bits:16, down:1, master:.8, synth:.8, samp:.9, drums:.85 }, store.get('fx', {})),
  lfo: Object.assign({ dest:'off', rate:'1/4', depth:.5 }, store.get('lfo', {})),
  arp: Object.assign({ on:false, mode:'up', rate:'1/16', oct:2, gate:.6, latch:false, swing:0 }, store.get('arp', {}), { notes:[], pressed:new Set(), i:0, dir:1, next:null }),
  realSync: store.get('realSync', true), realCat: store.get('realCat', 'loop'), ritLoop: store.get('ritLoop', ''),
  seq: { playing:false, step:0, next:0, origin:0, swing:store.get('swing', .12), kit:store.get('kit','808'), pat:store.get('pat', null), mutes:new Set(store.get('mutes', [])) },
};
const presetById = id => PRESETS.find(p => p.id === id) || REAL_PRESETS.find(p => p.id === id);
S.P = Object.assign({}, (presetById(S.inst) || PRESETS[0]).p, store.get('P', {}));

/* =====================================================================
   AUDIO: grafo principal
   ===================================================================== */
let ctx = null; const A = {};
let noiseBuf = null, pulseWave = null;
function makeIR(seconds){
  const sr = ctx.sampleRate, len = Math.floor(sr * seconds), b = ctx.createBuffer(2, len, sr);
  for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); for (let i = 0; i < len; i++){ const t = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.4) * (i < sr * .01 ? i / (sr * .01) : 1); } }
  return b;
}
function driveCurve(k){ const n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++){ const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * (1 + k * 18)) / Math.tanh(1 + k * 18); } return c; }
const divBeats = d => ({ '1/1':4, '1/2':2, '1/4':1, '1/8':.5, '1/16':.25, '1/32':.125, '1/4T':2/3, '1/8T':1/3, '1/16T':1/6, '1/8.':.75 })[d] || .25;

let initP = null;
function initAudio(){
  if (initP){ if (ctx && ctx.state !== 'running') ctx.resume(); return initP; }
  initP = buildAudio(); return initP;
}
async function buildAudio(){
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint:'interactive' });
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  { const n = 32, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * .25); pulseWave = ctx.createPeriodicWave(re, im); }

  // Salida
  A.master = ctx.createGain();
  A.limiter = ctx.createDynamicsCompressor(); A.limiter.threshold.value = -6; A.limiter.knee.value = 6; A.limiter.ratio.value = 12; A.limiter.attack.value = .003; A.limiter.release.value = .15;
  A.analyser = ctx.createAnalyser(); A.analyser.fftSize = 1024;
  A.recDest = ctx.createMediaStreamDestination ? ctx.createMediaStreamDestination() : null;
  A.master.connect(A.limiter); A.limiter.connect(A.analyser); A.analyser.connect(ctx.destination); if (A.recDest) A.limiter.connect(A.recDest);

  // Buses de instrumentos
  A.inst = ctx.createGain(); A.samp = ctx.createGain(); A.drums = ctx.createGain();
  A.trem = ctx.createGain(); A.inst.connect(A.trem);
  A.pre = ctx.createGain(); A.trem.connect(A.pre); A.samp.connect(A.pre);

  // Distorsión
  A.drive = ctx.createWaveShaper(); A.drive.oversample = '4x'; A.driveWet = ctx.createGain(); A.driveDry = ctx.createGain();
  A.post = ctx.createGain();
  A.pre.connect(A.driveDry); A.driveDry.connect(A.post); A.pre.connect(A.drive); A.drive.connect(A.driveWet); A.driveWet.connect(A.post);

  // Lo-fi (bitcrusher) con AudioWorklet si existe
  A.crushIn = A.post; A.chorusIn = ctx.createGain();
  A.crushDry = ctx.createGain(); A.post.connect(A.crushDry); A.crushDry.connect(A.chorusIn);
  try {
    const code = `class C extends AudioWorkletProcessor{static get parameterDescriptors(){return[{name:'bits',defaultValue:16,minValue:2,maxValue:16},{name:'down',defaultValue:1,minValue:1,maxValue:40}]}
    constructor(){super();this.h=[0,0];this.c=[0,0]}process(i,o,p){const inp=i[0],out=o[0];const bits=p.bits[0],down=Math.max(1,Math.round(p.down[0]));const st=Math.pow(.5,bits-1);
    for(let ch=0;ch<out.length;ch++){const x=inp&&(inp[ch]||inp[0]);const y=out[ch];if(!x){y.fill(0);continue}let c=this.c[ch],h=this.h[ch];
    for(let n=0;n<y.length;n++){if(c<=0){h=Math.round(x[n]/st)*st;c+=down}c--;y[n]=h}this.c[ch]=c;this.h[ch]=h}return true}}registerProcessor('vs-crush',C);`;
    const url = URL.createObjectURL(new Blob([code], { type:'application/javascript' }));
    await ctx.audioWorklet.addModule(url);
    A.crush = new AudioWorkletNode(ctx, 'vs-crush', { outputChannelCount:[2] });
    A.crushWet = ctx.createGain(); A.post.connect(A.crush); A.crush.connect(A.crushWet); A.crushWet.connect(A.chorusIn);
  } catch (e) { A.crush = null; }

  // Chorus estéreo
  A.fxOut = ctx.createGain();
  A.chorusDry = ctx.createGain(); A.chorusIn.connect(A.chorusDry); A.chorusDry.connect(A.fxOut);
  A.chorusWet = ctx.createGain();
  const merger = ctx.createChannelMerger(2);
  [0, 1].forEach(ch => {
    const d = ctx.createDelay(.05); d.delayTime.value = ch ? .019 : .013;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = ch ? .63 : .47; lg.gain.value = .0035;
    lfo.connect(lg); lg.connect(d.delayTime); lfo.start();
    A.chorusIn.connect(d); d.connect(merger, 0, ch);
  });
  merger.connect(A.chorusWet); A.chorusWet.connect(A.fxOut);
  A.fxOut.connect(A.master);

  // Eco ping-pong
  A.delaySend = ctx.createGain(); A.fxOut.connect(A.delaySend);
  A.dL = ctx.createDelay(4); A.dR = ctx.createDelay(4); A.dFb = ctx.createGain(); A.dTone = ctx.createBiquadFilter(); A.dTone.type = 'lowpass'; A.dTone.frequency.value = 4500;
  const dm = ctx.createChannelMerger(2);
  A.delaySend.connect(A.dTone); A.dTone.connect(A.dL); A.dL.connect(A.dR); A.dR.connect(A.dFb); A.dFb.connect(A.dTone);
  A.dL.connect(dm, 0, 0); A.dR.connect(dm, 0, 1); dm.connect(A.master);

  // Reverb
  A.revSend = ctx.createGain(); A.fxOut.connect(A.revSend);
  A.drumRev = ctx.createGain(); A.drumRev.gain.value = .12; A.drums.connect(A.drumRev); A.drumRev.connect(A.revSend);
  A.conv = ctx.createConvolver(); A.conv.buffer = makeIR(S.fx.revSize); A.revSend.connect(A.conv); A.conv.connect(A.master);
  A.drums.connect(A.master);

  // LFO global
  A.lfo = ctx.createOscillator(); A.lfo.type = 'sine';
  A.lfoFilter = ctx.createGain(); A.lfoPitch = ctx.createGain(); A.lfoAmp = ctx.createGain();
  A.lfo.connect(A.lfoFilter); A.lfo.connect(A.lfoPitch); A.lfo.connect(A.lfoAmp); A.lfoAmp.connect(A.trem.gain);
  A.lfo.start();

  applyFx(); applyLfo(); buildBass();
  requestAnimationFrame(drawScope);
  setInterval(tick, 25);
}
function applyFx(){
  if (!ctx) return;
  const f = S.fx, t = ctx.currentTime;
  A.master.gain.setTargetAtTime(f.master, t, .02);
  A.inst.gain.value = f.synth; A.samp.gain.value = f.samp; A.drums.gain.value = f.drums;
  A.revSend.gain.setTargetAtTime(f.rev, t, .02);
  A.delaySend.gain.setTargetAtTime(f.delay, t, .02); A.dFb.gain.setTargetAtTime(Math.min(.85, f.fb), t, .02);
  const dt = clamp(60 / S.bpm * divBeats(f.delayDiv), .02, 2); A.dL.delayTime.setTargetAtTime(dt / 2, t, .05); A.dR.delayTime.setTargetAtTime(dt / 2, t, .05);
  A.chorusWet.gain.value = f.chorus * .9; A.chorusDry.gain.value = 1 - f.chorus * .3;
  A.drive.curve = driveCurve(f.drive); A.driveWet.gain.value = f.drive > .01 ? .7 : 0; A.driveDry.gain.value = f.drive > .01 ? .35 * (1 - f.drive) : 1;
  const lofi = A.crush && (f.bits < 15.5 || f.down > 1.5);
  if (A.crush){ A.crush.parameters.get('bits').value = f.bits; A.crush.parameters.get('down').value = f.down; A.crushWet.gain.value = lofi ? 1 : 0; }
  A.crushDry.gain.value = lofi ? 0 : 1;
}
function applyLfo(){
  if (!ctx) return;
  const L = S.lfo, t = ctx.currentTime;
  const rate = L.rate === 'free' ? 5.5 : (S.bpm / 60) / divBeats(L.rate);
  A.lfo.frequency.setTargetAtTime(rate, t, .02);
  A.lfoFilter.gain.value = L.dest === 'filter' ? L.depth * 3600 : 0;   // en cents sobre el filtro
  A.lfoPitch.gain.value = L.dest === 'pitch' ? L.depth * 60 : 0;       // en cents
  A.lfoAmp.gain.value = L.dest === 'amp' ? L.depth * .5 : 0;
  A.trem.gain.value = L.dest === 'amp' ? 1 - L.depth * .5 : 1;
}

/* =====================================================================
   VOCES DEL SINTETIZADOR
   ===================================================================== */
const voices = [];          // voces activas
const ksCache = new Map();
function ksBuffer(note){
  if (ksCache.has(note)) return ksCache.get(note);
  const sr = ctx.sampleRate, f = mtof(note), len = Math.floor(sr * 3), N = Math.max(2, Math.round(sr / f)), out = new Float32Array(len);
  const decay = .996 - Math.min(.01, f / 120000); let prev = 0;
  for (let i = 0; i < N; i++){ const r = Math.random() * 2 - 1; prev = prev * .45 + r * .55; out[i] = prev; }
  for (let i = N; i < len; i++) out[i] = decay * .5 * (out[i - N] + out[i - N - 1 >= 0 ? i - N - 1 : 0]);
  let pk = 0; for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(out[i])); for (let i = 0; i < len; i++) out[i] /= pk || 1;
  const b = ctx.createBuffer(1, len, sr); b.copyToChannel(out, 0); ksCache.set(note, b); return b;
}
function addOsc(v, type, freq, gain, dest, detune = 0, pan = 0){
  const o = ctx.createOscillator();
  if (type === 'pulse') o.setPeriodicWave(pulseWave); else o.type = type;
  o.frequency.value = freq; o.detune.value = detune;
  const g = ctx.createGain(); g.gain.value = gain;
  o.connect(g);
  if (pan && ctx.createStereoPanner){ const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(dest); } else g.connect(dest);
  A.lfoPitch.connect(o.detune);
  v.src.push(o); v.freqs.push({ param:o.frequency, ratio:freq / mtof(v.note) });
  return { o, g };
}
function addNoise(v, gain, dest, filterType, freq, q){
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const g = ctx.createGain(); g.gain.value = gain;
  if (filterType){ const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; if (q) f.Q.value = q; s.connect(f); f.connect(g); } else s.connect(g);
  g.connect(dest); v.src.push(s); return g;
}

// Construye la fuente según el tipo de preset; todo pasa por el filtro (vf) y el amplificador (va) de la voz
function buildSource(v, pr, t){
  const n = v.note, f = mtof(n), P = S.P, src = v.vf;
  switch (pr.type){
    case 'sub': {
      for (const o of pr.osc){
        const u = o.uni || 1, fr = f * Math.pow(2, o.oct || 0);
        for (let k = 0; k < u; k++){
          const spread = u > 1 ? (k / (u - 1) - .5) * 2 : 0;
          addOsc(v, o.w, fr, o.g / Math.sqrt(u), src, (o.det || 0) + spread * P.width, spread * .7);
        }
      }
      if (pr.noise) addNoise(v, pr.noise, src);
      break;
    }
    case 'fm': {
      const car = addOsc(v, 'sine', f * pr.cr, 1, src).o;
      const mod = ctx.createOscillator(); mod.frequency.value = f * pr.mr;
      const mg = ctx.createGain(); const peak = f * pr.mr * pr.idx * (.5 + .7 * v.vel);
      mg.gain.setValueAtTime(peak, t); mg.gain.setTargetAtTime(peak * pr.idxSus, t, pr.idxDec / 3);
      mod.connect(mg); mg.connect(car.frequency); v.src.push(mod); v.freqs.push({ param:mod.frequency, ratio:pr.mr * f / mtof(n) });
      if (pr.id === 'epiano'){ const tine = addOsc(v, 'sine', f * 7.1, .08 * v.vel, src); tine.g.gain.setTargetAtTime(0, t, .05); }
      break;
    }
    case 'piano': {
      const dec = clamp(7 * Math.pow(110 / f, .55), .7, 6);
      [[1,1],[2,.45],[3,.22],[4,.12],[5,.06],[6,.035],[7,.02]].forEach(([k, a]) => {
        const fr = f * k * (1 + 3.5e-4 * k * k); if (fr > 16000) return;
        const { g } = addOsc(v, 'sine', fr, a, src); g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(a * .18, t, dec / (k * 1.25));
      });
      addOsc(v, 'sine', f * 1.0012, .25, src);
      const h = addNoise(v, .25 * v.vel, src, 'bandpass', Math.min(9000, f * 6), 1.2); h.gain.setValueAtTime(.25 * v.vel, t); h.gain.setTargetAtTime(0, t, .012);
      break;
    }
    case 'organ': {
      [[.5,.45],[1,1],[1.5,.35],[2,.65],[3,.3],[4,.35],[6,.12],[8,.16]].forEach(([k, a]) => { if (f * k < 14000) addOsc(v, 'sine', f * k, a * .5, src, k === 1 ? 0 : 1.5); });
      const c = addNoise(v, .12, src, 'highpass', 2000); c.gain.setValueAtTime(.12, t); c.gain.setTargetAtTime(0, t, .004);
      break;
    }
    case 'ks': {
      const b = ctx.createBufferSource(); b.buffer = ksBuffer(n); b.connect(src); if (b.detune) A.lfoPitch.connect(b.detune);
      v.src.push(b); v.noFreq = true;
      break;
    }
    case 'choir': {
      const bus = ctx.createGain(); bus.gain.value = .9;
      for (let k = 0; k < 3; k++) addOsc(v, 'sawtooth', f, .33, bus, (k - 1) * P.width * .6, (k - 1) * .5);
      [[730,1,9],[1090,.55,10],[2440,.28,12],[3400,.12,12]].forEach(([fr, a, q]) => { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fr; bp.Q.value = q; const g = ctx.createGain(); g.gain.value = a * 2.2; bus.connect(bp); bp.connect(g); g.connect(src); });
      addOsc(v, 'sine', f, .18, src);
      break;
    }
    case 'flute': {
      addOsc(v, 'sine', f, .8, src); addOsc(v, 'sine', f * 2, .12, src); addOsc(v, 'triangle', f * 3, .03, src);
      addNoise(v, .05, src, 'bandpass', f * 2, 1.5);
      const ch = addNoise(v, .3, src, 'bandpass', f * 3, 2); ch.gain.setValueAtTime(.3 * v.vel, t); ch.gain.setTargetAtTime(.0, t, .03);
      break;
    }
    case 'real': {
      const r = pr.real, buf = realReady(r); if (!buf){ realLoad(r).catch(() => {}); return; }
      const s = ctx.createBufferSource(); s.buffer = buf;
      s.playbackRate.value = Math.pow(2, (n - r.r) / 12); if (s.detune) A.lfoPitch.connect(s.detune);
      const lead = realLead(r, buf);
      if (r.c !== 'shot'){ s.loop = true; s.loopStart = lead; s.loopEnd = Math.min(buf.duration, lead + (r.bt ? r.bt * 60 / r.b : buf.duration)); }
      s.connect(src); v.src.push(s); v.noFreq = true; v.offset = lead;
      if (r.c === 'shot'){ v.oneshot = false; }
      break;
    }
    case 'sample': {
      const bk = banks[pr.bank]; const buf = bankBuffer(bk); if (!buf) return;
      const s = ctx.createBufferSource(); s.buffer = buf;
      const rate = Math.pow(2, ((bk.mode === 'oneshot' ? bk.root : n) - bk.root + bk.pitch) / 12);
      s.playbackRate.value = rate; if (s.detune) A.lfoPitch.connect(s.detune);
      if (bk.loop){ s.loop = true; s.loopStart = 0; s.loopEnd = buf.duration; }
      const g = ctx.createGain(); g.gain.value = bk.gain; s.connect(g); g.connect(src);
      v.src.push(s); v.noFreq = true; v.oneshot = bk.mode === 'oneshot' && !bk.loop; v.dur = buf.duration / rate;
      break;
    }
  }
}

function currentPreset(){
  if (S.inst.startsWith('bank')){ const i = +S.inst.slice(4); return { id:S.inst, type:'sample', bank:i, name:banks[i] ? banks[i].name : 'Sample', p:S.P }; }
  return presetById(S.inst) || PRESETS[0];
}

function voiceOn(note, vel = .8, t){
  const pr = currentPreset(), P = S.P;
  t = Math.max(t ?? ctx.currentTime, ctx.currentTime);
  // monofónico con glide
  if (pr.mono){
    const mv = voices.find(v => v.mono && !v.released);
    if (mv){
      mv.note = note; mv.stack.push(note);
      const gl = Math.max(.001, P.glide);
      for (const fq of mv.freqs) fq.param.setTargetAtTime(mtof(note) * fq.ratio, t, gl / 3);
      return mv;
    }
  }
  if (voices.length > 28){ const old = voices.find(v => v.released) || voices[0]; killVoice(old, t); }
  const v = { note, vel, src:[], freqs:[], released:false, mono:!!pr.mono, stack:[note], t0:t };
  v.vf = ctx.createBiquadFilter(); v.vf.type = 'lowpass'; v.vf.Q.value = P.res;
  v.va = ctx.createGain(); v.va.gain.value = 0;
  v.vf.connect(v.va); v.va.connect(A.inst);
  A.lfoFilter.connect(v.vf.detune);
  buildSource(v, pr, t);
  if (!v.src.length){ v.va.disconnect(); return null; }
  // envolvente del filtro (sigue la tecla)
  const base = clamp(P.cutoff * Math.pow(2, (note - 60) / 24), 30, 20000), peak = clamp(base * Math.pow(2, P.envAmt * 5), 30, 20000);
  const fA = Math.max(.003, P.attack), fq = v.vf.frequency;
  fq.setValueAtTime(base, t); fq.linearRampToValueAtTime(peak, t + fA); fq.setTargetAtTime(base + (peak - base) * P.sustain, t + fA, Math.max(.01, P.decay / 3));
  // envolvente de amplitud
  const lvl = (.25 + .75 * vel) * P.vol * .5, g = v.va.gain;
  g.setValueAtTime(0, t); g.linearRampToValueAtTime(lvl, t + Math.max(.002, P.attack)); g.setTargetAtTime(lvl * P.sustain, t + Math.max(.002, P.attack), Math.max(.01, P.decay / 3));
  v.lvl = lvl;
  for (const s of v.src) s.start(t, v.offset || 0);
  if (v.oneshot){ const end = t + v.dur; for (const s of v.src) try { s.stop(end + .02); } catch {} v.released = true; v.end = end; }
  v.src[0].onended = () => { try { v.va.disconnect(); } catch {} const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); };
  voices.push(v);
  return v;
}
function voiceOff(note, t){
  t = Math.max(t ?? ctx.currentTime, ctx.currentTime);
  for (const v of voices){
    if (v.released) continue;
    if (v.mono){
      const i = v.stack.lastIndexOf(note); if (i < 0) continue;
      v.stack.splice(i, 1);
      if (v.stack.length){ const nn = v.stack[v.stack.length - 1]; v.note = nn; for (const fq of v.freqs) fq.param.setTargetAtTime(mtof(nn) * fq.ratio, t, Math.max(.001, S.P.glide) / 3); continue; }
    } else if (v.note !== note) continue;
    releaseVoice(v, t);
  }
}
function releaseVoice(v, t){
  if (v.released) return; v.released = true;
  const R = Math.max(.01, S.P.release), g = v.va.gain;
  if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); }
  g.setTargetAtTime(0, t, R / 4);
  const end = t + R * 1.6 + .05;
  for (const s of v.src) try { s.stop(end); } catch {}
}
function killVoice(v, t){ try { v.va.gain.cancelScheduledValues(t); v.va.gain.setTargetAtTime(0, t, .005); for (const s of v.src) s.stop(t + .03); } catch {} v.released = true; const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); }
function allNotesOff(){ if (!ctx) return; const t = ctx.currentTime; for (const v of [...voices]) releaseVoice(v, t); }

/* =====================================================================
   ENTRADA DE NOTAS (teclado, MIDI, arpegiador, hold)
   ===================================================================== */
const held = new Set(), sustained = new Set();
function noteOn(note, vel = .8){
  initAudio().then(() => {
    markKey(note, true);
    if (S.arp.on){
      const a = S.arp;
      if (a.latch && a.pressed.size === 0) a.notes = [];
      a.pressed.add(note); if (!a.notes.includes(note)) a.notes.push(note);
      a.vel = vel; return;
    }
    held.add(note); sustained.delete(note);
    voiceOn(note, vel);
  });
}
function noteOff(note){
  if (!ctx) return;
  markKey(note, false);
  if (S.arp.on){ const a = S.arp; a.pressed.delete(note); if (!a.latch){ a.notes = a.notes.filter(n => n !== note); } return; }
  held.delete(note);
  if (S.hold){ sustained.add(note); return; }
  voiceOff(note);
}
function setHold(on){
  S.hold = on; $('#holdBtn').setAttribute('aria-pressed', on);
  if (!on && ctx){ for (const n of sustained) if (!held.has(n)) voiceOff(n); sustained.clear(); }
  lcd();
}

/* =====================================================================
   SAMPLER (bancos A–D)
   ===================================================================== */
const banks = [null, null, null, null];
const SR = 44100;
function fac(name, root, mode, data, extra = {}){ return Object.assign({ name, data, sr:SR, start:0, end:1, rev:false, loop:false, root, mode, gain:.9, pitch:0 }, extra); }
function normalize(d, pk = .95){ let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); if (m > 0) for (let i = 0; i < d.length; i++) d[i] *= pk / m; return d; }
function bp(d, f, q, sr = SR){ // filtro pasa banda (RBJ) en JS
  const w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
  const out = new Float32Array(d.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < d.length; i++){ const x = d[i], y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2; out[i] = y; x2 = x1; x1 = x; y2 = y1; y1 = y; } return out;
}
function factorySamples(){
  // A · Golpe de orquesta (C mayor)
  { const n = Math.floor(SR * 1.3), d = new Float32Array(n), notes = [48,55,60,64,67,72,76];
    for (const m of notes) for (const dt of [-6, 6]){ const f = mtof(m) * Math.pow(2, dt / 1200); let ph = Math.random(); for (let i = 0; i < n; i++){ ph += f / SR; ph -= Math.floor(ph); d[i] += (2 * ph - 1) * .12; } }
    let lp = 0; for (let i = 0; i < n; i++){ const t = i / SR, env = Math.min(1, t / .004) * Math.exp(-t * 3.2); const nz = (Math.random() * 2 - 1) * Math.exp(-t * 30) * .6; lp += (d[i] + nz - lp) * (.35 * Math.exp(-t * 1.5) + .05); d[i] = lp * env; }
    banks[0] = fac('Golpe de orquesta', 60, 'teclado', normalize(d)); }
  // B · Voz "Aah" (La3)
  { const n = Math.floor(SR * 1.6), src = new Float32Array(n), f0 = 220; let ph = 0;
    for (let i = 0; i < n; i++){ const t = i / SR, vib = 1 + .012 * Math.sin(2 * Math.PI * 5.2 * t) * Math.min(1, t / .4); ph += f0 * vib / SR; ph -= Math.floor(ph); src[i] = Math.pow(1 - ph, 3) * 2 - .5 + (Math.random() * 2 - 1) * .02; }
    const d = new Float32Array(n); [[730,1,8],[1090,.5,9],[2440,.25,10],[3400,.1,10]].forEach(([f, a, q]) => { const y = bp(src, f, q); for (let i = 0; i < n; i++) d[i] += y[i] * a; });
    for (let i = 0; i < n; i++){ const t = i / SR; d[i] *= Math.min(1, t / .08) * (t > 1.35 ? Math.max(0, 1 - (t - 1.35) / .25) : 1); }
    banks[1] = fac('Voz "Aah"', 57, 'teclado', normalize(d)); }
  // C · Bajo 808 (La1)
  { const n = Math.floor(SR * 1.6), d = new Float32Array(n); let ph = 0;
    for (let i = 0; i < n; i++){ const t = i / SR, f = 55 * (1 + 1.8 * Math.exp(-t * 30)); ph += f / SR; d[i] = Math.tanh(Math.sin(2 * Math.PI * ph) * 1.8) * Math.min(1, t / .002) * Math.exp(-t * 1.6); }
    banks[2] = fac('Bajo 808', 33, 'teclado', normalize(d)); }
  // D · Riser (subida de ruido)
  { const n = Math.floor(SR * 2.2), d = new Float32Array(n); let lp = 0, ph = 0;
    for (let i = 0; i < n; i++){ const t = i / SR, k = t / 2.2, fc = 200 * Math.pow(40, k); lp += ((Math.random() * 2 - 1) - lp) * Math.min(1, 2 * Math.PI * fc / SR); ph += (120 * Math.pow(8, k)) / SR; ph -= Math.floor(ph);
      d[i] = (lp * .8 + (2 * ph - 1) * .15) * Math.pow(k, 1.6) * (t > 2.15 ? Math.max(0, 1 - (t - 2.15) / .05) : 1); }
    banks[3] = fac('Riser', 60, 'oneshot', normalize(d)); }
}
function bankBuffer(bk){
  if (!bk || !bk.data || !ctx) return null;
  if (bk.cache && bk.cache.ctx === ctx) return bk.cache.buf;
  const a = Math.floor(bk.start * bk.data.length), b = Math.max(a + 32, Math.floor(bk.end * bk.data.length));
  const seg = bk.data.slice(a, b); if (bk.rev) seg.reverse();
  const fade = Math.min(64, seg.length >> 2); for (let i = 0; i < fade; i++){ seg[i] *= i / fade; seg[seg.length - 1 - i] *= i / fade; }
  const buf = ctx.createBuffer(1, seg.length, bk.sr); buf.copyToChannel(seg, 0);
  bk.cache = { ctx, buf }; return buf;
}
const padSrc = [null, null, null, null];
function playPad(i, t, vel = .9){
  const bk = banks[i]; if (!bk) return;
  const buf = bankBuffer(bk); if (!buf) return;
  t = Math.max(t ?? ctx.currentTime, ctx.currentTime);
  if (padSrc[i]){ try { padSrc[i].g.gain.setTargetAtTime(0, t, .004); padSrc[i].s.stop(t + .03); } catch {} }
  const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = Math.pow(2, bk.pitch / 12);
  const g = ctx.createGain(); g.gain.value = bk.gain * (.4 + .6 * vel);
  s.connect(g); g.connect(A.samp); s.start(t);
  if (bk.loop){ s.loop = true; s.loopEnd = buf.duration; }
  padSrc[i] = { s, g };
  const el = $$('.pad')[i]; const delay = Math.max(0, (t - ctx.currentTime) * 1000);
  setTimeout(() => { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 120); }, delay);
}
function stopPad(i){ if (padSrc[i] && banks[i] && banks[i].loop && ctx){ try { padSrc[i].g.gain.setTargetAtTime(0, ctx.currentTime, .03); padSrc[i].s.stop(ctx.currentTime + .2); } catch {} padSrc[i] = null; } }

// IndexedDB para guardar las grabaciones
let dbp = null;
function db(){ return dbp ||= new Promise((res, rej) => { const r = indexedDB.open('vibra-sampler', 1); r.onupgradeneeded = () => r.result.createObjectStore('banks'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function saveBank(i){
  try { const d = await db(); const bk = banks[i]; const { cache, ...rest } = bk;
    await new Promise((res, rej) => { const tx = d.transaction('banks', 'readwrite'); tx.objectStore('banks').put(rest, i); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); } catch (e) {}
}
const saveBankSoon = (() => { const tm = {}; return i => { clearTimeout(tm[i]); tm[i] = setTimeout(() => saveBank(i), 500); }; })();
async function loadBanks(){
  try { const d = await db();
    await Promise.all([0,1,2,3].map(i => new Promise(res => { const r = d.transaction('banks').objectStore('banks').get(i); r.onsuccess = () => { if (r.result && r.result.data) banks[i] = r.result; res(); }; r.onerror = res; })));
  } catch (e) {}
}

// Procesa audio grabado o cargado: mono, recorte de silencio, calidad, normalización
function processRecorded(audioBuf, quality, maxSec){
  const sr = audioBuf.sampleRate, n = Math.min(audioBuf.length, Math.floor(sr * maxSec));
  let d = new Float32Array(n);
  for (let c = 0; c < audioBuf.numberOfChannels; c++){ const ch = audioBuf.getChannelData(c); for (let i = 0; i < n; i++) d[i] += ch[i] / audioBuf.numberOfChannels; }
  let pk = 0; for (const x of d) pk = Math.max(pk, Math.abs(x));
  if (pk < 1e-4) return null;
  const th = pk * .04; let a = 0, b = n - 1;
  while (a < n && Math.abs(d[a]) < th) a++; while (b > a && Math.abs(d[b]) < th * .5) b--;
  a = Math.max(0, a - Math.floor(sr * .008)); b = Math.min(n, b + Math.floor(sr * .06));
  d = d.slice(a, b);
  if (quality === 'sk'){ // SK-5: 9,4 kHz y 8 bits
    const k = Math.max(1, Math.round(sr / 9400)); let h = 0;
    for (let i = 0; i < d.length; i++){ if (i % k === 0) h = Math.round(d[i] * 127) / 127; d[i] = h; }
  }
  return { data:normalize(d), sr };
}

// Grabación (micrófono o salida de la app) con MediaRecorder
function pickMime(){ for (const m of ['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg']) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m; return ''; }
let bankRec = null;
async function recordBank(i){
  await initAudio();
  if (bankRec){ bankRec.stop(); return; }
  const src = $('#recSrc').value, q = $('#recQ').value;
  let stream;
  try {
    if (src === 'mic') stream = await navigator.mediaDevices.getUserMedia({ audio:{ echoCancellation:false, noiseSuppression:false, autoGainControl:false } });
    else stream = A.recDest.stream;
  } catch (e) { toast('No se pudo usar el micrófono. Revisa el permiso del navegador.'); return; }
  const mime = pickMime(), mr = new MediaRecorder(stream, mime ? { mimeType:mime } : undefined), chunks = [];
  mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const btn = $$('.bank')[i].querySelector('.recb'); const t0 = performance.now();
  const timer = setInterval(() => { const s = (performance.now() - t0) / 1000; btn.textContent = `■ Detener ${s.toFixed(1)} s`; if (s >= 10) mr.stop(); }, 100);
  btn.classList.add('on');
  bankRec = { stop:() => { if (mr.state !== 'inactive') mr.stop(); } };
  mr.onstop = async () => {
    clearInterval(timer); bankRec = null; btn.classList.remove('on'); btn.textContent = '● Grabar';
    if (src === 'mic') stream.getTracks().forEach(t => t.stop());
    try {
      const ab = await new Blob(chunks, { type:mr.mimeType || mime }).arrayBuffer();
      const dec = await ctx.decodeAudioData(ab);
      const r = processRecorded(dec, q, 10);
      if (!r){ toast('No se escuchó nada. Intenta de nuevo más cerca.'); return; }
      Object.assign(banks[i], { data:r.data, sr:r.sr, start:0, end:1, rev:false, cache:null, name:src === 'mic' ? `Grabación ${'ABCD'[i]}` : `Resampleo ${'ABCD'[i]}` });
      renderBank(i); saveBank(i); toast(`Banco ${'ABCD'[i]} listo: ${(r.data.length / r.sr).toFixed(1)} s`);
    } catch (e) { toast('No se pudo procesar la grabación.'); }
  };
  mr.start(100);
  toast(src === 'mic' ? 'Grabando del micrófono…' : 'Grabando lo que suena…');
}
async function loadFileToBank(i, file){
  await initAudio();
  try {
    const dec = await ctx.decodeAudioData(await file.arrayBuffer());
    const r = processRecorded(dec, $('#recQ').value, 20); if (!r){ toast('El archivo está en silencio.'); return; }
    Object.assign(banks[i], { data:r.data, sr:r.sr, start:0, end:1, rev:false, cache:null, name:file.name.replace(/\.[^.]+$/, '').slice(0, 24) });
    renderBank(i); saveBank(i); toast(`“${banks[i].name}” cargado en ${'ABCD'[i]}`);
  } catch (e) { toast('Formato de audio no compatible.'); }
}

/* =====================================================================
   SONIDOS REALES: carga, reproducción en loop y bancos
   ===================================================================== */
const realBufs = new Map();
function realReady(r){ const e = realBufs.get(r.f); return e && e.buf && e.ctx === ctx ? e.buf : null; }
function realLoad(r){
  const e = realBufs.get(r.f); if (e && e.ctx === ctx) return e.p;
  const p = fetch('assets/samples/' + r.f).then(res => { if (!res.ok) throw new Error(res.status); return res.arrayBuffer(); })
    .then(ab => new Promise((ok, ko) => ctx.decodeAudioData(ab, ok, ko)))
    .then(buf => { const x = realBufs.get(r.f); if (x) x.buf = buf; return buf; });
  realBufs.set(r.f, { ctx, p, buf:null });
  p.catch(() => realBufs.delete(r.f));
  return p;
}
// si el navegador no recorta el relleno del MP3, se salta al inicio real del sonido
function realLead(r, buf){ const extra = buf.length - r.fr * buf.sampleRate / 44100; return extra > 1000 ? 1105 / 44100 : 0; }
const RP = { src:null, g:null, i:-1, r:null, sync:false, tok:0, viaRit:false };
const barDur = () => 4 * 60 / S.bpm;
async function realPlay(i, viaRit = false){
  await initAudio();
  const tok = ++RP.tok; realStop(true);
  const r = REAL[i]; RP.i = i; RP.viaRit = viaRit; markReal();
  let buf; try { buf = await realLoad(r); } catch { if (tok === RP.tok){ RP.i = -1; markReal(); } toast('No se pudo cargar el sonido.'); return; }
  if (tok !== RP.tok) return;
  const s = ctx.createBufferSource(); s.buffer = buf;
  const g = ctx.createGain(); g.gain.value = .85; s.connect(g); g.connect(A.samp);
  const loop = r.c !== 'shot', lead = realLead(r, buf), sync = loop && !!r.b && S.realSync;
  let t = ctx.currentTime + .03;
  if (loop){ s.loop = true; s.loopStart = lead; s.loopEnd = Math.min(buf.duration, lead + (r.bt ? r.bt * 60 / r.b : buf.duration)); }
  if (sync){ s.playbackRate.value = S.bpm / r.b; if (S.seq.playing){ const k = Math.ceil((t - S.seq.origin) / barDur() - 1e-3); t = S.seq.origin + Math.max(0, k) * barDur(); } }
  s.start(t, lead);
  s.onended = () => { if (RP.src === s){ RP.src = null; RP.i = -1; markReal(); lcd(); } };
  Object.assign(RP, { src:s, g, r, sync });
  markReal(); lcd();
}
function realStop(keep){
  if (RP.src && ctx){ try { RP.g.gain.setTargetAtTime(0, ctx.currentTime, .015); RP.src.onended = null; RP.src.stop(ctx.currentTime + .08); } catch {} }
  RP.src = null; if (!keep){ RP.tok++; RP.i = -1; RP.viaRit = false; } markReal(); lcd();
}
function realResync(){ if (RP.src && RP.sync && ctx) RP.src.playbackRate.value = S.bpm / RP.r.b; }
function realTransport(on){
  const rit = S.ritLoop === '' ? -1 : +S.ritLoop;
  if (on){
    if (rit >= 0) realPlay(rit, true);
    else if (RP.src && RP.sync) realPlay(RP.i, RP.viaRit);   // vuelve a entrar a compás con el ritmo
  } else if (RP.viaRit) realStop();
}
async function realToBank(i, b){
  await initAudio();
  const r = REAL[i]; let buf;
  try { buf = await realLoad(r); } catch { toast('No se pudo cargar el sonido.'); return; }
  const lead = realLead(r, buf), sr = buf.sampleRate, a = Math.floor(lead * sr);
  let n = buf.length - a; if (r.c !== 'shot' && r.bt) n = Math.min(n, Math.round(r.bt * 60 / r.b * sr));
  n = Math.min(n, Math.floor(sr * 20));
  const d = new Float32Array(n);
  for (let c = 0; c < buf.numberOfChannels; c++){ const ch = buf.getChannelData(c); for (let k = 0; k < n; k++) d[k] += ch[a + k] / buf.numberOfChannels; }
  Object.assign(banks[b], { data:normalize(d), sr, start:0, end:1, rev:false, cache:null, name:r.n.slice(0, 24), root:r.r, pitch:0,
    mode:r.c === 'shot' ? 'teclado' : 'oneshot', loop:false });
  renderBank(b); saveBank(b); markInst();
  toast(`“${r.n}” cargado en el banco ${'ABCD'[b]}`);
}
function markReal(){
  $$('.ritem').forEach(el => { const i = +el.dataset.i, on = RP.i === i; el.classList.toggle('playing', on); const pb = el.querySelector('.rplay'); pb.textContent = on ? '■' : '▶'; pb.setAttribute('aria-label', (on ? 'Detener ' : 'Escuchar ') + REAL[i].n); });
}
function realMeta(r){
  const parts = [r.c === 'shot' ? 'One-shot' : r.c === 'bajo' ? 'Bajo' : 'Loop'];
  if (r.k) parts.push(r.k); if (r.b) parts.push(Math.round(r.b) + ' BPM'); if (r.bt) parts.push(r.bt / 4 + ' comp.');
  return parts.join(' · ');
}
function renderReal(){
  const cats = $('#realCats'); cats.innerHTML = '';
  for (const [k, lbl] of Object.entries(REAL_CATS)){
    const n = REAL.filter(r => r.c === k).length;
    const b = document.createElement('button'); b.className = 'chip'; b.setAttribute('aria-pressed', S.realCat === k); b.textContent = `${lbl} (${n})`;
    b.onclick = () => { S.realCat = k; store.set('realCat', k); renderReal(); };
    cats.appendChild(b);
  }
  const host = $('#realList'); host.innerHTML = '';
  REAL.forEach((r, i) => {
    if (r.c !== S.realCat) return;
    const el = document.createElement('div'); el.className = 'ritem'; el.dataset.i = i;
    el.innerHTML = `<button class="rplay" aria-label="Escuchar">▶</button><div class="rname"><b></b><small></small></div>
      <button class="ruse" data-id="real${i}" title="Tocarlo en el teclado">🎹</button>
      <div class="rbanks" role="group" aria-label="Cargar en un banco">${[0,1,2,3].map(b => `<button data-b="${b}" style="--c:${BANK_COLORS[b]}" title="Cargar en el banco ${'ABCD'[b]}">${'ABCD'[b]}</button>`).join('')}</div>`;
    el.querySelector('b').textContent = r.n; el.querySelector('small').textContent = realMeta(r);
    el.querySelector('.rplay').onclick = () => RP.i === i ? realStop() : realPlay(i);
    el.querySelector('.ruse').onclick = () => selectInst('real' + i, true);
    el.querySelectorAll('.rbanks button').forEach(bb => bb.onclick = () => realToBank(i, +bb.dataset.b));
    host.appendChild(el);
  });
  markReal(); markInst();
}

/* =====================================================================
   CAJA DE RITMOS (síntesis 808 / 909)
   ===================================================================== */
const TRACKS = [
  { id:'kick',  name:'Bombo',       c:'#ff7a1a' }, { id:'snare', name:'Caja',        c:'#ff4f8b' },
  { id:'clap',  name:'Palmas',      c:'#ff9ad1' }, { id:'hhc',   name:'Hat cerrado', c:'#ffd23f' },
  { id:'hho',   name:'Hat abierto', c:'#ffe98a' }, { id:'tom',   name:'Tom',         c:'#9b7bff' },
  { id:'rim',   name:'Rim',         c:'#7bd88f' }, { id:'cow',   name:'Cencerro',    c:'#b9f26b' },
  { id:'p0', name:'Sample A', c:BANK_COLORS[0], pad:0 }, { id:'p1', name:'Sample B', c:BANK_COLORS[1], pad:1 },
  { id:'p2', name:'Sample C', c:BANK_COLORS[2], pad:2 }, { id:'p3', name:'Sample D', c:BANK_COLORS[3], pad:3 },
];
const PATTERNS = {
  'House':      { bpm:124, kick:'x...x...x...x...', clap:'....x.......x...', hhc:'x.x.x.x.x.x.x.x.', hho:'..X...X...X...X.' },
  'Techno':     { bpm:132, kick:'X...X...X...X...', clap:'....x.......x...', hhc:'xxXxxxXxxxXxxxXx', hho:'..x...x...x...x.', rim:'...x..x....x.x..' },
  'Hip-hop':    { bpm:90,  kick:'X......x..x.....', snare:'....X.......X...', hhc:'x.x.x.x.x.x.x.x.', p2:'X.........x.....' },
  'Trap':       { bpm:140, kick:'X.......x.x.....', clap:'........X.......', hhc:'x.x.x.xxx.x.xxxx', p2:'X.........x.....', hho:'.............x..' },
  'Dembow':     { bpm:95,  kick:'X...x...X...x...', snare:'...x..x....x..x.', hhc:'x.x.x.x.x.x.x.x.', rim:'..x...x...x...x.' },
  'Drum & Bass':{ bpm:174, kick:'X.........x.....', snare:'....X.......X...', hhc:'x.x.x.xxx.x.x.x.', hho:'.......x........' },
  'Electro':    { bpm:118, kick:'X..x..x...x.....', clap:'....X.......X...', hhc:'x.x.x.x.x.x.x.x.', cow:'..x...x.x...x...' },
  'Vacío':      { bpm:null },
};
function patFrom(name){ const P = PATTERNS[name], pat = {}; for (const tr of TRACKS){ const s = P[tr.id] || '................'; pat[tr.id] = [...s].map(ch => ch === 'X' ? 2 : ch === 'x' ? 1 : 0); } return pat; }
if (!S.seq.pat) S.seq.pat = patFrom('House');

const KITS = { '808':{ kd:.65, kf:48, ks:160, sn:1800, hh:1, tone:1 }, '909':{ kd:.38, kf:58, ks:260, sn:3000, hh:.8, tone:.6 }, 'lofi':{ kd:.45, kf:52, ks:190, sn:1400, hh:1.3, tone:.9 } };
function env(g, t, a, peak, dec){ g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + a + dec); }
function nz(t, dur, type, f, q, peak, dest, dec){ const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = .9 + Math.random() * .2; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; if (q) fl.Q.value = q; const g = ctx.createGain(); s.connect(fl); fl.connect(g); g.connect(dest); env(g, t, .001, peak, dec ?? dur); s.start(t, Math.random()); s.stop(t + dur + .05); return g; }
function tn(t, type, f0, f1, sweep, peak, dec, dest){ const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sweep); const g = ctx.createGain(); o.connect(g); g.connect(dest); env(g, t, .001, peak, dec); o.start(t); o.stop(t + dec + .05); }
let openHat = null;
function metal(t, dec, peak, dest){ // hi-hat 808: 6 cuadradas inarmónicas
  const g = ctx.createGain(), hp = ctx.createBiquadFilter(), bpf = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000; bpf.type = 'bandpass'; bpf.frequency.value = 10000; bpf.Q.value = .8;
  bpf.connect(hp); hp.connect(g); g.connect(dest);
  for (const r of [2, 3, 4.16, 5.43, 6.79, 8.21]){ const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 40 * r * 1.02; o.connect(bpf); o.start(t); o.stop(t + dec + .1); }
  env(g, t, .001, peak, dec); return g;
}
function drum(id, t, vel){
  const K = KITS[S.seq.kit] || KITS['808'], D = A.drums, v = vel;
  switch (id){
    case 'kick': tn(t, 'sine', K.ks, K.kf, .07, 1.1 * v, K.kd, D); nz(t, .012, 'highpass', 900, 0, .35 * v * (S.seq.kit === '909' ? 1.6 : .6), D); if (S.seq.kit === 'lofi') tn(t, 'triangle', 90, 50, .05, .3 * v, .2, D); break;
    case 'snare': tn(t, 'triangle', 330, 180, .05, .5 * v * K.tone, .12, D); tn(t, 'triangle', 185, 170, .03, .4 * v * K.tone, .1, D); nz(t, .25, 'highpass', K.sn, 0, .7 * v, D, S.seq.kit === '909' ? .22 : .17); break;
    case 'clap': { const g = ctx.createGain(); g.connect(D); [0, .011, .023].forEach(o => nz(t + o, .012, 'bandpass', 1200, 1, .7 * v, g, .012)); nz(t + .03, .3, 'bandpass', 1300, 1.2, .55 * v, g, .2); break; }
    case 'hhc': if (openHat){ try { openHat.gain.cancelScheduledValues(t); openHat.gain.setTargetAtTime(0, t, .005); } catch {} openHat = null; } metal(t, .05 * K.hh, .35 * v, D); break;
    case 'hho': openHat = metal(t, .38 * K.hh, .3 * v, D); break;
    case 'tom': tn(t, 'sine', 170, 95, .25, .8 * v, .42, D); nz(t, .05, 'lowpass', 2500, 0, .1 * v, D); break;
    case 'rim': tn(t, 'triangle', 1700, 1650, .01, .5 * v, .03, D); nz(t, .03, 'bandpass', 2500, 2, .4 * v, D); break;
    case 'cow': { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2640; f.Q.value = 1; f.connect(g); g.connect(D);
      for (const fr of [540, 800]){ const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + .45); }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35 * v, t + .002); g.gain.exponentialRampToValueAtTime(.12 * v, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + .4); break; }
  }
}

/* =====================================================================
   BAJO 303 (línea ácida) + PATRONES A–H + MODO CANCIÓN
   Síntesis propia: oscilador → 2 filtros pasa bajos resonantes → VCA → saturación
   ===================================================================== */
const SLOTS = ['A','B','C','D','E','F','G','H'];
const NOTE_LETTER = { C:0, 'C#':1, D:2, 'D#':3, E:4, F:5, 'F#':6, G:7, 'G#':8, A:9, 'A#':10, B:11 };
const emptyBass = () => Array.from({ length:16 }, () => ({ on:false, n:0, o:0, a:false, s:false }));
// Plantillas: nota+octava (1 grave · 2 normal · 3 aguda) + a (acento) + s (slide) · '.' silencio
const BASS_TPL = {
  'Acid clásico': 'C2 C2a . C3s D#2 . C2 G2as A#2 C2 . C3a C2 D#2s F2 G2',
  'Rodante':      'C2 C2 C3a C2 C2 C2 C3a C2 C2 C2 C3a C2 D#2 C2 C3as C2',
  'Octavas':      'C2a C3 C2 C3 C2a C3 C2 C3s A#1a A#2 A#1 A#2 G1a G2 G1 G2',
  'Techno':       'C2 . C2a . C2 . C2a D#2s . C2 . C2a G1 . A#1s C2',
  'Hipnótico':    'C2a D#2s F2 . C2 G2s A#2 . C3a A#2s G2 . F2 D#2s C2 .',
  'Vacío':        '',
};
function bassFromTpl(name){
  const p = emptyBass(); const toks = (BASS_TPL[name] || '').split(/\s+/).filter(Boolean);
  toks.forEach((tk, i) => { if (i > 15 || tk === '.') return; const m = tk.match(/^([A-G]#?)([123])([as]*)$/); if (!m) return;
    p[i] = { on:true, n:NOTE_LETTER[m[1]], o:+m[2] - 2, a:m[3].includes('a'), s:m[3].includes('s') }; });
  return p;
}
// Patrones de ritmo A–H (la caja de ritmos edita el patrón elegido)
S.seq.slot = store.get('dslot', 'A');
S.seq.pats = store.get('pats', null);
if (!S.seq.pats){ S.seq.pats = {}; for (const k of SLOTS) S.seq.pats[k] = k === 'A' ? (S.seq.pat || patFrom('House')) : patFrom('Vacío'); }
S.seq.pat = S.seq.pats[S.seq.slot];
const savePats = () => { S.seq.pats[S.seq.slot] = S.seq.pat; store.set('pats', S.seq.pats); if (document.getElementById('dslots')) renderDrumSlots(); };

S.bass = Object.assign({ on:true, wave:'sawtooth', tune:0, cutoff:420, res:.72, env:.6, decay:.32, accent:.65, drive:.3, vol:.8, echo:.12 }, store.get('bass', {}));
S.bass.slot = store.get('bslot', 'A');
S.bass.pats = store.get('bpats', null);
if (!S.bass.pats){ S.bass.pats = {}; SLOTS.forEach((k, i) => S.bass.pats[k] = i === 0 ? bassFromTpl('Acid clásico') : i === 1 ? bassFromTpl('Rodante') : emptyBass()); }
S.bass.sel = 0; S.bass.just = null; // just: paso recién escrito (los botones de acento/slide/octava actúan sobre él)
const saveBass = (() => { let tm; return () => { clearTimeout(tm); tm = setTimeout(() => { const { pats, sel, slot, just, ...p } = S.bass; store.set('bass', p); store.set('bpats', S.bass.pats); store.set('bslot', S.bass.slot); }, 250); }; })();
const bassPat = () => S.bass.pats[S.bass.slot];

S.song = Object.assign({ on:false, chain:[{ d:'A', b:'A', t:0, r:2 }, { d:'A', b:'B', t:0, r:2 }, { d:'A', b:'A', t:5, r:1 }, { d:'A', b:'A', t:7, r:1 }] }, store.get('song', {}), { pos:0, rep:0, edit:-1 });
const saveSong = () => { const { pos, rep, edit, ...s } = S.song; store.set('song', s); };
// Lo que suena en el compás actual
const PLAY = { d:null, b:null, t:0, pos:-1, first:true };

const B = {};
function buildBass(){
  B.osc = ctx.createOscillator(); B.osc.type = S.bass.wave; B.osc.frequency.value = 65.4;
  B.f1 = ctx.createBiquadFilter(); B.f1.type = 'lowpass';
  B.f2 = ctx.createBiquadFilter(); B.f2.type = 'lowpass';
  B.hp = ctx.createBiquadFilter(); B.hp.type = 'highpass'; B.hp.frequency.value = 35;
  B.vca = ctx.createGain(); B.vca.gain.value = 0;
  B.drive = ctx.createWaveShaper(); B.drive.oversample = '2x';
  B.out = ctx.createGain(); B.send = ctx.createGain();
  B.osc.connect(B.f1); B.f1.connect(B.f2); B.f2.connect(B.hp); B.hp.connect(B.vca); B.vca.connect(B.drive); B.drive.connect(B.out);
  B.out.connect(A.master); B.out.connect(B.send); B.send.connect(A.dTone);
  B.osc.start();
  applyBass();
}
function applyBass(){
  if (!B.osc) return;
  const p = S.bass, t = ctx.currentTime;
  B.osc.type = p.wave;
  B.f1.Q.value = .5 + p.res * 1.5; B.f2.Q.value = .7 + p.res * 17;
  if (!S.seq.playing){ B.f1.frequency.setTargetAtTime(p.cutoff, t, .02); B.f2.frequency.setTargetAtTime(p.cutoff, t, .02); }
  B.drive.curve = driveCurve(p.drive * .7);
  // la resonancia alta sube el volumen: se compensa
  B.out.gain.setTargetAtTime(p.vol * .62 * (1 - p.res * .35) * (1 - p.drive * .25), t, .02);
  B.send.gain.setTargetAtTime(p.echo, t, .02);
}
const bassFreq = (st, tr) => mtof(36 + st.n + 12 * st.o + tr + S.bass.tune);
// Programa un paso del bajo en el tiempo t
function bassStep(step, t, dur, pat, tr){
  if (!B.osc || !pat) return;
  const st = pat[step], next = pat[(step + 1) % 16], p = S.bass;
  const slideIn = PLAY.lastSlide; PLAY.lastSlide = st.on && st.s;
  if (!st.on) return;
  const f = bassFreq(st, tr);
  const fr = B.osc.frequency; fr.cancelScheduledValues(t);
  if (slideIn) fr.setTargetAtTime(f, t, .028); else fr.setValueAtTime(f, t);
  const acc = st.a ? p.accent : 0;
  if (!slideIn || st.a){
    const lvl = .62 + acc * .38;
    B.vca.gain.cancelScheduledValues(t); B.vca.gain.setTargetAtTime(lvl, t, .0025);
    const base = p.cutoff, peak = Math.min(16000, base * (1 + p.env * 10 + acc * 7)), dec = st.a ? Math.min(p.decay, .22) : p.decay;
    for (const fl of [B.f1, B.f2]){ fl.frequency.cancelScheduledValues(t); fl.frequency.setTargetAtTime(peak, t, .002); fl.frequency.setTargetAtTime(base, t + .006, dec / 3); }
  }
  const hold = st.s && next.on;
  if (!hold) B.vca.gain.setTargetAtTime(0, t + dur * (st.s ? .95 : .52), .009);
}
function bassPreview(st){
  initAudio().then(() => { if (!st.on || S.seq.playing) return; const t = ctx.currentTime + .01, p = S.bass, acc = st.a ? p.accent : 0;
    B.osc.frequency.cancelScheduledValues(t); B.osc.frequency.setValueAtTime(bassFreq(st, 0), t);
    B.vca.gain.cancelScheduledValues(t); B.vca.gain.setTargetAtTime(.62 + acc * .38, t, .0025); B.vca.gain.setTargetAtTime(0, t + .22, .02);
    const peak = Math.min(16000, p.cutoff * (1 + p.env * 10 + acc * 7));
    for (const fl of [B.f1, B.f2]){ fl.frequency.cancelScheduledValues(t); fl.frequency.setTargetAtTime(peak, t, .002); fl.frequency.setTargetAtTime(p.cutoff, t + .006, p.decay / 3); }
  });
}
function bassSilence(){ if (B.vca && ctx) { const t = ctx.currentTime; B.vca.gain.cancelScheduledValues(t); B.vca.gain.setTargetAtTime(0, t, .01); } }

// Al comenzar cada compás decide qué patrones suenan (modo canción)
function barStart(){
  const sg = S.song;
  if (sg.on && sg.chain.length){
    if (PLAY.first){ sg.pos = 0; sg.rep = 0; }
    else if (++sg.rep >= (sg.chain[sg.pos]?.r || 1)){ sg.rep = 0; sg.pos = (sg.pos + 1) % sg.chain.length; }
    const e = sg.chain[sg.pos];
    PLAY.d = e.d === '-' ? null : S.seq.pats[e.d]; PLAY.b = e.b === '-' ? null : S.bass.pats[e.b]; PLAY.t = e.t || 0; PLAY.pos = sg.pos;
    PLAY.dk = e.d; PLAY.bk = e.b;
  } else { PLAY.d = S.seq.pat; PLAY.b = S.bass.on ? bassPat() : null; PLAY.t = 0; PLAY.pos = -1; PLAY.dk = S.seq.slot; PLAY.bk = S.bass.slot; }
  PLAY.first = false;
}

/* =====================================================================
   RELOJ: secuenciador + arpegiador
   ===================================================================== */
const stepDur = () => 60 / S.bpm / 4;
const uiQueue = [];
function scheduleStep(step, t){
  if (step === 0) barStart();
  const sw = step % 2 ? S.seq.swing * stepDur() * .66 : 0, tt = t + sw, dp = PLAY.d;
  if (PLAY.b && S.bass.on) bassStep(step, tt, stepDur(), PLAY.b, PLAY.t); else PLAY.lastSlide = false;
  if (dp) for (const tr of TRACKS){
    if (S.seq.mutes.has(tr.id)) continue;
    const v = dp[tr.id] && dp[tr.id][step]; if (!v) continue;
    const vel = v === 2 ? 1 : .68;
    if (tr.pad != null) playPad(tr.pad, tt, vel); else drum(tr.id, tt, vel);
  }
  uiQueue.push({ step, t:tt, pos:step === 0 ? PLAY.pos : null });
}
function arpSequence(){
  const a = S.arp, base = a.mode === 'order' ? [...a.notes] : [...a.notes].sort((x, y) => x - y), list = [];
  for (let o = 0; o < a.oct; o++) for (const n of base) list.push(n + 12 * o);
  if (a.mode === 'down') list.reverse();
  if (a.mode === 'updown' && list.length > 2) return list.concat(list.slice(1, -1).reverse());
  return list;
}
function tick(){
  if (!ctx) return;
  const ahead = ctx.currentTime + .12;
  if (S.seq.playing){ while (S.seq.next < ahead){ scheduleStep(S.seq.step, S.seq.next); S.seq.next += stepDur(); S.seq.step = (S.seq.step + 1) % 16; } }
  const a = S.arp;
  if (a.on && a.notes.length){
    const d = 60 / S.bpm * divBeats(a.rate);
    if (a.next == null || a.next < ctx.currentTime - .05){
      if (S.seq.playing){ const k = Math.ceil((ctx.currentTime + .01 - S.seq.origin) / d); a.next = S.seq.origin + k * d; } else a.next = ctx.currentTime + .01;
    }
    while (a.next < ahead){
      const list = arpSequence(); if (!list.length) break;
      let n;
      if (a.mode === 'random') n = list[Math.floor(Math.random() * list.length)]; else { a.i = a.i % list.length; n = list[a.i++]; }
      const t = a.next; voiceOn(n, a.vel || .8, t); voiceOff(n, t + d * a.gate);
      const ms = Math.max(0, (t - ctx.currentTime) * 1000); setTimeout(() => { markKey(n, true, 'arp'); setTimeout(() => markKey(n, false, 'arp'), Math.max(60, d * a.gate * 1000)); }, ms);
      a.next += d;
    }
  } else { a.next = null; a.i = 0; }
}
function setPlaying(on){
  initAudio().then(() => {
    S.seq.playing = on;
    if (on){ S.seq.step = 0; S.seq.next = ctx.currentTime + .06; S.seq.origin = S.seq.next; PLAY.first = true; PLAY.lastSlide = false; } else { bassSilence(); $$('#song .blk.now').forEach(e => e.classList.remove('now')); }
    realTransport(on);
    $('#playBtn').classList.toggle('on', on); $('#playBtn').textContent = on ? '■' : '▶'; $('#playBtn').setAttribute('aria-label', on ? 'Detener ritmo' : 'Tocar ritmo');
    if (!on) $$('.st.now').forEach(e => e.classList.remove('now'));
    lcd();
  });
}
function setBpm(b){
  const old = stepDur();
  S.bpm = clamp(Math.round(b), 50, 220); store.set('bpm', S.bpm); $('#bpmVal').textContent = S.bpm;
  if (ctx && S.seq.playing){ S.seq.origin = S.seq.next - S.seq.step * stepDur(); }
  applyFx(); applyLfo(); realResync(); lcd(); if ($('#songInfo')) songInfo();
}

/* =====================================================================
   GRABACIÓN DE LA SESIÓN (WAV)
   ===================================================================== */
let sessionRec = null;
function encodeWav(buf){
  const ch = Math.min(2, buf.numberOfChannels), n = buf.length, sr = buf.sampleRate, out = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const w = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
  out.setUint32(24, sr, true); out.setUint32(28, sr * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * ch * 2, true);
  const chans = [...Array(ch)].map((_, c) => buf.getChannelData(c)); let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++){ const x = clamp(chans[c][i], -1, 1); out.setInt16(o, x < 0 ? x * 32768 : x * 32767, true); o += 2; }
  return new Blob([out], { type:'audio/wav' });
}
function download(blob, name){ const u = URL.createObjectURL(blob); const a = Object.assign(document.createElement('a'), { href:u, download:name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
async function toggleSessionRec(){
  await initAudio();
  if (sessionRec){ sessionRec.stop(); return; }
  if (!A.recDest || !window.MediaRecorder){ toast('Tu navegador no permite grabar.'); return; }
  const mime = pickMime(), mr = new MediaRecorder(A.recDest.stream, mime ? { mimeType:mime } : undefined), chunks = [];
  mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  mr.onstop = async () => {
    sessionRec = null; $('#recBtn').classList.remove('on'); $('#recBtn').textContent = '● REC'; lcd();
    const blob = new Blob(chunks, { type:mr.mimeType || mime }), stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    try { const dec = await ctx.decodeAudioData(await blob.arrayBuffer()); download(encodeWav(dec), `vibra-sampler-${stamp}.wav`); toast('Grabación descargada en WAV'); }
    catch { const ext = (mr.mimeType || '').includes('mp4') ? 'm4a' : (mr.mimeType || '').includes('ogg') ? 'ogg' : 'webm'; download(blob, `vibra-sampler-${stamp}.${ext}`); toast('Grabación descargada'); }
  };
  mr.start(200); sessionRec = { stop:() => mr.state !== 'inactive' && mr.stop() };
  $('#recBtn').classList.add('on'); $('#recBtn').textContent = '■ STOP'; lcd(); toast('Grabando la sesión…');
}

/* =====================================================================
   INTERFAZ
   ===================================================================== */
// ---- Perillas ----
function knob(el, o){
  const map = o.log ? { to:v => Math.log(v / o.min) / Math.log(o.max / o.min), from:p => o.min * Math.pow(o.max / o.min, p) }
                    : { to:v => (v - o.min) / (o.max - o.min), from:p => o.min + p * (o.max - o.min) };
  el.className = 'knob'; el.tabIndex = 0; el.setAttribute('role', 'slider'); el.setAttribute('aria-label', o.label);
  el.innerHTML = `<div class="kn"><i></i></div><span class="kv"></span><label>${o.label}</label>`;
  if (o.color) el.style.setProperty('--kc', o.color);
  const kv = el.querySelector('.kv');
  let val = o.get();
  const show = () => { const p = clamp(map.to(val), 0, 1); el.style.setProperty('--p', p); kv.textContent = o.fmt ? o.fmt(val) : val.toFixed(2); el.setAttribute('aria-valuetext', kv.textContent); };
  const set = p => { p = clamp(p, 0, 1); let v = map.from(p); if (o.step) v = Math.round(v / o.step) * o.step; val = v; show(); o.set(v); };
  let sy = 0, sp = 0;
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); sy = e.clientY; sp = map.to(val); el.focus({ preventScroll:true }); });
  el.addEventListener('pointermove', e => { if (!el.hasPointerCapture(e.pointerId)) return; set(sp + (sy - e.clientY) / (e.shiftKey ? 600 : 160)); });
  el.addEventListener('dblclick', () => { if (o.def != null) set(map.to(o.def)); });
  el.addEventListener('wheel', e => { e.preventDefault(); set(map.to(val) - Math.sign(e.deltaY) * .03); }, { passive:false });
  el.addEventListener('keydown', e => { const d = { ArrowUp:.02, ArrowRight:.02, ArrowDown:-.02, ArrowLeft:-.02 }[e.key]; if (d){ e.preventDefault(); set(map.to(val) + d); } });
  show();
  return { refresh(){ val = o.get(); show(); } };
}
const pct = v => Math.round(v * 100) + '%', sec = v => v < 1 ? Math.round(v * 1000) + ' ms' : v.toFixed(1) + ' s', hz = v => v >= 1000 ? (v / 1000).toFixed(1) + 'k' : Math.round(v) + '';
const synthKnobs = [];
function buildKnobs(){
  const P = () => S.P, saveP = () => store.set('P', S.P);
  const defs = [
    ['attack','Ataque',.001,4,true,sec], ['decay','Caída',.02,6,true,sec], ['sustain','Sostenido',0,1,false,pct], ['release','Relajación',.01,6,true,sec],
    ['cutoff','Filtro',60,18000,true,hz], ['res','Resonancia',0,20,false,v => v.toFixed(1)], ['envAmt','Env. filtro',0,1,false,pct],
    ['width','Ancho',0,50,false,v => Math.round(v) + 'c'], ['glide','Glide',0,.5,false,v => Math.round(v * 1000) + ' ms'], ['vol','Volumen',0,1,false,pct],
  ];
  for (const [k, label, min, max, log, fmt] of defs){
    const el = document.createElement('div'); $('#synthKnobs').appendChild(el);
    synthKnobs.push(knob(el, { label, min, max, log, fmt, get:() => P()[k], set:v => { S.P[k] = v; saveP(); if (k === 'res') for (const vv of voices) vv.vf.Q.value = v; } }));
  }
  const add = (host, o) => { const el = document.createElement('div'); $(host).appendChild(el); return knob(el, o); };
  add('#arpKnobs', { label:'Duración', min:.1, max:1, fmt:pct, get:() => S.arp.gate, set:v => { S.arp.gate = v; saveArp(); } });
  add('#lfoKnobs', { label:'Intensidad', min:0, max:1, fmt:pct, get:() => S.lfo.depth, set:v => { S.lfo.depth = v; store.set('lfo', S.lfo); applyLfo(); } });
  add('#seqKnobs', { label:'Swing', min:0, max:.6, fmt:pct, def:0, get:() => S.seq.swing, set:v => { S.seq.swing = v; store.set('swing', v); } });
  add('#seqKnobs', { label:'Volumen ritmo', min:0, max:1.2, fmt:pct, get:() => S.fx.drums, set:v => { S.fx.drums = v; saveFx(); } , color:'#ffd23f' });
  const fxk = (label, k, min, max, fmt, color, log) => add('#fxKnobs', { label, min, max, fmt, color, log, get:() => S.fx[k], set:v => { S.fx[k] = v; saveFx(); } });
  fxk('Reverb', 'rev', 0, 1, pct, '#4aa8ff'); fxk('Eco', 'delay', 0, 1, pct, '#2bd9c5'); fxk('Repetic.', 'fb', 0, .85, pct, '#2bd9c5');
  fxk('Chorus', 'chorus', 0, 1, pct, '#9b7bff'); fxk('Distorsión', 'drive', 0, 1, pct, '#ff4f8b');
  fxk('Lo-fi bits', 'bits', 3, 16, v => Math.round(v) + ' bit', '#ffd23f'); fxk('Lo-fi Hz', 'down', 1, 24, v => Math.round(44.1 / v) + 'k', '#ffd23f');
  const mk = (label, k, color) => add('#mixKnobs', { label, min:0, max:1.2, fmt:pct, color, get:() => S.fx[k], set:v => { S.fx[k] = v; saveFx(); } });
  mk('General', 'master', '#ff7a1a'); mk('Sintetizador', 'synth', '#ff7a1a'); mk('Sampler', 'samp', '#2bd9c5'); mk('Ritmo', 'drums', '#ffd23f');
}
const saveFx = (() => { let tm; return () => { applyFx(); clearTimeout(tm); tm = setTimeout(() => store.set('fx', S.fx), 300); }; })();
const saveArp = () => { const { notes, pressed, i, dir, next, vel, ...rest } = S.arp; store.set('arp', rest); };

// ---- Presets ----
function renderPresets(){
  const host = $('#presets'); host.innerHTML = '';
  const cats = [...new Set(PRESETS.map(p => p.cat))];
  let num = 1;
  for (const c of cats){
    const g = document.createElement('div'); g.className = 'pgroup'; g.innerHTML = `<span>${c}</span><div class="pgrid"></div>`;
    for (const p of PRESETS.filter(x => x.cat === c)){
      const b = document.createElement('button'); b.className = 'pbtn'; b.dataset.id = p.id; p.num = num++;
      b.innerHTML = `<i>${String(p.num).padStart(2, '0')}</i>${p.name}`; b.onclick = () => selectInst(p.id, true);
      g.lastChild.appendChild(b);
    }
    host.appendChild(g);
  }
  const g = document.createElement('div'); g.className = 'pgroup'; g.innerHTML = `<span>Sampler (tus grabaciones)</span><div class="pgrid"></div>`;
  for (let i = 0; i < 4; i++){ const b = document.createElement('button'); b.className = 'pbtn smp'; b.style.borderLeftColor = BANK_COLORS[i]; b.dataset.id = 'bank' + i; b.innerHTML = `<i>${'ABCD'[i]}</i><span class="bn">${banks[i] ? banks[i].name : 'Banco ' + 'ABCD'[i]}</span>`; b.onclick = () => selectInst('bank' + i, true); g.lastChild.appendChild(b); }
  host.appendChild(g);
  markInst();
}
function markInst(){ $$('.pbtn, .ruse').forEach(b => b.classList.toggle('on', b.dataset.id === S.inst)); $$('.bank .use').forEach((b, i) => { b.classList.toggle('on', S.inst === 'bank' + i); }); }
function selectInst(id, loadParams){
  allNotesOff();
  S.inst = id; store.set('inst', id);
  const pr = presetById(id);
  if (loadParams){
    if (pr) S.P = Object.assign({}, pr.p);
    else S.P = { attack:.002, decay:1, sustain:1, release:.15, cutoff:18000, res:0, envAmt:0, width:0, glide:0, vol:1 };
    store.set('P', S.P); synthKnobs.forEach(k => k.refresh());
    if (pr && pr.lfo){ Object.assign(S.lfo, pr.lfo); $('#lfoDest').value = S.lfo.dest; $('#lfoRate').value = S.lfo.rate; store.set('lfo', S.lfo); applyLfo(); }
    else if (S.lfo._auto){ S.lfo.dest = 'off'; S.lfo._auto = false; $('#lfoDest').value = 'off'; store.set('lfo', S.lfo); applyLfo(); }
    if (pr && pr.lfo) S.lfo._auto = true;
  }
  markInst(); lcd();
  // vista previa corta
  initAudio().then(async () => {
    if (pr && pr.real){ try { await realLoad(pr.real); } catch { toast('No se pudo cargar el sonido.'); return; } }
    if (!S.arp.on){ const n = pr && pr.real ? pr.real.r : id.startsWith('bank') ? 60 : (pr && pr.cat === 'Bajos' ? 36 : 60); const ms = pr && pr.real ? 900 : 380; voiceOn(n, .75); setTimeout(() => voiceOff(n), ms); }
  });
}

// ---- Bancos del sampler ----
function renderBanks(){
  const host = $('#banks'); host.innerHTML = '';
  for (let i = 0; i < 4; i++){
    const el = document.createElement('div'); el.className = 'card bank'; el.style.setProperty('--c', BANK_COLORS[i]);
    el.innerHTML = `<div class="bh"><span class="bl">${'ABCD'[i]}</span><input class="bname" maxlength="24" aria-label="Nombre del banco ${'ABCD'[i]}"><button class="btn use">🎹 Al teclado</button></div>
      <canvas class="wave" height="86"></canvas>
      <div class="brow"><button class="recb">● Grabar</button><button class="load">📂 Archivo</button><button class="play">▶ Probar</button>
        <button class="rev" aria-pressed="false">⇄ Reversa</button><button class="loopb" aria-pressed="false">∞ Loop</button><button class="mode" aria-pressed="false">Afinado</button></div>
      <div class="knobs sm"></div><small class="binfo"></small><input type="file" accept="audio/*,video/*" hidden>`;
    host.appendChild(el);
    const kh = el.querySelector('.knobs'), add = o => { const k = document.createElement('div'); kh.appendChild(k); return knob(k, o); };
    el._k = [
      add({ label:'Afinación', min:-24, max:24, step:1, def:0, fmt:v => (v > 0 ? '+' : '') + Math.round(v) + ' st', get:() => banks[i].pitch, set:v => { banks[i].pitch = v; saveBankSoon(i); } }),
      add({ label:'Volumen', min:0, max:1.5, fmt:pct, get:() => banks[i].gain, set:v => { banks[i].gain = v; saveBankSoon(i); } }),
      add({ label:'Nota raíz', min:24, max:96, step:1, def:60, fmt:nname, get:() => banks[i].root, set:v => { banks[i].root = v; saveBankSoon(i); } }),
    ];
    el.querySelector('.bname').addEventListener('input', e => { banks[i].name = e.target.value || 'Banco ' + 'ABCD'[i]; saveBankSoon(i); const bn = $(`.pbtn[data-id="bank${i}"] .bn`); if (bn) bn.textContent = banks[i].name; lcd(); });
    el.querySelector('.use').onclick = () => selectInst('bank' + i, true);
    el.querySelector('.recb').onclick = () => recordBank(i);
    const fi = el.querySelector('input[type=file]'); el.querySelector('.load').onclick = () => fi.click(); fi.onchange = () => { if (fi.files[0]) loadFileToBank(i, fi.files[0]); fi.value = ''; };
    el.querySelector('.play').onclick = () => initAudio().then(() => playPad(i));
    el.querySelector('.rev').onclick = () => { banks[i].rev = !banks[i].rev; banks[i].cache = null; renderBank(i); saveBankSoon(i); };
    el.querySelector('.loopb').onclick = () => { banks[i].loop = !banks[i].loop; renderBank(i); saveBankSoon(i); };
    el.querySelector('.mode').onclick = () => { banks[i].mode = banks[i].mode === 'oneshot' ? 'teclado' : 'oneshot'; renderBank(i); saveBankSoon(i); };
    waveEditor(i, el.querySelector('.wave'));
    renderBank(i);
  }
}
function renderBank(i){
  const el = $$('.bank')[i], bk = banks[i]; if (!el || !bk) return;
  el.querySelector('.bname').value = bk.name;
  el.querySelector('.rev').setAttribute('aria-pressed', bk.rev);
  el.querySelector('.loopb').setAttribute('aria-pressed', bk.loop);
  const m = el.querySelector('.mode'); m.textContent = bk.mode === 'oneshot' ? 'One-shot' : 'Afinado'; m.setAttribute('aria-pressed', bk.mode === 'oneshot');
  m.title = bk.mode === 'oneshot' ? 'Suena siempre igual y completo' : 'Cambia de tono según la tecla';
  const len = bk.data.length / bk.sr, sel = len * (bk.end - bk.start);
  el.querySelector('.binfo').textContent = `${sel.toFixed(2)} s de ${len.toFixed(2)} s · ${Math.round(bk.sr / 100) / 10} kHz`;
  el._k.forEach(k => k.refresh()); drawWave(i);
  const bn = $(`.pbtn[data-id="bank${i}"] .bn`); if (bn) bn.textContent = bk.name;
}
function drawWave(i){
  const el = $$('.bank')[i], cv = el.querySelector('.wave'), bk = banks[i], dpr = Math.min(2, devicePixelRatio || 1);
  const W = cv.clientWidth * dpr, H = 86 * dpr; if (!W) return; cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), d = bk.data, col = BANK_COLORS[i];
  g.clearRect(0, 0, W, H);
  g.fillStyle = col; const step = d.length / W;
  for (let x = 0; x < W; x++){ let mn = 1, mx = -1; const a = Math.floor(x * step), b = Math.min(d.length, Math.floor((x + 1) * step) + 1); for (let k = a; k < b; k++){ const v = d[bk.rev ? d.length - 1 - k : k]; if (v < mn) mn = v; if (v > mx) mx = v; } g.fillRect(x, H / 2 - mx * H * .45, 1, Math.max(1, (mx - mn) * H * .45)); }
  const xs = bk.start * W, xe = bk.end * W;
  g.fillStyle = '#000000b0'; g.fillRect(0, 0, xs, H); g.fillRect(xe, 0, W - xe, H);
  g.fillStyle = '#fff'; [xs, xe].forEach((x, k) => { g.fillRect(x - dpr, 0, 2 * dpr, H); g.beginPath(); g.moveTo(x, k ? H - 14 * dpr : 0); g.lineTo(x + (k ? -10 : 10) * dpr, k ? H : 7 * dpr); g.lineTo(x, k ? H : 14 * dpr); g.fill(); });
  if (bk.loop){ g.fillStyle = col; g.font = `${12 * dpr}px Space Grotesk`; g.fillText('∞ loop', xs + 14 * dpr, 14 * dpr); }
}
function waveEditor(i, cv){
  let drag = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1); };
  cv.addEventListener('pointerdown', e => { const bk = banks[i], p = pos(e); drag = Math.abs(p - bk.start) < Math.abs(p - bk.end) ? 'start' : 'end'; cv.setPointerCapture(e.pointerId); move(e); });
  const move = e => { if (!drag) return; const bk = banks[i], p = pos(e); if (drag === 'start') bk.start = Math.min(p, bk.end - .01); else bk.end = Math.max(p, bk.start + .01); bk.cache = null; renderBank(i); };
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', () => { if (drag){ drag = null; saveBankSoon(i); initAudio().then(() => playPad(i)); } });
}

// ---- Secuenciador ----
function renderSeq(){
  const host = $('#seq'); host.innerHTML = '';
  for (const tr of TRACKS){
    const row = document.createElement('div'); row.className = 'srow'; row.style.setProperty('--tc', tr.c);
    const lab = document.createElement('button'); lab.className = 'slab' + (S.seq.mutes.has(tr.id) ? ' mute' : ''); lab.textContent = tr.pad != null ? (banks[tr.pad]?.name || tr.name) : tr.name;
    lab.title = 'Tocar · mantener para silenciar la pista';
    let lp;
    lab.onpointerdown = () => { lp = setTimeout(() => { lp = null; if (S.seq.mutes.has(tr.id)) S.seq.mutes.delete(tr.id); else S.seq.mutes.add(tr.id); store.set('mutes', [...S.seq.mutes]); lab.classList.toggle('mute'); toast(S.seq.mutes.has(tr.id) ? `${tr.name} silenciado` : `${tr.name} activo`); }, 450); };
    lab.onpointerup = () => { if (lp){ clearTimeout(lp); initAudio().then(() => tr.pad != null ? playPad(tr.pad) : drum(tr.id, ctx.currentTime, .9)); } };
    lab.onpointerleave = () => lp && clearTimeout(lp);
    const steps = document.createElement('div'); steps.className = 'steps';
    for (let s = 0; s < 16; s++){
      const b = document.createElement('button'); b.className = 'st'; b.dataset.s = s; b.setAttribute('aria-label', `${tr.name} paso ${s + 1}`);
      const v = S.seq.pat[tr.id] ? S.seq.pat[tr.id][s] : 0; if (v) b.classList.add(v === 2 ? 'acc' : 'on');
      b.onclick = () => { const arr = S.seq.pat[tr.id] ||= Array(16).fill(0); arr[s] = (arr[s] + 1) % 3; b.classList.toggle('on', arr[s] === 1); b.classList.toggle('acc', arr[s] === 2); savePats();
        if (arr[s] && !S.seq.playing) initAudio().then(() => tr.pad != null ? playPad(tr.pad, ctx.currentTime, arr[s] === 2 ? 1 : .7) : drum(tr.id, ctx.currentTime, arr[s] === 2 ? 1 : .7)); };
      steps.appendChild(b);
    }
    row.append(lab, steps); host.appendChild(row);
  }
}

// ---- Patrones A–H (ritmo y bajo) ----
let clip = null;
function slotRow(host, cur, onPick, kind){
  const el = $(host); el.innerHTML = '';
  for (const k of SLOTS){
    const b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.textContent = k; b.dataset.k = k;
    b.setAttribute('aria-pressed', k === cur); b.setAttribute('aria-label', `Patrón ${k}`);
    const used = kind === 'd' ? Object.values(S.seq.pats[k] || {}).some(a => a.some(Boolean)) : S.bass.pats[k].some(x => x.on);
    if (used) b.classList.add('used');
    b.onclick = () => onPick(k);
    el.appendChild(b);
  }
}
function renderDrumSlots(){ slotRow('#dslots', S.seq.slot, k => { S.seq.slot = k; S.seq.pat = S.seq.pats[k]; store.set('dslot', k); renderSeq(); renderDrumSlots(); }, 'd'); }
function renderBassSlots(){ slotRow('#bslots', S.bass.slot, k => { S.bass.slot = k; S.bass.sel = 0; saveBass(); renderBass(); }, 'b'); }

// ---- Bajo 303: rejilla de pasos ----
const nlabel = st => NOTE[st.n % 12] + (st.n === 12 ? '↑' : '');
function renderBassGrid(){
  const host = $('#bgrid'); host.innerHTML = '';
  bassPat().forEach((st, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'bst' + (st.on ? ' on' : '') + (st.a ? ' acc' : '') + (st.s ? ' sl' : '') + (i === bTarget() ? ' sel' : '') + (S.bass.just != null && i === S.bass.sel ? ' nx' : '');
    b.dataset.s = i; b.setAttribute('aria-label', `Paso ${i + 1}: ${st.on ? nlabel(st) : 'silencio'}`);
    b.innerHTML = `<small>${i + 1}</small><b>${st.on ? nlabel(st) : '—'}</b><i>${st.on && st.o ? (st.o > 0 ? '▲' : '▼') : ''}${st.on && st.a ? '<em>A</em>' : ''}${st.on && st.s ? '<em class="s">S</em>' : ''}</i>`;
    b.onclick = () => { S.bass.sel = i; S.bass.just = null; bassPreview(st); renderBassGrid(); renderBassEditor(); };
    host.appendChild(b);
  });
}
const bTarget = () => S.bass.just ?? S.bass.sel;
function renderBassEditor(){
  const st = bassPat()[bTarget()];
  $('#bselLab').textContent = `Paso ${bTarget() + 1}` + (S.bass.just != null ? ` · siguiente: ${S.bass.sel + 1}` : '');
  $$('#bkeys button').forEach(k => k.classList.toggle('on', st.on && +k.dataset.n === st.n));
  $('#bRest').setAttribute('aria-pressed', !st.on);
  $('#bAcc').setAttribute('aria-pressed', st.on && st.a); $('#bSlide').setAttribute('aria-pressed', st.on && st.s);
  $('#bOctDn').setAttribute('aria-pressed', st.on && st.o < 0); $('#bOctUp').setAttribute('aria-pressed', st.on && st.o > 0);
}
function renderBass(){ S.bass.just = null; renderBassSlots(); renderBassGrid(); renderBassEditor(); $('#bassOn').checked = S.bass.on; $('#bWave').value = S.bass.wave; }
function bassEdit(fn, advance){
  const i = advance === undefined ? bTarget() : S.bass.sel, st = bassPat()[i]; fn(st); saveBass(); bassPreview(st);
  if (advance){ S.bass.just = i; S.bass.sel = (i + 1) % 16; } else if (advance === false) S.bass.just = null;
  renderBassGrid(); renderBassEditor(); renderBassSlots();
}
function randomAcid(){
  const scale = [0, 0, 3, 5, 7, 7, 10, 12], pat = emptyBass();
  for (let i = 0; i < 16; i++){
    if (Math.random() < (i % 4 === 0 ? .92 : .68)) pat[i] = { on:true, n:scale[Math.floor(Math.random() * scale.length)], o:Math.random() < .12 ? 1 : Math.random() < .08 ? -1 : 0, a:Math.random() < .28, s:Math.random() < .2 };
  }
  return pat;
}
function wireBass(){
  const keys = $('#bkeys');
  keys.innerHTML = Array.from({ length:13 }, (_, n) => `<button type="button" class="${[1,3,6,8,10].includes(n % 12) ? 'blk' : 'wht'}" data-n="${n}">${NOTE[n % 12]}${n === 12 ? '↑' : ''}</button>`).join('');
  $$('#bkeys button').forEach(k => k.onclick = () => bassEdit(st => { st.on = true; st.n = +k.dataset.n; }, $('#bAdv').checked));
  $('#bRest').onclick = () => bassEdit(st => { st.on = !st.on; }, $('#bAdv').checked);
  $('#bAcc').onclick = () => bassEdit(st => { st.on = true; st.a = !st.a; });
  $('#bSlide').onclick = () => bassEdit(st => { st.on = true; st.s = !st.s; });
  $('#bOctDn').onclick = () => bassEdit(st => { st.on = true; st.o = st.o < 0 ? 0 : -1; });
  $('#bOctUp').onclick = () => bassEdit(st => { st.on = true; st.o = st.o > 0 ? 0 : 1; });
  $('#bPrev').onclick = () => { S.bass.just = null; S.bass.sel = (S.bass.sel + 15) % 16; renderBassGrid(); renderBassEditor(); };
  $('#bNext').onclick = () => { S.bass.just = null; S.bass.sel = (S.bass.sel + 1) % 16; renderBassGrid(); renderBassEditor(); };
  const ts = $('#bTpl'); ts.innerHTML = '<option value="" selected disabled>Elegir…</option>' + Object.keys(BASS_TPL).map(n => `<option>${n}</option>`).join('');
  ts.onchange = () => { S.bass.pats[S.bass.slot] = bassFromTpl(ts.value); ts.value = ''; saveBass(); renderBass(); toast(`Patrón ${S.bass.slot}: plantilla cargada`); };
  $('#bRand').onclick = () => { S.bass.pats[S.bass.slot] = randomAcid(); saveBass(); renderBass(); };
  $('#bClear').onclick = () => { S.bass.pats[S.bass.slot] = emptyBass(); saveBass(); renderBass(); };
  $('#bTrDn').onclick = () => { bassPat().forEach(st => { if (st.on){ st.n--; if (st.n < 0){ st.n += 12; st.o--; } st.o = clamp(st.o, -1, 1); } }); saveBass(); renderBass(); };
  $('#bTrUp').onclick = () => { bassPat().forEach(st => { if (st.on){ st.n++; if (st.n > 12){ st.n -= 12; st.o++; } st.o = clamp(st.o, -1, 1); } }); saveBass(); renderBass(); };
  $('#bCopy').onclick = () => { clip = { kind:'b', data:JSON.parse(JSON.stringify(bassPat())) }; toast(`Patrón de bajo ${S.bass.slot} copiado`); };
  $('#bPaste').onclick = () => { if (!clip || clip.kind !== 'b') return toast('Primero copia un patrón de bajo'); S.bass.pats[S.bass.slot] = JSON.parse(JSON.stringify(clip.data)); saveBass(); renderBass(); toast(`Pegado en ${S.bass.slot}`); };
  $('#bassOn').onchange = e => { S.bass.on = e.target.checked; saveBass(); if (!S.bass.on) bassSilence(); };
  $('#bWave').onchange = e => { S.bass.wave = e.target.value; saveBass(); if (ctx) applyBass(); };
  $('#dCopy').onclick = () => { clip = { kind:'d', data:JSON.parse(JSON.stringify(S.seq.pat)) }; toast(`Patrón de ritmo ${S.seq.slot} copiado`); };
  $('#dPaste').onclick = () => { if (!clip || clip.kind !== 'd') return toast('Primero copia un patrón de ritmo'); S.seq.pat = JSON.parse(JSON.stringify(clip.data)); savePats(); renderSeq(); renderDrumSlots(); toast(`Pegado en ${S.seq.slot}`); };
  // perillas del 303
  const add = o => { const el = document.createElement('div'); $('#bassKnobs').appendChild(el); return knob(el, Object.assign({ color:'#ff7a1a' }, o)); };
  const bk = (label, k, min, max, fmt, log, def, color) => add({ label, min, max, fmt, log, def, color, get:() => S.bass[k], set:v => { S.bass[k] = v; saveBass(); if (ctx) applyBass(); } });
  bk('Corte', 'cutoff', 80, 5000, hz, true, 420); bk('Resonancia', 'res', 0, 1, pct, false, .72); bk('Env. mod', 'env', 0, 1, pct, false, .6);
  bk('Decay', 'decay', .06, 2, sec, true, .32); bk('Acento', 'accent', 0, 1, pct, false, .65); bk('Distorsión', 'drive', 0, 1, pct, false, .3, '#ff4f8b');
  bk('Afinación', 'tune', -12, 12, v => (v > 0 ? '+' : '') + Math.round(v) + ' st', false, 0, '#ffd23f');
  bk('Eco', 'echo', 0, .8, pct, false, .12, '#2bd9c5'); bk('Volumen', 'vol', 0, 1.2, pct, false, .8, '#ffd23f');
  S.bass.tune = Math.round(S.bass.tune);
}

// ---- Modo canción ----
function renderSong(){
  const sg = S.song, host = $('#song'); host.innerHTML = '';
  $('#songOn').checked = sg.on;
  sg.chain.forEach((e, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'blk' + (i === sg.edit ? ' sel' : '') + (S.seq.playing && sg.on && i === PLAY.pos ? ' now' : '');
    b.dataset.i = i;
    b.innerHTML = `<small>${i + 1}</small><span>🥁 <b>${e.d === '-' ? '—' : e.d}</b></span><span>🎸 <b>${e.b === '-' ? '—' : e.b}</b>${e.t ? `<em>${e.t > 0 ? '+' : ''}${e.t}</em>` : ''}</span><i>×${e.r}</i>`;
    b.onclick = () => { sg.edit = sg.edit === i ? -1 : i; renderSong(); };
    host.appendChild(b);
  });
  const add = document.createElement('button'); add.type = 'button'; add.className = 'blk add'; add.innerHTML = '<b>＋</b><span>Agregar</span>';
  add.onclick = () => { sg.chain.push({ d:S.seq.slot, b:S.bass.slot, t:0, r:1 }); sg.edit = sg.chain.length - 1; saveSong(); renderSong(); };
  host.appendChild(add);
  const ed = $('#songEd'), e = sg.chain[sg.edit];
  ed.hidden = !e; if (!e) { songInfo(); return; }
  const opt = (sel, v) => SLOTS.map(k => `<option${k === v ? ' selected' : ''}>${k}</option>`).join('') + `<option value="-"${v === '-' ? ' selected' : ''}>— (nada)</option>`;
  $('#seD').innerHTML = opt('d', e.d); $('#seB').innerHTML = opt('b', e.b);
  $('#seT').innerHTML = Array.from({ length:25 }, (_, k) => k - 12).map(v => `<option value="${v}"${v === e.t ? ' selected' : ''}>${v > 0 ? '+' : ''}${v}${v ? ' st' : ' (igual)'}</option>`).join('');
  $('#seR').innerHTML = [1,2,3,4,6,8].map(v => `<option${v === e.r ? ' selected' : ''}>${v}</option>`).join('');
  $('#seLab').textContent = `Bloque ${sg.edit + 1}`;
  songInfo();
}
function songInfo(){
  const bars = S.song.chain.reduce((a, e) => a + e.r, 0), secs = bars * 4 * 60 / S.bpm;
  $('#songInfo').textContent = `${S.song.chain.length} bloques · ${bars} compases · ${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, '0')} a ${S.bpm} BPM`;
}
function wireSong(){
  const sg = S.song, cur = () => sg.chain[sg.edit], upd = () => { saveSong(); renderSong(); };
  $('#songOn').onchange = ev => { sg.on = ev.target.checked; saveSong(); PLAY.first = true; if (S.seq.playing){ sg.pos = 0; sg.rep = 0; } renderSong(); lcd(); toast(sg.on ? 'Modo canción: se tocan los bloques en orden' : 'Modo patrón: se repiten los patrones elegidos'); };
  $('#seD').onchange = ev => { cur().d = ev.target.value; upd(); };
  $('#seB').onchange = ev => { cur().b = ev.target.value; upd(); };
  $('#seT').onchange = ev => { cur().t = +ev.target.value; upd(); };
  $('#seR').onchange = ev => { cur().r = +ev.target.value; upd(); };
  $('#seL').onclick = () => { const i = sg.edit; if (i > 0){ [sg.chain[i - 1], sg.chain[i]] = [sg.chain[i], sg.chain[i - 1]]; sg.edit--; upd(); } };
  $('#seRt').onclick = () => { const i = sg.edit; if (i < sg.chain.length - 1){ [sg.chain[i + 1], sg.chain[i]] = [sg.chain[i], sg.chain[i + 1]]; sg.edit++; upd(); } };
  $('#seDup').onclick = () => { sg.chain.splice(sg.edit + 1, 0, { ...cur() }); sg.edit++; upd(); };
  $('#seDel').onclick = () => { sg.chain.splice(sg.edit, 1); sg.edit = Math.min(sg.edit, sg.chain.length - 1); upd(); };
  $('#songClear').onclick = () => { if (!sg.chain.length || confirm('¿Borrar todos los bloques de la canción?')){ sg.chain = []; sg.edit = -1; upd(); } };
}
// Durante el modo canción, la pantalla sigue al bloque que suena
function songFollow(pos){
  if (!S.song.on) return;
  $$('#song .blk').forEach(b => b.classList.toggle('now', +b.dataset.i === pos));
  const e = S.song.chain[pos]; if (!e) return;
  if (e.d !== '-' && e.d !== S.seq.slot){ S.seq.slot = e.d; S.seq.pat = S.seq.pats[e.d]; renderSeq(); renderDrumSlots(); }
  if (e.b !== '-' && e.b !== S.bass.slot){ S.bass.slot = e.b; renderBass(); }
  lcd();
}

// ---- Teclado en pantalla ----
const KEYMAP = { a:0, w:1, s:2, e:3, d:4, f:5, t:6, g:7, y:8, h:9, u:10, j:11, k:12, o:13, l:14, p:15, 'ñ':16, ';':16 };
let kbStart = 48;
function renderKbd(){
  const host = $('#kbd'), W = host.clientWidth || innerWidth;
  const whiteW = W < 500 ? 40 : W < 900 ? 46 : 52;
  let whites = clamp(Math.floor(W / whiteW), 7, 36);
  kbStart = (S.oct + 1) * 12;   // octava 4 = Do4 (nota MIDI 60)
  host.innerHTML = '';
  const isB = m => [1, 3, 6, 8, 10].includes(m % 12);
  const notes = []; let m = kbStart, w = 0; while (w < whites){ notes.push(m); if (!isB(m)) w++; m++; } if (isB(notes[notes.length - 1])) notes.pop();
  const ww = 100 / whites; let wi = 0;
  const rev = Object.fromEntries(Object.entries(KEYMAP).filter(([k]) => k !== ';').map(([k, v]) => [v, k.toUpperCase()]));
  for (const n of notes){
    const k = document.createElement('div'); k.className = 'key' + (isB(n) ? ' black' : ''); k.dataset.n = n;
    if (isB(n)){ k.style.left = `calc(${wi * ww}% - ${ww * .3}%)`; k.style.width = ww * .6 + '%'; }
    else { wi++; if (n % 12 === 0) k.innerHTML = `<b>${nname(n)}</b>`; }
    const lbl = rev[n - kbStart]; if (lbl && matchMedia('(pointer:fine)').matches) k.insertAdjacentHTML('beforeend', `<span style="position:absolute;bottom:${isB(n) ? 6 : 22}px;font-size:10px;opacity:.6">${lbl}</span>`);
    host.appendChild(k);
  }
  $('#octVal').textContent = nname(kbStart);
  for (const n of held) markKey(n, true);
}
function markKey(n, on, src){ const k = $(`.key[data-n="${n}"]`); if (k) k.classList.toggle('down', on); }
function kbdPointer(){
  const host = $('#kbd'), active = new Map();
  const noteAt = (x, y) => { const el = document.elementFromPoint(x, y); const k = el && el.closest && el.closest('.key'); return k ? { n:+k.dataset.n, k } : null; };
  const velOf = (y, k) => { const r = k.getBoundingClientRect(); return clamp(.45 + .55 * (y - r.top) / r.height, .3, 1); };
  host.addEventListener('pointerdown', e => { e.preventDefault(); host.setPointerCapture(e.pointerId); const h = noteAt(e.clientX, e.clientY); if (!h) return; active.set(e.pointerId, h.n); noteOn(h.n, velOf(e.clientY, h.k)); });
  host.addEventListener('pointermove', e => { if (!active.has(e.pointerId)) return; const h = noteAt(e.clientX, e.clientY); const cur = active.get(e.pointerId); if (h && h.n !== cur){ noteOff(cur); active.set(e.pointerId, h.n); noteOn(h.n, velOf(e.clientY, h.k)); } });
  const up = e => { if (!active.has(e.pointerId)) return; noteOff(active.get(e.pointerId)); active.delete(e.pointerId); };
  host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up); host.addEventListener('lostpointercapture', up);
}

// ---- Pantalla LCD ----
function lcd(){
  const pr = currentPreset();
  const num = pr.real ? 'R' + String(pr.ri + 1).padStart(2, '0') : pr.num ? String(pr.num).padStart(2, '0') : 'S' + 'ABCD'[pr.bank];
  $('#lcd1').textContent = `${num} ${(pr.name || '').toUpperCase()}`;
  const parts = [`BPM ${S.bpm}`, `OCT ${S.oct}`]; if (S.arp.on) parts.push('ARP'); if (S.hold) parts.push('HOLD'); if (S.seq.playing) parts.push(S.song.on && S.song.chain.length ? `CANCIÓN ${PLAY.pos + 1}/${S.song.chain.length}` : `▶ ${S.seq.slot}${S.bass.on ? '+303' : ''}`); if (sessionRec) parts.push('● REC');
  $('#lcd2').textContent = parts.join(' · ');
}
function drawScope(){
  requestAnimationFrame(drawScope);
  const cv = $('#scope'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  if (A.analyser){ const d = new Uint8Array(A.analyser.fftSize); A.analyser.getByteTimeDomainData(d);
    g.strokeStyle = '#1d2a1a'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x < W; x++){ const v = d[Math.floor(x / W * d.length)] / 128 - 1; const y = H / 2 - v * H * .45; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  // paso actual del secuenciador
  if (ctx){ while (uiQueue.length && uiQueue[0].t <= ctx.currentTime){ const { step, pos } = uiQueue.shift(); if (pos != null && pos >= 0) songFollow(pos); $$('.st.now').forEach(e => e.classList.remove('now')); $$(`.st[data-s="${step}"]`).forEach(e => e.classList.add('now')); } }
}

// ---- MIDI ----
function initMidi(){
  if (!navigator.requestMIDIAccess) { $('#midiInfo').textContent = 'Este navegador no tiene MIDI. Usa Chrome o Edge en computador o Android.'; return; }
  navigator.requestMIDIAccess().then(acc => {
    const bind = () => { const names = []; acc.inputs.forEach(inp => { names.push(inp.name); inp.onmidimessage = m => {
      const [st, d1, d2] = m.data, cmd = st & 0xf0;
      if (cmd === 0x90 && d2 > 0) noteOn(d1, d2 / 127); else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) noteOff(d1);
      else if (cmd === 0xb0 && d1 === 64) setHold(d2 >= 64);
      else if (cmd === 0xb0 && d1 === 1){ S.P.cutoff = 60 * Math.pow(300, d2 / 127); synthKnobs[4].refresh(); }
    }; }); $('#midiInfo').textContent = names.length ? `🎹 Conectado: ${names.join(', ')}. La perilla de modulación mueve el filtro y el pedal sostiene.` : 'Conecta un teclado MIDI por USB y toca: Vibra Sampler lo detecta solo.'; };
    bind(); acc.onstatechange = bind;
  }).catch(() => {});
}

// ---- Teclado del computador ----
const downKeys = new Set();
addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (e.code === 'Space'){ e.preventDefault(); setPlaying(!S.seq.playing); return; }
  if (downKeys.has(k)) return; downKeys.add(k);
  if (k in KEYMAP){ e.preventDefault(); noteOn(kbStart + KEYMAP[k], .8); return; }
  if (k === 'z') return setOct(S.oct - 1); if (k === 'x') return setOct(S.oct + 1);
  if ('1234'.includes(k)){ initAudio().then(() => playPad(+k - 1)); }
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); downKeys.delete(k); if (k in KEYMAP) noteOff(kbStart + KEYMAP[k]); if ('1234'.includes(k)) stopPad(+k - 1); });
addEventListener('blur', () => { downKeys.clear(); held.forEach(n => noteOff(n)); });
function setOct(o){ allNotesOff(); S.oct = clamp(o, 0, 7); store.set('oct', S.oct); renderKbd(); lcd(); }

// ---- Conexiones de la interfaz ----
function wire(){
  $$('.tabs button').forEach(b => b.onclick = () => { $$('.tabs button').forEach(x => x.setAttribute('aria-selected', x === b)); $$('.tab').forEach(t => t.classList.toggle('on', t.id === 't-' + b.dataset.t)); if (b.dataset.t === 'sampler') for (let i = 0; i < 4; i++) drawWave(i); scrollTo({ top:0, behavior:'smooth' }); });
  $('#playBtn').onclick = () => setPlaying(!S.seq.playing);
  $('#bpmDown').onclick = () => setBpm(S.bpm - 1); $('#bpmUp').onclick = () => setBpm(S.bpm + 1);
  let rep; const hold = (el, d) => { el.addEventListener('pointerdown', () => { rep = setTimeout(function r(){ setBpm(S.bpm + d); rep = setTimeout(r, 60); }, 400); }); ['pointerup','pointerleave','pointercancel'].forEach(ev => el.addEventListener(ev, () => clearTimeout(rep))); };
  hold($('#bpmDown'), -1); hold($('#bpmUp'), 1);
  $('#recBtn').onclick = toggleSessionRec;
  $('#octDown').onclick = () => setOct(S.oct - 1); $('#octUp').onclick = () => setOct(S.oct + 1);
  $('#holdBtn').onclick = () => setHold(!S.hold);
  const setArp = on => { S.arp.on = on; if (!on){ S.arp.notes = []; S.arp.pressed.clear(); allNotesOff(); } $('#arpOn').checked = on; $('#arpQuick').setAttribute('aria-pressed', on); saveArp(); lcd(); };
  $('#arpOn').onchange = e => setArp(e.target.checked); $('#arpQuick').onclick = () => setArp(!S.arp.on);
  $('#arpMode').value = S.arp.mode; $('#arpRate').value = S.arp.rate; $('#arpOct').value = String(S.arp.oct); $('#arpLatch').checked = S.arp.latch;
  $('#arpMode').onchange = e => { S.arp.mode = e.target.value; saveArp(); }; $('#arpRate').onchange = e => { S.arp.rate = e.target.value; saveArp(); };
  $('#arpOct').onchange = e => { S.arp.oct = +e.target.value; saveArp(); }; $('#arpLatch').onchange = e => { S.arp.latch = e.target.checked; if (!S.arp.latch && !S.arp.pressed.size) S.arp.notes = []; saveArp(); };
  setArp(S.arp.on);
  $('#lfoDest').value = S.lfo.dest; $('#lfoRate').value = S.lfo.rate;
  $('#lfoDest').onchange = e => { S.lfo.dest = e.target.value; S.lfo._auto = false; store.set('lfo', S.lfo); applyLfo(); };
  $('#lfoRate').onchange = e => { S.lfo.rate = e.target.value; store.set('lfo', S.lfo); applyLfo(); };
  $('#delayDiv').value = S.fx.delayDiv; $('#delayDiv').onchange = e => { S.fx.delayDiv = e.target.value; saveFx(); };
  $('#revSize').value = String(S.fx.revSize); $('#revSize').onchange = e => { S.fx.revSize = +e.target.value; saveFx(); if (ctx) A.conv.buffer = makeIR(S.fx.revSize); };
  const ps = $('#patSel'); ps.innerHTML = Object.keys(PATTERNS).map(n => `<option>${n}</option>`).join('') + '<option value="" disabled>— Mi patrón —</option>';
  ps.value = store.get('patName', 'House'); S.seq.patName = ps.value;
  ps.onchange = () => { const n = ps.value; S.seq.pat = patFrom(n); S.seq.patName = n; savePats(); store.set('patName', n); if (PATTERNS[n].bpm) setBpm(PATTERNS[n].bpm); renderSeq(); lcd(); };
  $('#realSync').checked = S.realSync; $('#realSync').onchange = e => { S.realSync = e.target.checked; store.set('realSync', S.realSync); if (RP.src) realPlay(RP.i, RP.viaRit); };
  $('#realStop').onclick = () => realStop();
  const rl = $('#ritLoop'); rl.innerHTML = '<option value="">Ninguno</option>' + REAL.map((r, i) => r.c === 'shot' ? '' : `<option value="${i}">${r.n.replace(/[<>&]/g, '')} · ${Math.round(r.b)} BPM</option>`).join('');
  rl.value = S.ritLoop; rl.onchange = () => { S.ritLoop = rl.value; store.set('ritLoop', S.ritLoop); if (S.ritLoop === ''){ if (RP.viaRit) realStop(); } else if (S.seq.playing) realPlay(+S.ritLoop, true); };
  $('#kitSel').value = S.seq.kit; $('#kitSel').onchange = e => { S.seq.kit = e.target.value; store.set('kit', S.seq.kit); initAudio().then(() => drum('kick', ctx.currentTime, .9)); };
  $('#seqClear').onclick = () => { S.seq.pat = patFrom('Vacío'); savePats(); renderSeq(); };
  $$('.pad').forEach(p => { const i = +p.dataset.b; p.addEventListener('pointerdown', e => { e.preventDefault(); initAudio().then(() => playPad(i)); }); p.addEventListener('pointerup', () => stopPad(i)); p.addEventListener('pointerleave', () => stopPad(i)); });
  $('#aboutBtn').onclick = () => $('#about').showModal(); $('#aboutClose').onclick = () => $('#about').close();
  $('#about').addEventListener('click', e => { if (e.target.id === 'about') e.target.close(); });
  // primer toque desbloquea el audio (iOS)
  const unlock = () => { initAudio(); removeEventListener('pointerdown', unlock, true); removeEventListener('keydown', unlock, true); };
  addEventListener('pointerdown', unlock, true); addEventListener('keydown', unlock, true);
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { renderKbd(); for (let i = 0; i < 4; i++) drawWave(i); }, 150); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) allNotesOff(); });
  // instalación
  let ev = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; $('#installBtn').hidden = false; });
  $('#installBtn').onclick = async () => { if (!ev) return; ev.prompt(); await ev.userChoice; ev = null; $('#installBtn').hidden = true; };
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

/* =====================================================================
   INICIO
   ===================================================================== */
(async () => {
  factorySamples();
  await loadBanks();
  $('#bpmVal').textContent = S.bpm;
  buildKnobs(); renderPresets(); renderReal(); renderBanks(); renderSeq(); renderDrumSlots(); wireBass(); renderBass(); wireSong(); renderSong(); renderKbd(); kbdPointer(); wire(); lcd(); initMidi();
  if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !navigator.standalone) $('#midiInfo').insertAdjacentHTML('afterend', '<p class="hint">📲 Para instalarla en iPhone: Compartir → “Agregar a inicio”.</p>');
  window.__vs = { PLAY, B, S, banks, voices, noteOn, noteOff, setPlaying, playPad, initAudio, A:() => A, ctx:() => ctx, selectInst, REAL, RP, realPlay, realStop, realToBank, setBpm };
})();
})();
