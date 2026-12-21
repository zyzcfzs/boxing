'use strict';
// Parametric surfaces. Normals come from the partial derivatives of the actual
// deformed surface, including seams, instead of from the original primitive.
function surface(cols, rows, sample) {
  const v = [], i = [], eps = .0001;
  for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) {
    const u = x/cols, t = y/rows, p = sample(u, t), a = sample(u+eps, t), b = sample(u-eps, t),
      c = sample(u, min(1, t+eps)), d = sample(u, max(0, t-eps));
    const ax = a[0]-b[0], ay = a[1]-b[1], az = a[2]-b[2], bx = c[0]-d[0], by = c[1]-d[1], bz = c[2]-d[2];
    const nx = ay*bz-az*by, ny = az*bx-ax*bz, nz = ax*by-ay*bx, l = hypot(nx, ny, nz) || 1;
    v.push(...p, nx/l, ny/l, nz/l, u, 1-t);
    const j = y*(cols+1)+x;
    if (x && y) i.push(j-cols-2, j-cols-1, j, j-cols-2, j, j-1);
  }
  return {v, i, cols, rows};
}
// Sections are [height, width radius, depth radius, forward offset].
function lathe(profile, n=24, steps=2, shape=null) {
  return surface(n, (profile.length-1)*steps, (u, t) => {
    const f = t*(profile.length-1), k = min(profile.length-2, Math.floor(f)), s = f-k;
    const sample = (j) => {
      const a = profile[max(0, k-1)][j] || 0, b = profile[k][j] || 0,
        c = profile[k+1][j] || 0, d = profile[min(profile.length-1, k+2)][j] || 0;
      return b+.5*s*(c-a+s*(2*a-5*b+4*c-d+s*(3*b-3*c+d-a)));
    };
    const angle = (u-.5)*TAU, x = sin(angle)*max(.0001, sample(1)), y = sample(0), z = cos(angle)*max(.0001, sample(2))+sample(3);
    return shape ? shape(x, y, z, angle, t) : [x, y, z];
  });
}
function cube() {
  const v = [], i = [];
  for (let axis = 0; axis < 3; axis++) for (const s of [-1, 1]) {
    const j = v.length/8;
    for (let k = 0; k < 4; k++) {
      const p = [0, 0, 0], n = [0, 0, 0], u = k === 1 || k === 2 ? 1 : 0, t = k > 1 ? 1 : 0;
      p[axis] = s*.5;
      n[axis] = s;
      p[(axis+1)%3] = (u-.5)*s;
      p[(axis+2)%3] = t-.5;
      v.push(...p, ...n, u, 1-t);
    }
    i.push(j, j+1, j+2, j, j+2, j+3);
  }
  return {v, i};
}
// Reuse the same vertex buffer for fighting and close-up views. At fight
// distance skip alternate grid samples, preserving seams and the end rings.
function fightIndices(shape, stepX, stepY) {
  const {cols, rows} = shape, row = cols+1;
  const indices = [];
  for (let y=0; y<rows; y+=stepY) {
    const top = min(rows, y+stepY)*row;
    for (let x=0; x<cols; x+=stepX) {
      const right = min(cols, x+stepX);
      const a = y*row+x, b = y*row+right;
      indices.push(a,b,top+right, a,top+right,top+x);
    }
  }
  return new Uint16Array(indices);
}
function registerMeshes(e) {
  const ball = (n) => surface(n, n/2, (u, t) => {
    const a = u*TAU, b = (t-.5)*3.1414;
    return [sin(a)*cos(b), sin(b), cos(a)*cos(b)];
  });
  e.mesh('ball', ball(24));
  e.mesh('spectator', ball(8), null, 0, 352);
  e.mesh('small', ball(12), null, 0, 96);
  e.mesh('block', cube());
  e.mesh('pole', lathe([[-.5, .001, .001], [-.5, 1, 1], [.5, 1, 1], [.5, .001, .001]], 16, 1));
  e.mesh('capsule', lathe([[-.5, .1, .1], [-.45, .74, .74], [-.35, 1, 1], [.35, 1, 1], [.45, .74, .74], [.5, .1, .1]], 16));
  const bell = (a, w) => Math.exp(-a*a/(w*w));
  // Broaden the lats, carve a central groove and shape the pectoral and rectus muscles.
  e.mesh('torso', lathe([
    [0, .126, .101], [.07, .154, .112], [.15, .151, .114], [.225, .159, .116],
    [.31, .181, .125], [.385, .201, .137], [.443, .216, .144], [.50, .234, .137],
    [.553, .227, .114], [.591, .178, .083], [.627, .103, .073], [.68, .065, .061]
  ], 72, 6, (x, y, z, a) => {
    const f = max(0, cos(a)), ax = abs(x);
    if (z > 0) {
      const line = .381+.06*ax+.034*pow(ax/.22, 4);
      const pec = smooth((y-line)/.055)*smooth((.58-y)/.107)*smooth(ax/.033)*.033;
      const ab = (bell(y-.335, .034)+bell(y-.258, .034)+bell(y-.181, .043)+.54*bell(y-.085, .07))*bell(ax-.05, .049);
      z += f*(pec+.019*ab-.007*bell(x, .009)+.011*bell(ax-.131, .031)*bell(y-.28, .12));
    } else z += bell(x, .022)*.014-bell(ax-.103, .066)*bell(y-.48, .13)*.021;
    return [x, y, z];
  }));
  e.mesh('face', lathe([
    [-.143, .027, .036, .062], [-.133, .053, .064, .044], [-.113, .076, .083, .024],
    [-.083, .092, .096, .009], [-.052, .098, .108, .001], [-.022, .106, .114, -.002],
    [.008, .105, .113, -.005], [.04, .106, .123, -.004], [.076, .105, .118, -.007],
    [.109, .092, .102, -.01], [.134, .064, .074, -.012], [.149, .01, .014, -.01]
  ], 64, 5, (x, y, z, a) => {
    if (z > .01) {
      const ax = abs(x), f = cos(a);
      z += f*(.013*bell(ax-.062, .035)*bell(y+.025, .025)-.012*bell(ax-.045, .027)*bell(y-.004, .015)
        +.009*bell(ax-.045, .037)*bell(y-.023-ax*.13, .015)+.009*bell(x, .05)*bell(y+.081, .04)
        +.009*bell(x, .036)*bell(y+.123, .02));
    }
    return [x, y, z];
  }));
  e.mesh('nose', lathe([[-.054, .009, .009, .111], [-.046, .023, .014, .118], [-.036, .021, .022, .122],
    [-.022, .016, .018, .118], [.011, .012, .012, .111], [.034, .016, .009, .108]], 24, 3));
  const scalp = [[-.012, .108, .119, -.008], [.056, .111, .127, -.007], [.096, .109, .121, -.008],
    [.126, .093, .104, -.009], [.148, .062, .073, -.01], [.159, .001, .002, -.01]];
  e.mesh('hair', lathe(scalp, 64, 4, (x, y, z, a, t) => {
    const f = cos(a);
    return [x, y+(.03+.07*smooth((f-.45)*3)-.06*max(0, -f))*(1-t)**1.6, z];
  }));
  e.mesh('beard', lathe([[-.15, .018, .032, .064], [-.14, .059, .069, .045], [-.115, .08, .087, .024],
    [-.085, .095, .101, .008], [-.065, .099, .109, .001]], 48, 3, (x, y, z, a, t) => {
      const f = cos(a);
      return [x, y+(.073*bell(f-.33, .27)-.036*bell(f-1, .12))*t**2, z];
  }));
  e.mesh('trunks', lathe([[-.167, .191, .127], [-.122, .186, .128], [-.04, .179, .132], [.052, .166, .121], [.093, .156, .118]], 48, 3,
    (x, y, z, a, t) => [x*(1+.018*sin(16*a)*(1-t)), y, z*(1+.026*sin(a*15)*(1-t))]));
  e.mesh('belt', lathe([[-.5, .99, .99], [-.46, 1, 1], [.46, 1, 1], [.5, .99, .99]], 48, 1));
  e.mesh('shortLeg', lathe([[-.51, .91, .91], [-.47, 1, 1], [-.26, .98, .99], [.28, .93, .94], [.49, .72, .74]], 32, 3,
    (x, y, z, a, t) => [x*(1+.022*sin(a*12)), y, z*(1+.027*sin(a*11))]));
  e.mesh('upper', lathe([[-.5, .42, .4], [-.38, .98, .89], [-.17, 1.05, 1], [.04, .96, 1.07], [.28, .84, .94], [.46, .65, .72], [.5, .28, .27]], 24));
  e.mesh('fore', lathe([[-.5, .37, .37], [-.44, .88, .86], [-.29, 1, 1], [.01, .89, .83], [.33, .64, .67], [.5, .6, .61]], 20));
  e.mesh('calf', lathe([[-.5, .34, .32], [-.45, .84, .83], [-.22, 1, 1], [.01, .87, .9], [.35, .51, .53], [.5, .54, .55]], 20));
  // Leather knuckle dome, a slightly pinched wrist and a separate thumb.
  e.mesh('glove', lathe([[-.093, .05, .045], [-.072, .079, .065], [-.031, .094, .084],
    [.027, .108, .1], [.074, .104, .096], [.109, .09, .078], [.135, .059, .055], [.145, .0001, .0001]], 40, 4,
    (x, y, z, a) => [x*(1+.125*cos(a)**2), y, z+.016*sin(y*15)]));
  e.mesh('shoe', lathe([[-.051, .055, .131, .052], [-.036, .061, .143, .05], [-.006, .06, .137, .048],
    [.025, .054, .098, .016], [.06, .05, .066, -.009], [.111, .05, .061, -.009]], 24));
}
