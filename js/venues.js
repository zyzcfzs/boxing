'use strict';
// Everything on the canvas, walls and arena bowl is painted here at launch.
function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d', {willReadFrequently: true}), w, h, seeded(382));
  return c;
}
function glow(ctx, x, y, r, c) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c);
  g.addColorStop(1, 'transparent');
  ctx.fillStyle = g;
  ctx.fillRect(x-r, y-r, 2*r, 2*r);
}
function type(ctx, text, x, y, size, c) {
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(.78, 0, -.18, 1, 0, 0);
  ctx.fillStyle = c;
  ctx.textAlign = 'center';
  ctx.font = '900 '+size+'px Arial, sans-serif';
  ctx.fillText(text, 0, size*.34);
  ctx.restore();
}
function grit(ctx, w, h, amount) {
  const data = ctx.getImageData(0, 0, w, h), p = data.data, rng = seeded(56);
  for (let i = 0; i < p.length; i += 4) {
    const v = (rng()-.5)*amount;
    p[i] += v;
    p[i+1] += v;
    p[i+2] += v;
  }
  ctx.putImageData(data, 0, 0);
}
function matArt(ctx, w, h, rng, gym) {
  const g = ctx.createRadialGradient(512, 512, 60, 512, 512, 680);
  g.addColorStop(0, gym ? '#9d896e' : '#44638e');
  g.addColorStop(1, gym ? '#65534a' : '#24406a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ffffff84';
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, 928, 928);
  ctx.beginPath();
  ctx.arc(512, 512, 224, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(512, 512, 213, 0, TAU);
  ctx.stroke();
  type(ctx, gym ? 'WESTSIDE' : 'RINGSIDE', 512, 510, 97, '#ffffffac');
  type(ctx, gym ? 'B O X I N G   C L U B' : 'B O X I N G', 512, 572, 25, '#ffffffac');
  for (let i = 0; i < 4; i++) {
    ctx.translate(1024, 0);
    ctx.rotate(Math.PI*.5);
    type(ctx, gym ? 'WESTSIDE • EST. 1978' : 'R I N G S I D E', 512, 91, 30, '#ffffffa6');
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = i%2 ? '#ffffffab' : '#dc4249cb';
      ctx.beginPath();
      const x = 143+j*28;
      ctx.moveTo(x, 73);
      ctx.lineTo(x+18, 73);
      ctx.lineTo(x+8, 107);
      ctx.lineTo(x-10, 107);
      ctx.fill();
    }
  }
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = rng() < .5 ? '#10081510' : '#ffffff10';
    ctx.fillRect(rng()*1024, rng()*1024, rng()*15, 1);
  }
  grit(ctx, w, h, 20);
}
function arenaArt(ctx, w, h, rng) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [p, c] of [[0, '#020510'], [.22, '#0b1528'], [.46, '#192d4c'], [.7, '#0b1a31'], [1, '#090f19']]) g.addColorStop(p, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Tiers of seats, LED fascia and distant flashbulbs.
  for (let tier = 0; tier < 3; tier++) {
    const y = 554+tier*133;
    ctx.fillStyle = '#09101f';
    ctx.fillRect(0, y-33, w, 35);
    ctx.fillStyle = tier === 1 ? '#c73e42' : '#406096';
    ctx.fillRect(0, y-31, w, 3);
    ctx.fillStyle = '#719ec4';
    ctx.fillRect(0, y-4, w, 2);
    for (let i = 0; i < w; i += 128) type(ctx, i%256 === 0 ? 'R I N G S I D E' : '★   ★   ★', i+64, y-17, 14, '#a6bdd4');
    for (let j = 0; j < 8; j++) for (let i = 0; i < w; i += 10) {
      const x = i+rng()*5, yy = y+14*j+rng()*4;
      if (i%256 < 27) continue;
      ctx.fillStyle = ['#132138', '#091323', '#2c415e', '#1b3048', '#38465c', '#422338'][Math.floor(rng()*6)];
      ctx.beginPath();
      ctx.arc(x, yy, 3, 0, TAU);
      ctx.fill();
      ctx.fillRect(x-4, yy+3, 9, 9);
      if (rng() < .034) glow(ctx, x, yy, 7, '#cae5ff');
    }
  }
  for (let i = -256; i < w+256; i += 512) {
    const x = i+130;
    ctx.fillStyle = '#070f1a';
    ctx.fillRect(x-104, 388, 208, 108);
    ctx.fillStyle = '#1a3559';
    ctx.fillRect(x-98, 394, 196, 96);
    type(ctx, 'RINGSIDE', x, 436, 39, '#e4ebef');
    type(ctx, 'B O X I N G', x, 467, 14, '#ff554e');
    for (let j = 0; j < 2; j++) {
      ctx.fillStyle = j ? '#a53443' : '#244886';
      ctx.fillRect(x+121+j*55, 342, 43, 146);
      type(ctx, '★', x+143+j*55, 447, 23, '#f5eedb');
    }
  }
  // Pools of light, steel trusses, and banks of cool white lamps.
  for (let i = -1; i <= 12; i++) {
    const x = (i+.37)*w/12, y = 279+44*sin(i*Math.PI*.5);
    glow(ctx, x, y, 350, 'rgba(69,131,213,.54)');
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(.12*cos(i*Math.PI*.5));
    ctx.fillStyle = '#080e19';
    ctx.fillRect(-105, -35, 210, 71);
    for (let j = -3; j <= 3; j++) for (let k = -1; k <= 1; k++) {
      const xx = 27*j, yy = k*21;
      glow(ctx, xx, yy, 43, '#a9d8ff');
      ctx.fillStyle = '#f5fcff';
      ctx.beginPath();
      ctx.arc(xx, yy, 7, 0, TAU);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 0, 0, 134, '#568dd4ad');
    const beam = ctx.createLinearGradient(0, 14, 0, 490);
    beam.addColorStop(0, '#72b8ff42');
    beam.addColorStop(1, '#679ddd00');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-81, 0);
    ctx.lineTo(78, 0);
    ctx.lineTo(350, 490);
    ctx.lineTo(-177, 490);
    ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = '#c2d7f892';
    ctx.fillRect(rng()*w, 130+rng()*600, 1.5, 1.5);
  }
  grit(ctx, w, h, 9);
}
function gymArt(ctx, w, h, rng) {
  ctx.fillStyle = '#3e312a';
  ctx.fillRect(0, 0, w, h);
  for (let j = 0; j < 70; j++) for (let i = -1; i < w/46; i++) {
    ctx.fillStyle = ['#82503d', '#784638', '#744333', '#8a5945'][Math.floor(rng()*4)];
    ctx.fillRect(i*46+(j%2)*23, j*18, 44, 16);
  }
  for (let i = 0; i < w; i += 512) {
    ctx.fillStyle = '#322925';
    ctx.fillRect(i, 180, 22, 740);
    ctx.fillStyle = '#22242a';
    ctx.fillRect(i+40, 320, 435, 193);
    for (let j = 0; j < 8; j++) for (let k = 0; k < 3; k++) {
      ctx.fillStyle = ['#ffe1a6', '#c8c2aa', '#f4daba'][Math.floor(rng()*3)];
      ctx.fillRect(i+47+j*54, 327+k*61, 49, 57);
    }
    glow(ctx, i+240, 421, 316, '#ffd891b0');
    ctx.fillStyle = '#251f20';
    ctx.fillRect(i+49, 560, 420, 261);
    const m = ctx.createLinearGradient(0, 560, 0, 821);
    m.addColorStop(0, '#a29e91');
    m.addColorStop(.45, '#635f58');
    m.addColorStop(1, '#b99069');
    ctx.fillStyle = m;
    ctx.fillRect(i+56, 566, 406, 247);
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = ['#7b2c25', '#b09d7e', '#442b2a'][k];
      ctx.fillRect(i+56, 669+k*38, 406, 6);
      ctx.fillStyle = '#443e37';
      ctx.fillRect(i+151+105*k, 566, 4, 247);
    }
    type(ctx, 'WESTSIDE   •   BOXING CLUB', i+254, 536, 27, '#ffe3b8');
    ctx.fillStyle = '#ffffff2e';
    ctx.beginPath();
    ctx.moveTo(i+216, 566);
    ctx.lineTo(i+291, 566);
    ctx.lineTo(i+201, 813);
    ctx.lineTo(i+124, 813);
    ctx.fill();
  }
  grit(ctx, w, h, 19);
}
function registerVenues(e) {
  const plane = surface(1, 1, (u, t) => [u-.5, 0, .5-t]);
  for (const gym of [false, true]) {
    const key = gym ? 'gym' : 'arena';
    const backdrop = surface(96, 1, (u, t) => [sin(u*TAU), t, -cos(u*TAU)]);
    const wall = paint(4096, 1024, gym ? gymArt : arenaArt);
    e.mesh(key, backdrop, e.texture(wall), 2, 1);
    const floor = paint(1024, 1024, (ctx, w, h, rng) => matArt(ctx, w, h, rng, gym));
    e.mesh(key+'Mat', plane, e.texture(floor), 1, 1);
  }
  const wood = paint(512, 512, (ctx, w, h, rng) => {
    for (let i = 0; i < 32; i++) {
      ctx.fillStyle = i%2 ? '#7e553d' : '#855c3d';
      ctx.fillRect(0, i*16, w, 15);
      ctx.fillStyle = '#553829';
      ctx.fillRect(rng()*w, i*16, 1, 15);
    }
    grit(ctx, w, h, 19);
  });
  e.mesh('wood', plane, e.texture(wood), 1, 1);
  const sh = paint(128, 128, (ctx) => glow(ctx, 64, 64, 64, '#000000fa'));
  e.mesh('shadow', plane, e.texture(sh), 3, 32);
  // Permanent geometry and instance colors are uploaded just once, including
  // all four ropes on each side. Draw ropes last so foreground alpha blends correctly.
  e.freeze('arena', () => buildVenue(e, false));
  e.freeze('gym', () => buildVenue(e, true));
  e.freeze('arena', () => buildCrowd(e), -2);
  e.freeze('ring', () => buildRopes(e), -1);
  // Fill distant pixels last, after opaque geometry has populated depth.
  // Shadows and translucent ropes still need to follow the backdrop.
  const layer = b => b.mode === -1 ? 3 : b.mode === 3 ? 2 : b.mode === 2 ? 1 : 0;
  e.batches.sort((a,b) => layer(a)-layer(b));
}
const ringWall = i => transform(null, 0, 0, 0, 0, i*TAU/4);
function buildRopes(e) {
  const bands = ['#245cc0', '#e6e8ed', '#f4f0dc', '#d22635'];
  for (let i=0; i<4; i++) {
    const m = ringWall(i), pad = i%2 ? '#1844a7' : '#c92331';
    for (let j=0; j<4; j++) {
      const y = .406+j*.288;
      e.add('pole', segment(m, vec(-3.16,y,3.14), vec(3.16,y,3.14), .023), bands[j], .36);
    }
    for (let s=-1; s<=1; s+=2) solid(e,'block',m,s*1.33,.839,3.14,.052,.91,.057,WHITE);
    solid(e,'pole',m,3.25,.72,3.25,.078,1.58,.078,INK);
    solid(e,'capsule',m,3.111,.925,3.111,.164,1.25,.164,pad,.4);
    for (let j=0; j<3; j++) solid(e,'belt',m,3.111,.875+j*.092,3.111,.173,.035,.173,WHITE);
  }
}
function buildVenue(e, gym) {
  const key = gym ? 'gym' : 'arena';
  const radius = gym ? 8 : 15;
  solid(e,key,null,0,gym ? -1.9 : -3.7,0,radius,gym ? 10 : 12.25,radius,gym ? '#dedbd4' : '#8499ba',-1);
  solid(e,key+'Mat',null,0,0,0,6.65,1,6.65,'#ffffff',.08);
  solid(e,'block',null,0,-.306,0,6.68,.59,6.68,gym ? '#69392c' : '#13325c');
  if (gym) solid(e,'wood',null,0,-.62,0,18,1,18,WHITE,.09);
  for (let i=0; i<4; i++) {
    const m = ringWall(i);
    for (let s=-1; s<=1; s+=2) {
      if (gym) {
        solid(e,'block',m,1.7*s,3.96,4,2.65,.11,.27,'#fff5d1',-1);
      } else {
        solid(e,'block',m,s*2.53,4.76,3.95,2.54,.18,.94,INK);
        for (let j=0; j<7; j++) solid(e,'block',m,s*2.53+(j-3)*.34,4.65,3.95,.265,.055,.753,'#e1f6ff',-1);
      }
    }
  }
}
function buildCrowd(e) {
  const shirts = ['#141a2e','#242435','#353c50','#422332'];
  // First row first so low quality can simply submit fewer instances.
  for (let row=0; row<2; row++) {
    for (let i=0; i<4; i++) {
      const m = ringWall(i);
      for (let j=0; j<20; j++) {
        const x = (j-9.5)*.51, z = 4.53+row*.84, y = .51+row*.365;
        solid(e,'tiny',m,x,y,z,.134,.164,.132,j%3 ? '#533e39' : '#171926',.05);
        solid(e,'tiny',m,x,y-.437,z,.283,.388,.219,shirts[j%4],.02);
        if (j%8 === 0) solid(e,'tiny',m,x+.21,y,z,.05,.29,.069,'#684a42',.07,0,0,.28);
      }
    }
  }
}
function hangingBags(e, eye, t) {
  for (let i=0; i<4; i++) {
    const m = ringWall(i);
    if (eye[0]*m[8]+eye[2]*m[10] > 4.25) continue;
    for (let j=-1; j<=1; j+=2) {
      const bag = transform(m,j*2.03,0,5.1,0,0,.035*sin(t*1.5+j));
      solid(e,'pole',bag,0,2.31,0,.021,2.6,.021,INK);
      solid(e,'capsule',bag,0,1.07,0,.245,1.75,.245,j === -1 ? '#942c29' : '#382d2a',.42);
      for (let s=-1; s<=1; s+=2) solid(e,'belt',bag,0,1.22+s*.19,0,.249,.047,.249,'#d5ba90');
    }
  }
}
