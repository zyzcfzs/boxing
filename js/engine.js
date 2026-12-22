'use strict';
// Right-handed, column-major transforms. Scratch matrices and points live for one frame.
const TAU = 2*Math.PI, {sin, cos, sqrt, abs, min, max, atan2, hypot, pow} = Math;
const clamp = (v, l=0, h=1) => max(l, min(v, h)), mix = (a, b, t) => a+(b-a)*t;
function smooth(t) {
  t = clamp(t);
  return t*t*(3-2*t);
}
function seeded(seed) { return () => {
  seed = (Math.imul(1664525, seed)+1013904223) >>> 0;
  return seed/4294967296;
}; }
// Reset mi and pi in Engine.begin. Do not keep references to the pools across frames.
const matrices = Array.from({length: 4096}, () => new Float32Array(16));
const points = Array.from({length: 4096}, () => new Float32Array(3));
let mi = 0, pi = 0;
function vec(x, y, z) {
  const v = points[pi++];
  v[0] = x;
  v[1] = y;
  v[2] = z;
  return v;
}
function plus(a, b, s=1) { return vec(a[0]+b[0]*s, a[1]+b[1]*s, a[2]+b[2]*s); }
function sub(a, b) { return plus(a, b, -1); }
function length3(a) { return hypot(a[0], a[1], a[2]); }
function unit(a) {
  const d = length3(a) || 1;
  return vec(a[0]/d, a[1]/d, a[2]/d);
}
function cross(a, b) { return vec(a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]); }
function dot(a, b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
function mat() {
  const a = matrices[mi++];
  a.fill(0);
  a[0] = a[5] = a[10] = a[15] = 1;
  return a;
}
function mul(a, b) {
  const out = matrices[mi++];
  for (let i = 0; i < 16; i += 4) for (let j = 0; j < 4; j++)
    out[i+j] = a[j]*b[i]+a[4+j]*b[i+1]+a[8+j]*b[i+2]+a[12+j]*b[i+3];
  return out;
}
function transform(parent, x=0, y=0, z=0, rx=0, ry=0, rz=0, sx=1, sy=1, sz=1) {
  const t = mat(), a = cos(rx), b = sin(rx), c = cos(ry), d = sin(ry), e = cos(rz), f = sin(rz);
  // Yaw, then pitch, then roll.
  t[0] = (c*e+d*b*f)*sx;
  t[1] = a*f*sx;
  t[2] = (-d*e+c*b*f)*sx;
  t[4] = (-c*f+d*b*e)*sy;
  t[5] = a*e*sy;
  t[6] = (d*f+c*b*e)*sy;
  t[8] = d*a*sz;
  t[9] = -b*sz;
  t[10] = c*a*sz;
  t[12] = x;
  t[13] = y;
  t[14] = z;
  return parent ? mul(parent, t) : t;
}
function point(m, x, y, z) { return vec(m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14]); }
function basis(x, y, z, p) {
  const m = mat();
  m.set(x);
  m.set(y, 4);
  m.set(z, 8);
  m.set(p, 12);
  return m;
}
// Align a unit-height segment (+Y) between joints.
function segment(parent, a, b, w, d=w, extra=0) {
  const axis = sub(b, a), y = unit(axis), x = unit(cross(y, abs(y[2]) > .96 ? vec(0, 1, 0) : vec(0, 0, 1))), z = cross(x, y);
  const m = basis(x, y, z, plus(a, axis, .5));
  const size = length3(axis)+extra;
  for (let i = 0; i < 3; i++) {
    m[i] *= w;
    m[i+4] *= size;
    m[i+8] *= d;
  }
  return parent ? mul(parent, m) : m;
}
function look(eye, target, fov, aspect, offset=0) {
  const z = unit(sub(eye, target)), x = unit(cross(vec(0, 1, 0), z)), y = cross(z, x);
  const v = mat(), p = mat(), f = 1/Math.tan(fov*.5);
  for (let i = 0; i < 3; i++) {
    v[4*i] = x[i];
    v[4*i+1] = y[i];
    v[4*i+2] = z[i];
  }
  v[12] = -dot(x, eye);
  v[13] = -dot(y, eye);
  v[14] = -dot(z, eye);
  p[0] = f/aspect;
  p[5] = f;
  p[8] = -offset;
  p[10] = -1.00334;
  p[11] = -1;
  p[14] = -.20034;
  p[15] = 0;
  return mul(p, v);
}
const palette = new Map();
function rgb(hex) {
  if (typeof hex !== 'string') return hex;
  if (!palette.has(hex)) {
    const n = parseInt(hex.slice(1), 16);
    palette.set(hex, [(n>>16)/255, ((n>>8)&255)/255, (n&255)/255]);
  }
  return palette.get(hex);
}
function tone(hex, k) {
  const c = rgb(hex);
  return vec(c[0]*k, c[1]*k, c[2]*k);
}

// Each mesh has a static vertex/index buffer and a reusable batch of per-instance data.
// Material modes: -2 crowd, -1 foreground-aware ropes, 0 solid,
// 1 textured, 2 emissive panorama, 3 translucent shadow.
const vertexSource = `
attribute vec3 position, normal;
attribute vec2 uv;
attribute vec4 mx,my,mz,origin,paint;
uniform mat4 vp;
uniform mediump float mode;
uniform float seconds;
varying vec3 n,world;
varying vec2 st;
varying vec4 color;
void main(){
  mat4 model=mat4(mx,my,mz,origin);
  vec4 pos=model*vec4(position,1.);
  if(mode < -1.5){
    // Spectator motion stays on the GPU. The torso and head share a phase.
    float phase=dot(origin.xz,vec2(5.4,8.1));
    pos.y+=.072*sin(phase+seconds*(2.+fract(phase)));
  }
  world=pos.xyz;
  // inverse transpose for rotated nonuniformly scaled orthogonal axes
  n=normalize(mat3(mx.xyz,my.xyz,mz.xyz)*(normal/vec3(dot(mx.xyz,mx.xyz),dot(my.xyz,my.xyz),dot(mz.xyz,mz.xyz))));
  st=uv;
  color=paint;
  gl_Position=vp*pos;
}`;
const fragmentSource = `
precision highp float;
varying vec3 n,world;
varying vec2 st;
varying vec4 color;
uniform sampler2D picture;
uniform vec3 eye,light,rim;
uniform float warm;
uniform mediump float mode;
uniform vec4 fighters;
// Smoothly reduce opacity along each camera-to-boxer line, keeping the far
// ropes and the rest of the same rope solid. No camera-angle culling.
float cover(vec2 ray,vec2 center){
  vec2 line=center-eye.xz;
  float len=max(.001,length(line));
  vec2 dir=line/len;
  float along=dot(ray,dir);
  float across=abs(dot(ray,vec2(-dir.y,dir.x)));
  float width=.08+.62*clamp(along/len,0.,1.);
  return (1.-smoothstep(width*.5,width,across))*(1.-smoothstep(len-.24,len+.16,along));
}
void main(){
  vec3 base=color.rgb;
  if(mode>0.5){
    vec4 tex=texture2D(picture,st);
    if(mode>2.5){gl_FragColor=vec4(.012,.014,.035,tex.a*color.r);return;}
    base*=tex.rgb;
    if(mode>1.5){gl_FragColor=vec4(base,1.);return;}
    // The canvas and wood are flat and matte. Their diffuse lighting is
    // constant across each plane, and the textures already contain grain.
    vec3 direct=mix(vec3(1.,.90,.8),vec3(1.,.79,.57),warm);
    vec3 cool=mix(vec3(.44,.69,1.),vec3(1.,.62,.32),warm);
    vec3 sky=mix(vec3(.32,.39,.55),vec3(.54,.40,.34),warm);
    vec3 diffuse=sky*1.03+vec3(.09,.045,.035)+direct*(light.y*.94+.14)+cool*rim.y*.44;
    float dist=distance(world,eye);
    float edge=1.-clamp((eye.y-world.y)/max(.001,dist),0.,1.);
    vec3 lit=base*diffuse+edge*edge*edge*color.a*2.*(cool*(.12+rim.y*1.28)+direct*.23*light.y);
    vec3 haze=mix(vec3(.045,.084,.14),vec3(.18,.116,.09),warm);
    gl_FragColor=vec4(mix(lit,haze,smoothstep(3.6,13.,dist)*.82),1.);
    return;
  }
  if(color.a<0.){gl_FragColor=vec4(base,1.);return;}
  if(mode < -1.5){
    gl_FragColor=vec4(base*(.6+.37*n.y)+vec3(.015,.025,.068),1.);
    return;
  }
  vec3 N=normalize(n),V=normalize(eye-world);
  vec3 L=light,R=rim;
  float nl=dot(N,L);
  float diff=max(0.,nl);
  float edge=1.-clamp(dot(N,V),0.,1.);
  edge=edge*edge*edge;
  float gloss=color.a;
  vec3 cool=mix(vec3(.44,.69,1.),vec3(1.,.62,.32),warm);
  vec3 sky=mix(vec3(.32,.39,.55),vec3(.54,.40,.34),warm);
  vec3 ambient=sky*(.69+.34*N.y)+vec3(.09,.045,.035);
  vec3 direct=mix(vec3(1.,.90,.8),vec3(1.,.79,.57),warm);
  float back=max(0.,dot(N,R));
  vec3 lit=base*(ambient+direct*(diff*.94+.14*smoothstep(-.24,.3,nl))+cool*back*.44);
  float shine=pow(max(0.,dot(N,normalize(V+L))),28.+gloss*40.);
  float sheen=pow(max(0.,dot(N,normalize(V+R))),32.);
  float rough=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  lit+=gloss*(direct*(shine*.67+.075*diff*diff)+cool*sheen*1.04)*(.86+rough*.28);
  lit+=edge*(cool*(.12+back*1.28)+direct*.23*diff)*min(1.,gloss*2.);
  lit+=vec3((rough-.5)*.016);
  float fog=smoothstep(3.6,13.,distance(world,eye));
  float opacity=1.;
  if(mode < -.5){
    vec2 ray=world.xz-eye.xz;
    float mask=max(cover(ray,fighters.xy),cover(ray,fighters.zw));
    opacity=mix(.09,1.-.85*mask,smoothstep(.22,1.12,length(ray)));
  }
  gl_FragColor=vec4(mix(lit,mix(vec3(.045,.084,.14),vec3(.18,.116,.09),warm),fog*.82),opacity);
}`;
class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    const opt = {alpha: false, antialias: true, powerPreference: 'high-performance'};
    const gl = this.gl = canvas.getContext('webgl2', opt) || canvas.getContext('webgl', opt);
    if (!gl) throw Error('WebGL is unavailable. Enable hardware acceleration or use a browser with WebGL support.');
    this.webgl2 = !!gl.drawElementsInstanced;
    const ext = this.webgl2 ? null : gl.getExtension('ANGLE_instanced_arrays');
    this.instanced = this.webgl2 || !!ext;
    this.divisor = this.webgl2 ? gl.vertexAttribDivisor.bind(gl) : ext?.vertexAttribDivisorANGLE.bind(ext);
    this.draw = this.webgl2 ? gl.drawElementsInstanced.bind(gl) : ext?.drawElementsInstancedANGLE.bind(ext);
    const program = gl.createProgram();
    const compile = (type, src) => {
      if (this.webgl2) {
        const fragment = type === gl.FRAGMENT_SHADER;
        src = '#version 300 es\n'+(fragment ? 'out highp vec4 outputColor;\n' : '')+
          src.replaceAll('attribute', 'in').replaceAll('varying', fragment ? 'in' : 'out')
             .replaceAll('texture2D', 'texture').replaceAll('gl_FragColor', 'outputColor');
      } else if (!gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision) {
        src = src.replace('precision highp', 'precision mediump');
      }
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    };
    compile(gl.VERTEX_SHADER, vertexSource);
    compile(gl.FRAGMENT_SHADER, fragmentSource);
    ['position', 'normal', 'uv', 'mx', 'my', 'mz', 'origin', 'paint'].forEach((s, i) => gl.bindAttribLocation(program, i, s));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    this.u = {};
    for (const s of ['vp', 'eye', 'light', 'rim', 'warm', 'mode', 'fighters', 'seconds']) this.u[s] = gl.getUniformLocation(program, s);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const vao = this.webgl2 ? null : gl.getExtension('OES_vertex_array_object');
    this.createLayout = this.webgl2 ? gl.createVertexArray.bind(gl) : vao?.createVertexArrayOES.bind(vao);
    this.bindLayout = this.webgl2 ? gl.bindVertexArray.bind(gl) : vao?.bindVertexArrayOES.bind(vao);
    this.meshes = {};
    this.batches = [];
    this.dynamicScale = 1;
    this.pressure = this.headroom = 0;
    gl.clearColor(.03, .05, .09, 1);
  }
  texture(canvas) {
    const g = this.gl, t = g.createTexture();
    // Very old WebGL 1 implementations may have a 2048px texture limit.
    const limit = g.getParameter(g.MAX_TEXTURE_SIZE);
    if (canvas.width > limit || canvas.height > limit) {
      const reduced = document.createElement('canvas');
      reduced.width = min(limit, canvas.width);
      reduced.height = min(limit, canvas.height);
      reduced.getContext('2d').drawImage(canvas, 0, 0, reduced.width, reduced.height);
      canvas = reduced;
    }
    g.bindTexture(g.TEXTURE_2D, t);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, canvas);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.generateMipmap(g.TEXTURE_2D);
    return t;
  }
  mesh(id, shape, tex=null, mode=0, capacity=192) {
    const g = this.gl;
    const buffer = (type, data, usage=g.STATIC_DRAW) => {
      const b = g.createBuffer();
      g.bindBuffer(type, b);
      g.bufferData(type, data, usage);
      return b;
    };
    const b = this.meshes[id] = {id, tex, mode, count: 0, instances: new Float32Array(capacity*20),
      vertices: buffer(g.ARRAY_BUFFER, new Float32Array(shape.v)),
      indices: buffer(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(shape.i)), size: shape.i.length,
      data: buffer(g.ARRAY_BUFFER, capacity*80, g.DYNAMIC_DRAW)};
    // Keep full detail in the portrait. Fight models occupy far fewer pixels.
    if (shape.cols >= 20 && !tex) {
      const reduced = fightIndices(shape, 2, shape.rows>=10 ? 2 : 1);
      b.compact = buffer(g.ELEMENT_ARRAY_BUFFER, reduced);
      b.compactSize = reduced.length;
      // Low quality and sustained GPU pressure use a third level on dense
      // meshes. Reuse the original vertices so seams and normals stay put.
      if (shape.cols >= 40) {
        const coarse = fightIndices(shape, shape.cols%3 ? 4 : 3, shape.rows>=18 ? 3 : shape.rows>=10 ? 2 : 1);
        b.coarse = buffer(g.ELEMENT_ARRAY_BUFFER, coarse);
        b.coarseSize = coarse.length;
      }
    }
    this.batches.push(b);
  }
  add(name, m, color, gloss=.2) {
    const b = this.meshes[name], i = b.count++*20;
    if (i+20 > b.instances.length) {
      // A new model or venue may exceed its initial allocation. Grow both buffers
      // together rather than letting an out-of-bounds upload interrupt the frame.
      const expanded = new Float32Array(b.instances.length*2);
      expanded.set(b.instances);
      b.instances = expanded;
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER,b.data);
      gl.bufferData(gl.ARRAY_BUFFER,expanded.byteLength,gl.DYNAMIC_DRAW);
    }
    const arr = b.instances;
    arr.set(m, i);
    arr.set(rgb(color), i+16);
    arr[i+19] = gloss;
  }
  // Snapshot instance transforms and colors for the fixed venue. Shared mesh
  // data stays in the original buffers. No per-frame scene reconstruction.
  freeze(region, build, mode) {
    const g = this.gl;
    mi = pi = 0;
    build();
    for (const source of Object.values(this.meshes)) {
      if (!source.count) continue;
      const instances = source.instances.slice(0, source.count*20);
      const data = g.createBuffer();
      g.bindBuffer(g.ARRAY_BUFFER, data);
      const batch = {...source, data, instances, region, mode: mode ?? source.mode};
      if (batch.mode === -2) {
        // Keep a packed list of visible spectators for a single instanced draw.
        batch.crowd = instances;
        batch.visible = new Int16Array(source.count).fill(-1);
        batch.instances = new Float32Array(instances.length);
        g.bufferData(g.ARRAY_BUFFER, instances.byteLength, g.DYNAMIC_DRAW);
      } else g.bufferData(g.ARRAY_BUFFER, instances, g.STATIC_DRAW);
      if (region === 'ring') this.batches.push(batch);
      else this.batches.splice(this.batches.indexOf(this.meshes.shadow), 0, batch);
      source.count = 0;
    }
  }
  // Test centers in clip space. The margin encloses the largest animated
  // spectator part, including the vertical sway in the vertex shader.
  visibleCrowd(batch) {
    const m = this.vp, src = batch.crowd, ids = batch.visible;
    const limit = (!this.instanced || this.quality === 0 || this.coarse) ? batch.count/2 : batch.count;
    const mx = .48*(1+hypot(m[0],m[4],m[8])), my = .48*(1+hypot(m[1],m[5],m[9]));
    let count = 0;
    batch.dirty = false;
    for (let id = 0; id < limit; id++) {
      const j = id*20, x = src[j+12], y = src[j+13], z = src[j+14];
      const w = m[3]*x+m[7]*y+m[11]*z+m[15];
      if (abs(m[0]*x+m[4]*y+m[8]*z+m[12]) > w+mx ||
          abs(m[1]*x+m[5]*y+m[9]*z+m[13]) > w+my) continue;
      if (ids[count] !== id) {
        ids[count] = id;
        for (let k = 0; k < 20; k++) batch.instances[count*20+k] = src[j+k];
        batch.dirty = true;
      }
      count++;
    }
    return count;
  }
  scene(gym, seconds, a, b) {
    this.region = gym ? 'gym' : 'arena';
    this.gl.uniform1f(this.u.seconds, seconds);
    this.gl.uniform4f(this.u.fighters, a.x, a.z, b.x, b.z);
  }
  begin(quality, dt, menu) {
    // Separate timers prevent a long, smooth menu session from delaying
    // downscaling once the fight starts. The simulation keeps its fixed rate.
    if (quality !== this.quality || menu !== this.menu) {
      this.pressure = this.headroom = 0;
      this.dynamicScale = 1;
    }
    this.menu = menu;
    if (dt > .020) {
      this.pressure += min(dt,.05);
      this.headroom = 0;
    } else if (dt > 0) {
      this.headroom += dt;
      this.pressure = max(0,this.pressure-dt*.55);
    }
    if (this.pressure > .35) {
      this.dynamicScale = max(menu ? .85 : .625, this.dynamicScale-.125);
      this.pressure = 0;
    } else if (this.headroom > 5) {
      this.dynamicScale = min(1, this.dynamicScale+.125);
      this.headroom = 0;
    }
    mi = pi = 0;
    const gl = this.gl, c = this.canvas;
    const ratio = quality === 0 ? .74 : quality === 1 ? 1 : 1.5;
    const pixels = quality === 0 ? 750000 : quality === 1 ? 1550000 : 3200000;
    const scale = this.dynamicScale*min(window.devicePixelRatio || 1, ratio, sqrt(pixels/max(1,innerWidth*innerHeight)));
    const w = max(2, Math.round(innerWidth*scale)), h = max(2, Math.round(innerHeight*scale));
    if (c.width !== w || c.height !== h) {
      if (c.width !== w) c.width = w;
      if (c.height !== h) c.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    this.quality = quality;
    this.compact = !menu && (quality < 2 || this.dynamicScale < .9);
    this.coarse = !menu && (quality === 0 || this.dynamicScale <= .75);
    this.aspect = w/h;
  }
  camera(eye, target, fov, offset, warm, poster) {
    const gl = this.gl, u = this.u;
    const vp = this.vp = look(eye, target, fov, this.aspect, offset);
    gl.uniformMatrix4fv(u.vp, false, vp);
    gl.uniform3fv(u.eye, eye);
    const a = atan2(eye[0]-target[0], eye[2]-target[2])-(poster ? .96 : .76);
    const lx = sin(a)*1.4, lz = cos(a)*1.4;
    gl.uniform3fv(u.light, unit(vec(lx, 1.32, lz)));
    gl.uniform3fv(u.rim, unit(vec(-lx, .52, -lz)));
    gl.uniform1f(u.warm, +warm);
  }
  project(x, y, z) {
    const m = this.vp, p = point(m, x, y, z), w = m[3]*x+m[7]*y+m[11]*z+m[15];
    return vec((1+p[0]/w)*50, (1-p[1]/w)*50, w);
  }
  // WebGL 2 and the WebGL 1 VAO extension can retain attribute layouts.
  useLayout(b, indices) {
    const g = this.gl, key = indices === b.indices ? 'fullLayout' : indices === b.compact ? 'fightLayout' : 'lowLayout';
    if (this.bindLayout) {
      if (b[key]) {
        this.bindLayout(b[key]);
        return;
      }
      b[key] = this.createLayout();
      this.bindLayout(b[key]);
    }
    g.bindBuffer(g.ARRAY_BUFFER, b.vertices);
    for (let i=0; i<3; i++) {
      g.enableVertexAttribArray(i);
      g.vertexAttribPointer(i, i===2 ? 2 : 3, g.FLOAT, false, 32, i*12);
    }
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, indices);
    if (this.instanced) {
      g.bindBuffer(g.ARRAY_BUFFER, b.data);
      for (let i=3; i<8; i++) {
        g.enableVertexAttribArray(i);
        g.vertexAttribPointer(i, 4, g.FLOAT, false, 80, (i-3)*16);
        this.divisor(i, 1);
      }
    }
  }
  flush() {
    const g = this.gl;
    let activeMode = null;
    for (const b of this.batches) {
      if (!b.count || (b.region && b.region !== this.region && b.region !== 'ring')) continue;
      if (activeMode !== b.mode) {
        if (activeMode === 3) g.depthMask(true);
        if (b.mode === 3 || b.mode === -1) g.enable(g.BLEND);
        else if (activeMode === 3 || activeMode === -1) g.disable(g.BLEND);
        if (b.mode === 3) g.depthMask(false);
        activeMode = b.mode;
        g.uniform1f(this.u.mode, b.mode);
      }
      if (b.tex) g.bindTexture(g.TEXTURE_2D, b.tex);
      const coarse = this.coarse && b.coarse, compact = this.compact && b.compact;
      const size = coarse ? b.coarseSize : compact ? b.compactSize : b.size;
      const count = b.crowd ? this.visibleCrowd(b) : b.count;
      if (!count) continue;
      this.useLayout(b, coarse || compact || b.indices);
      if (this.instanced) {
        if (!b.region || b.dirty) {
          g.bindBuffer(g.ARRAY_BUFFER, b.data);
          if (this.webgl2) g.bufferSubData(g.ARRAY_BUFFER, 0, b.instances, 0, count*20);
          else g.bufferSubData(g.ARRAY_BUFFER, 0, b.instances.subarray(0, count*20));
        }
        this.draw(g.TRIANGLES, size, g.UNSIGNED_SHORT, 0, count);
      } else {
        // On older GPUs avoid creating five temporary typed-array views per object.
        const a = b.instances;
        for (let k=0; k<count; k++) {
          for (let i=3, j=k*20; i<8; i++, j+=4) g.vertexAttrib4f(i, a[j], a[j+1], a[j+2], a[j+3]);
          g.drawElements(g.TRIANGLES, size, g.UNSIGNED_SHORT, 0);
        }
      }
      if (!b.region) b.count = 0;
    }
    g.depthMask(true);
    g.disable(g.BLEND);
    if (this.bindLayout) this.bindLayout(null);
  }
}
