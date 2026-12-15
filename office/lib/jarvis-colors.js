/* Session colours belong to the observed identity, independent of how often
   the current tool, state, session order or provider label changes. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OfficeJarvisColors = factory();
})(globalThis, function () {
  'use strict';

  function swatch(id, base, light, edge) {
    return Object.freeze({id, base:Object.freeze(base), light:Object.freeze(light), edge:Object.freeze(edge)});
  }
  const rest = swatch('jarvis', [.055,.26,.93], [.84,.96,1], [.0667,.6968,.9144]);
  // Each pair is the body and the glint on its moving edge. The brightest
  // points keep some of that pigment so even a small field has a clear hue.
  const families = {
    code: [
      [0x06a477,0x54f2bd], [0x08c989,0x39fcd3], [0x22d9b0,0x75fce1], [0x10bdaa,0x46ffd1],
      [0x00c2c9,0x4ce9fe], [0x04dde4,0x36f7b8], [0x28e8ce,0x88fbde], [0x50f1b6,0x20e4f7]
    ],
    build: [
      [0x22ac68,0x54f99e], [0x18cf73,0x88ffac], [0x40e779,0xbbff89], [0x80db57,0xd3fb73],
      [0x93ec42,0x4dffa0], [0x69c54c,0xaeed75], [0xbce94f,0x82ff92], [0x89f29d,0xbdfb70]
    ],
    read: [
      [0x1674ff,0x39baff], [0x1c93fd,0x66dcff], [0x0aadee,0x45f0ea], [0x10c9fe,0x8fdaff],
      [0x54a5ff,0x93deff], [0x229dee,0x2fdaf8], [0x54d8f6,0x77fbf9], [0x73ceff,0x61f5d7]
    ],
    search: [
      [0x4659f4,0x9388ff], [0x367cff,0x64c0ff], [0x556fff,0x709bff], [0x657bf9,0xb8aaff],
      [0x7971ff,0x8ed6ff], [0x729bff,0x91d4ff], [0x92b7fa,0xb2ebff], [0x9185fa,0xc7aeff]
    ],
    think: [
      [0x8050f3,0xa58bff], [0x9d62ff,0xc59aff], [0xa774df,0xefadff], [0xc371fb,0xefb1ff],
      [0xac8eff,0xd9bdff], [0xca48fb,0xe394ff], [0xe484fb,0xb89bff], [0xdca4ff,0xaea0ff]
    ],
    run: [
      [0xf78f56,0xffcf8c], [0xf4a046,0xffc784], [0xf9b24b,0xffd862], [0xf6c845,0xfff290],
      [0xffb286,0xffe5a3], [0xe2d351,0xfff490], [0xf8e873,0xc3ff95], [0xf5d98b,0xffbe7a]
    ],
    test: [
      [0xf259ac,0xff97d7], [0xe557d6,0xff8ee8], [0xe87cec,0xffbee8], [0xfa6eaa,0xffb68d],
      [0xff86ae,0xf9bdd7], [0xfb98db,0xffbcea], [0xfdb4c4,0xffd493], [0xfe75d9,0xfcaef9]
    ]
  };
  const rgb = n => [n>>16, n>>8&255, n&255].map(v => v/255);
  const palette = [];
  for (const [kind, pairs] of Object.entries(families)) {
    pairs.forEach(([a,b], index) => {
      const base = rgb(a), edge = rgb(b);
      const light = edge.map(v => .62+.38*v);
      palette.push({kind, color:swatch(kind+'-'+index, base, light, edge),
        tone:base.map((v,i) => .6*v+.22*edge[i]+.18*light[i])});
    });
  }
  // Approximate the normal mixture on screen and measure separation once.
  const distances = palette.map(a => palette.map(b =>
    Math.hypot(a.tone[0]-b.tone[0], a.tone[1]-b.tone[1], a.tone[2]-b.tone[2])));

  function create(random=Math.random) {
    let active = new Map();
    const recent = new Map(), previous = [];
    function pick(kind, counts) {
      let best = -Infinity, selected = 0;
      const fewest = Math.min(...counts);
      // A disappearing trail is still on screen. Reserve its colour while
      // other choices remain, in case the next observation restores it.
      const spare = counts.some((n,i) => n === fewest && !previous.includes(i));
      for (let i=0; i<palette.length; i++) {
        if (counts[i] !== fewest || (spare && previous.includes(i))) continue;
        let gap = .52;
        for (let j=0; j<counts.length; j++) {
          if (counts[j]>fewest) gap = Math.min(gap, distances[i][j]);
        }
        // Prefer the original task family. A crowded family may borrow a
        // more distinct shade when several copies work side by side.
        const match = palette[i].kind === kind;
        const bonus = match ? .27*Math.min(1, gap/.34) : 0;
        const score = gap + bonus + .045*random();
        if (score > best) {best=score;selected=i;}
      }
      return selected;
    }
    function assign(mains) {
      const sessions = mains.concat(mains.flatMap(m => m.children || []));
      const next = new Map(), counts = new Uint32Array(palette.length);
      // Reserve all known identities before allocating to any newcomers.
      for (const {id} of sessions) {
        const index = active.get(id) ?? recent.get(id);
        if (index === undefined || next.has(id)) continue;
        recent.delete(id);
        next.set(id,index);
        counts[index]++;
      }
      for (const [id,index] of active) if (!next.has(id)) {
        recent.set(id,index);
        previous.push(index);
        if (previous.length>5) previous.shift();
      }
      // Only absent identities age out. A hidden window or long-running
      // session consumes no extra slots as heartbeats arrive.
      while (recent.size>512) recent.delete(recent.keys().next().value);
      for (const {id,kind} of sessions) {
        if (id == null || next.has(id)) continue;
        const index = pick(kind,counts);
        next.set(id,index);
        counts[index]++;
      }
      active = next;
    }
    function get(id) {
      return palette[active.get(id) ?? recent.get(id)]?.color ?? rest;
    }
    return {assign,get};
  }
  return Object.freeze({create});
});
