/* Emberfling: every texture, material and model is generated here. */
(function () {
  const { THREE, RoundedBoxGeometry, mergeGeometries } = VENDOR;
  const rnd = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  const NOISE = `
    float h11(float p){return fract(sin(p*127.1)*43758.5453);}
    float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
      return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
    
    #ifdef LOWQ
    #define OCT 2
    #else
    #define OCT 4
    #endif
    float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}`;
  // bends the shading normal with two octaves of noise, so flat meshes read as carved snow and rock
  const RELIEF = (p, k) => `\n#ifndef LOWQ\nvec3 rp=${p};float r0=n3(rp)+.45*n3(rp*2.9),rx=n3(rp+vec3(.18,0.,0.))+.45*n3((rp+vec3(.18,0.,0.))*2.9),rz=n3(rp+vec3(0.,0.,.18))+.45*n3((rp+vec3(0.,0.,.18))*2.9);normal=normalize(normal+(viewMatrix*vec4(r0-rx,0.,r0-rz,0.)).xyz*${k}/.36);\n#endif\n`;
  const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (hash2(i, j) * (1 - f) + hash2(i + 1, j) * f) * (1 - g) + (hash2(i, j + 1) * (1 - f) + hash2(i + 1, j + 1) * f) * g; };
  const fbm2 = (x, y, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); x = x * 2.03 + 5.2; y = y * 2.03 + 1.3; a *= .5; } return s; };

  const clamp01 = x => Math.max(0, Math.min(1, x));
  const WORLDS = [
    { name: 'Dusk Hollow', top: '#0b1030', mid: '#3a2350', hor: '#d96a3c', sun: '#ffb878', sunDir: [.16, .085, -1], stars: .7, aurora: 0, auroraC: '#66ffd0', cloud: .9, wind: 1,
      key: '#ffc596', keyI: 2.1, keyDir: [-.9, .62, .62], sky: '#6f86e6', gnd: '#4c4f86', hemi: 1.0, back: '#ff6a35', backI: 3.4, snow: '#c3cbe8', rock: '#2b2740', tree: '#12242c', exp: 1.12, mist: '#66689e', mistD: .7, fogC: '#5e4468' },
    { name: 'Aurora Pass', top: '#02050f', mid: '#071a2e', hor: '#134450', sun: '#dcecff', sunDir: [.34, .26, -1], stars: 1, aurora: 1.25, auroraC: '#38f0a0', cloud: .16, wind: .7,
      key: '#9fc0f2', keyI: 1.75, keyDir: [-.7, .8, .6], sky: '#3c5f92', gnd: '#24384e', hemi: .62, back: '#3fe0b0', backI: 2.2, snow: '#b4c8e6', rock: '#182436', tree: '#0a1c22', exp: 1.32, mist: '#2c5468', mistD: .6, fogC: '#0f303e' },
    { name: 'Dawn Summit', top: '#12264a', mid: '#4a668e', hor: '#e8a066', sun: '#ffd09a', sunDir: [.2, .13, -1], stars: 0, aurora: 0, auroraC: '#ffd0f0', cloud: 1.15, wind: 2.1,
      key: '#ffd9a4', keyI: 2.5, keyDir: [-.85, .7, .6], sky: '#7f9bd6', gnd: '#5a5a78', hemi: .7, back: '#ffbd78', backI: 3.2, snow: '#ccd3e4', rock: '#383c50', tree: '#1b3034', exp: 1.0, mist: '#7f8fb4', mistD: .8, fogC: '#7f86a0' },
    { name: 'The Long Night', top: '#03020a', mid: '#15102e', hor: '#5c2140', sun: '#ff7a5a', sunDir: [.24, .2, -1], stars: .8, aurora: .55, auroraC: '#ff2f5c', cloud: .7, wind: 1.6,
      key: '#c3b4e6', keyI: 1.8, keyDir: [-.8, .75, .6], sky: '#6470c4', gnd: '#2c2a4c', hemi: .8, back: '#ff4a5a', backI: 2.6, snow: '#b0aac8', rock: '#1a1420', tree: '#110f1a', exp: 1.3, mist: '#3f3a66', mistD: .7, fogC: '#241a3a' },
  ];

  /* ---------- textures ---------- */
  function canvas(s, f, seed) { const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); f(g, s, rnd(seed)); return c; }
  function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
  function cracks(g, s, r, n, col, w) {
    g.strokeStyle = col; g.lineCap = 'round';
    for (let i = 0; i < n; i++) { let x = r() * s, y = r() * s, a = r() * 6.28; const seg = 7 + r() * 6 | 0; for (let k = 0; k < seg; k++) { const nx = x + Math.cos(a) * s * .05, ny = y + Math.sin(a) * s * .05; g.lineWidth = w * (1 - k / seg) + .8; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); if (r() < .35) { const b = a + (r() < .5 ? 1 : -1); g.lineWidth = w * .4; g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(b) * s * .06, ny + Math.sin(b) * s * .06); g.stroke(); } x = nx; y = ny; a += (r() - .5) * 1.3; } }
  }
  const paint = {
    wood: st => (g, s, r) => {
      g.fillStyle = '#80502f'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${r() < .5 ? '92,46,22' : '236,170,104'},${.06 + r() * .12})`; const y = r() * s; g.fillRect(0, y, s, 3 + r() * 16); }
      for (let i = 0; i < 64; i++) { const y = r() * s, a = 1 + r() * 4, p = r() * 6.28; g.strokeStyle = `rgba(${r() < .72 ? '74,34,16' : '255,206,140'},${.14 + r() * .3})`; g.lineWidth = .6 + r() * 1.8; g.beginPath(); for (let x = 0; x <= s; x += 8) g.lineTo(x, y + Math.sin(x / s * 6.283 + p) * a + Math.sin(x / s * 12.566 + p * 2) * a * .4); g.stroke(); }
      for (let i = 0; i < 3; i++) { const x = r() * s, y = r() * s; for (let k = 6; k > 0; k--) { g.strokeStyle = `rgba(66,28,12,${.25 + .08 * (6 - k)})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, k * 3.6, k * 2, 0, 0, 7); g.stroke(); } }
      if (st) cracks(g, s, r, st * 7, 'rgba(38,14,6,.9)', 2.5 + st * 1.6);
    },
    stone: st => (g, s, r) => {
      g.fillStyle = '#6d7184'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 150; i++) { const x = r() * s, y = r() * s, R = 6 + r() * 34; g.fillStyle = `rgba(${r() < .5 ? '96,100,142' : '178,184,214'},${.07 + r() * .12})`; for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { g.beginPath(); g.ellipse(x + ox, y + oy, R, R * .7, r(), 0, 7); g.fill(); } }
      for (let i = 0; i < 900; i++) { g.fillStyle = r() < .55 ? 'rgba(52,54,92,.33)' : 'rgba(232,236,255,.35)'; g.fillRect(r() * s, r() * s, 1 + r() * 2.4, 1 + r() * 2); }
      cracks(g, s, r, 3, 'rgba(60,62,104,.45)', 1.6);
      if (st) cracks(g, s, r, st * 8, 'rgba(30,30,60,.92)', 2.6 + st * 1.8);
    },
    ice: st => (g, s, r) => {
      g.fillStyle = '#a5defa'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 40; i++) { const x = r() * s, y = r() * s, R = 20 + r() * 50, k = g.createRadialGradient(x, y, 0, x, y, R); k.addColorStop(0, r() < .5 ? 'rgba(236,252,255,.35)' : 'rgba(74,160,226,.28)'); k.addColorStop(1, 'rgba(160,220,250,0)'); g.fillStyle = k; g.fillRect(0, 0, s, s); }
      g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(255,255,255,${.25 + r() * .35})`; g.beginPath(); const x = r() * s, y = r() * s; g.moveTo(x, y); g.lineTo(x + 40 + r() * 70, y - 40 - r() * 70); g.stroke(); }
      for (let i = 0; i < 50; i++) { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(r() * s, r() * s, .8 + r() * 2, 0, 7); g.fill(); }
      if (st) cracks(g, s, r, st * 10, 'rgba(255,255,255,.98)', 2.4 + st * 1.4);
    },
    brick: () => (g, s, r) => {
      g.fillStyle = '#2b2d3c'; g.fillRect(0, 0, s, s); const rows = 4, h = s / rows;
      for (let j = 0; j < rows; j++) for (let i = -1; i < 3; i++) { const w = s / 2, x = i * w + (j % 2 ? w / 2 : 0), v = r(); g.fillStyle = `rgb(${84 + v * 30},${88 + v * 30},${106 + v * 28})`; g.beginPath(); g.roundRect(x + 4, j * h + 4, w - 8, h - 8, 9); g.fill(); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x + 9, j * h + 6, w - 18, 4); }
      for (let i = 0; i < 700; i++) { g.fillStyle = r() < .6 ? 'rgba(40,42,80,.3)' : 'rgba(230,234,255,.28)'; g.fillRect(r() * s, r() * s, 1 + r() * 2.4, 1 + r() * 2); }
    },
  };

  /* ---------- materials ---------- */
  function rim(m, col, pow, str) {
    m.onBeforeCompile = sh => { sh.uniforms.uRim = { value: new THREE.Color(col).multiplyScalar(str) }; sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += uRim*pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),${pow.toFixed(1)});`); };
    m.customProgramCacheKey = () => 'rim' + pow; return m;
  }
  const M = {};
  function initMaterials() {
    const S = 256;
    for (const [k, o] of Object.entries({
      wood: { roughness: .7, bumpScale: 3.4 }, stone: { roughness: .82, bumpScale: 4.2 },
      ice: { roughness: .12, metalness: 0, transparent: true, opacity: .84, bumpScale: .6, envMapIntensity: 1.5 } }))
      M[k] = [0, 1, 2].map(st => { const t = tex(canvas(S, paint[k](st), 7 + k.length)); const m = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, vertexColors: true, ...o }); return rim(m, k === 'ice' ? '#bdf1ff' : k === 'wood' ? '#ffa06a' : '#8fa6e0', k === 'ice' ? 2.2 : 3.2, k === 'ice' ? .75 : .22); });
    const bt = tex(canvas(S, paint.brick(), 3)); M.brick = rim(new THREE.MeshStandardMaterial({ map: bt, bumpMap: bt, bumpScale: 5, roughness: .86, vertexColors: true }), '#9fb0ff', 3, .18);
    M.snow = rim(new THREE.MeshStandardMaterial({ color: '#f6f8ff', roughness: .85 }), '#b9c8ff', 2.5, .3);
    M.pot = rim(new THREE.MeshStandardMaterial({ color: '#7d3b4e', roughness: .42 }), '#ff9a6a', 2.6, .5);
    M.potGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a2a').multiplyScalar(2.6) });
    M.gloom = rim(new THREE.MeshStandardMaterial({ color: '#15142b', roughness: .62 }), '#6f9dff', 2.6, .7);
    M.belly = new THREE.MeshStandardMaterial({ color: '#25244a', roughness: .8 });
    M.crystal = rim(new THREE.MeshStandardMaterial({ color: '#a9ecff', roughness: .15, emissive: '#1c86c4', emissiveIntensity: .7, flatShading: true }), '#e8ffff', 1.8, .7);
    M.eye = new THREE.MeshBasicMaterial({ color: new THREE.Color('#6fffe0').multiplyScalar(1.35) });
    M.dark = new THREE.MeshStandardMaterial({ color: '#0d0a26', roughness: .25 });
    M.fang = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .4 });
    M.bronze = rim(new THREE.MeshStandardMaterial({ color: '#c98a4b', roughness: .34, metalness: .85 }), '#ffc98a', 2.4, .45);
    M.rune = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9440').multiplyScalar(2.2) });
    M.iron = new THREE.MeshStandardMaterial({ color: '#3c3a5c', roughness: .5, metalness: .7 });
  }

  /* ---------- geometry ---------- */
  function paintEdges(geo, swap, r, scale = 1.7) {
    const p = geo.attributes.position, n = geo.attributes.normal, N = p.count, uv = new Float32Array(N * 2), col = new Float32Array(N * 3), ou = r() * 7, ov = r() * 7, tint = .9 + r() * .16;
    for (let i = 0; i < N; i++) {
      const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i)); let u, v;
      if (nz >= nx && nz >= ny) { u = p.getX(i); v = p.getY(i); } else if (ny >= nx) { u = p.getX(i); v = p.getZ(i); } else { u = p.getZ(i); v = p.getY(i); }
      if (swap) [u, v] = [v, u]; uv[i * 2] = u / scale + ou; uv[i * 2 + 1] = v / scale + ov;
      const flat = Math.max(nx, ny, nz), e = flat < .97 ? 1.5 : 1; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = e * tint;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo;
  }
  const plain = g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; };
  function snowCap(w, d, r) {
    const parts = [plain(new RoundedBoxGeometry(w + .07, .17, d + .07, 3, .075))];
    for (let x = -w / 2 + .1; x < w / 2; x += .22 + r() * .25) { const s = new THREE.SphereGeometry(.07 + r() * .05, 8, 6); s.scale(1.3, 1 + r() * .9, .8); s.translate(x, -.07, d / 2 + .0); parts.push(plain(s)); }
    for (let i = 0; i < w * 1.4; i++) { const s = new THREE.SphereGeometry(.2 + r() * .15, 10, 7); s.scale(1.5, .42, 1.2); s.translate((r() - .5) * (w - .4), .07, (r() - .5) * (d - .5)); parts.push(plain(s)); }
    return mergeGeometries(parts);
  }
  const DEPTH = 1.15;
  function block(it, snow) {
    const r = rnd(it.id * 977 + 5), g = new THREE.Group(); let geo, mat = it.mat;
    if (mat === 'urn') {
      const pts = [[0, -.4], [.2, -.4], [.24, -.37], [.35, -.12], [.35, .06], [.25, .24], [.17, .3], [.23, .37], [.23, .4], [.15, .4], [.12, .3]].map(a => new THREE.Vector2(...a));
      const pot = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), M.pot); g.add(pot);
      const band = new THREE.Mesh(new THREE.TorusGeometry(.352, .028, 8, 28), M.potGlow); band.rotation.x = Math.PI / 2; band.position.y = -.03; g.add(band);
      const oil = new THREE.Mesh(new THREE.CircleGeometry(.16, 16), M.potGlow); oil.rotation.x = -Math.PI / 2; oil.position.y = .36; g.add(oil);
      g.traverse(o => o.isMesh && (o.castShadow = true)); return { g, main: pot };
    }
    if (it.shape === 'ball') { geo = new THREE.IcosahedronGeometry(it.w / 2, 4); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (fbm2(p.getX(i) * 4 + 3, p.getY(i) * 4 + p.getZ(i) * 3) - .5) * .12; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } geo.computeVertexNormals(); }
    else if (it.shape === 'tri') { const b = .05, w = it.w / 2 - b * 1.6, h = it.h / 2, s = new THREE.Shape(); s.moveTo(-w, -h + b); s.lineTo(w, -h + b); s.lineTo(0, h - b * 1.8); s.closePath(); geo = new THREE.ExtrudeGeometry(s, { depth: DEPTH - .1, bevelSize: b, bevelThickness: b, bevelSegments: 2 }); geo.translate(0, 0, -DEPTH / 2 + .05); }
    else geo = new RoundedBoxGeometry(it.w, it.h, DEPTH - (it.w < .5 ? .12 : 0), 2, Math.min(.07, it.w * .2, it.h * .2));
    paintEdges(geo, mat === 'wood' && it.h > it.w, r); if (geo.attributes.uv1) geo.deleteAttribute('uv1');
    const mesh = new THREE.Mesh(geo, M[mat][0]); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
    let cap; if (snow && it.shape === 'box') { cap = new THREE.Mesh(snowCap(it.w, DEPTH, r), M.snow); cap.position.y = it.h / 2 + .05; cap.castShadow = cap.receiveShadow = true; g.add(cap); }
    if (snow && it.shape === 'tri') { const a = Math.atan2(it.h, it.w / 2), len = Math.hypot(it.h, it.w / 2); cap = new THREE.Group(); for (const s of [-1, 1]) { const c = new THREE.Mesh(snowCap(len * .86, DEPTH, r), M.snow); c.position.set(s * (it.w / 4 + .03), .06, 0); c.rotation.z = -s * a; c.castShadow = c.receiveShadow = true; cap.add(c); } g.add(cap); }
    return { g, main: mesh, cap };
  }
  function ledge(it) {
    const g = new THREE.Group(), r = rnd(it.id * 31), geo = paintEdges(new RoundedBoxGeometry(it.w, it.h + .4, 2.3, 2, .1), false, r, 1.9);
    const m = new THREE.Mesh(geo, M.brick); m.position.y = -.2; m.castShadow = m.receiveShadow = true; g.add(m);
    const lip = new THREE.Mesh(snowCap(it.w + .1, 2.4, r), M.snow); lip.position.y = it.h / 2 - .075; lip.scale.y = .62; lip.receiveShadow = true; g.add(lip); return { g, main: m };
  }
  const mesh = (geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; return m; };
  let G = null;
  function shared() {
    return G || (G = { ball: new THREE.SphereGeometry(1, 28, 20), low: new THREE.SphereGeometry(1, 12, 9), spike: new THREE.ConeGeometry(1, 1, 5).translate(0, .5, 0), cap: new THREE.CapsuleGeometry(1, 2, 4, 8), smile: new THREE.TorusGeometry(1, .16, 6, 16, Math.PI), band: new THREE.TorusGeometry(1, .12, 8, 28), quad: new THREE.PlaneGeometry(1, 1) });
  }
  function gloom(type, r) {
    const S = shared(), g = new THREE.Group(), f = new THREE.Group(); g.add(f);
    const body = mesh(S.ball, M.gloom, 0, -.03, 0, 1.04, .97, .96); f.add(body);
    f.add(mesh(S.ball, M.belly, 0, -.34, .3, .68, .56, .66));
    f.add(mesh(S.low, M.gloom, -.42, -.86, .3, .3, .17, .36), mesh(S.low, M.gloom, .42, -.86, .3, .3, .17, .36), mesh(S.low, M.gloom, -1.0, -.25, .1, .17, .32, .2), mesh(S.low, M.gloom, 1.0, -.25, .1, .17, .32, .2));
    const n = type === 'chief' ? 7 : type === 'imp' ? 3 : 5;
    for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, a = u * (type === 'imp' ? .5 : .85), l = (type === 'chief' ? .95 : .74) * (1 - Math.abs(u) * .42), s = mesh(S.spike, M.crystal, Math.sin(a) * .86, Math.cos(a) * .82, .05, .17, l, .17); s.rotation.z = -a * 1.15; s.rotation.y = i; f.add(s); }
    if (type === 'chief') { const b = mesh(S.band, M.bronze, 0, .5, 0, .86, .86, .8); b.rotation.x = Math.PI / 2; b.scale.set(.88, .82, 1.1); f.add(b); for (const x of [-.4, 0, .4]) f.add(mesh(S.low, M.rune, x, .5, .82 - Math.abs(x) * .28, .085, .1, .07)); }
    const eyes = [], pup = []; for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * .36, .12, .8); e.rotation.y = s * .36; const w = mesh(S.ball, M.eye, 0, 0, 0, .265, .3, .13); w.castShadow = false; const p = mesh(S.ball, M.dark, 0, 0, .1, .115, .15, .06); p.castShadow = false; e.add(w, p); f.add(e); eyes.push(e); pup.push(p); const br = mesh(S.cap, M.gloom, s * .36, .44, .84, .075, .13, .08); br.rotation.z = Math.PI / 2 + s * .38; f.add(br); (eyes.brows = eyes.brows || []).push(br); }
    const mouth = mesh(S.smile, M.dark, 0, -.42, .87, .19, .12, .25); mouth.castShadow = false; f.add(mouth);
    const fang = mesh(S.spike, M.fang, .11, -.3, .93, .05, -.13, .04); f.add(fang);
    f.scale.setScalar(r); return { g, f, eyes, pup, mouth, body };
  }

  /* ---------- the Warden: an iron-clad Gloom ---------- */
  function warden(r) {
    const v = gloom('chief', r), S = shared(), f = v.f, iron = M.iron; for (const s of [-1, 1]) { const p = mesh(S.ball, iron, s * .92, .2, .1, .36, .3, .42); p.rotation.z = s * -.5; f.add(p); for (let i = 0; i < 3; i++) { const k = mesh(S.spike, M.crystal, s * (.86 + i * .13), .42 - i * .12, .1 + (i - 1) * .16, .09, .42, .09); k.rotation.z = -s * (.5 + i * .3); f.add(k); } const h = new THREE.Mesh(taper([[s * .5, .74, .2], [s * 1.0, 1.0, .3], [s * 1.2, 1.5, .35], [s * .95, 1.85, .4]], .16, .02), iron); h.castShadow = true; f.add(h); }
    const jaw = mesh(S.band, iron, 0, -.42, .12, .84, .78, 1.5); jaw.rotation.x = Math.PI / 2; f.add(jaw); for (let i = -2; i <= 2; i++) f.add(mesh(S.low, M.rune, i * .3, -.42, .92 - Math.abs(i) * .1, .05, .07, .04)); return v;
  }
  // a tube that narrows along its length
  function taper(pts, r0, r1, seg = 18, rad = 7) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, seg, 1, rad, false), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.floor(i / (rad + 1)) / seg, q = c.getPointAt(k), w = r0 + (r1 - r0) * k; p.setXYZ(i, q.x + (p.getX(i) - q.x) * w, q.y + (p.getY(i) - q.y) * w, q.z + (p.getZ(i) - q.z) * w); } g.computeVertexNormals(); return g; }

  /* ---------- Skarn, the Winter Maw ---------- */
  function skarn(r) {
    const S = shared(), g = new THREE.Group(), f = new THREE.Group(); g.add(f); const hide = M.hide || (M.hide = rim(new THREE.MeshStandardMaterial({ color: '#17141f', roughness: .7 }), '#ff5a6a', 3, .32)), bone = M.bone || (M.bone = rim(new THREE.MeshStandardMaterial({ color: '#b9b2a6', roughness: .55 }), '#ffb0a0', 2.6, .3)), red = M.red || (M.red = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2438').multiplyScalar(2.2) })), core = new THREE.MeshBasicMaterial({ color: 0xffffff });
    f.add(mesh(S.ball, hide, 0, 0, 0, .86, 1.02, .8)); const heart = mesh(S.ball, core, 0, -.08, .62, .27, .33, .26); heart.castShadow = false; f.add(heart);
    const ribs = [-1, 1].map(s => { const R0 = new THREE.Group(); R0.position.set(s * .72, 0, .2); for (let i = 0; i < 4; i++) { const y = .3 - i * .22, m = new THREE.Mesh(taper([[0, y + .12, 0], [s * -.1, y, .46], [s * -.42, y - .08, .64], [s * -.65, y - .02, .64]], .07, .03, 10, 6), bone); m.castShadow = true; R0.add(m); } f.add(R0); return R0; });
    for (let i = 0; i < 26; i++) { const a = i * 2.4, u = i / 26, k = mesh(S.spike, i % 4 ? hide : M.crystal, Math.cos(a) * .78, .5 + u * .36, Math.sin(a) * .62 - .12, .13, .55 + .35 * hash2(i, 2), .13); k.rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * 1.0); f.add(k); }
    const tails = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, k = mesh(S.spike, hide, Math.cos(a) * .46, -.62, Math.sin(a) * .38, .27, -1.35 - .5 * hash2(i, 5), .15); k.rotation.z = Math.cos(a) * .2; f.add(k); tails.push(k); }
    const head = new THREE.Group(); head.position.set(0, .98, .34); f.add(head); head.add(mesh(S.ball, hide, 0, .06, -.05, .5, .42, .5), mesh(S.ball, bone, 0, .02, .3, .34, .24, .4)); const eyes = []; for (const s of [-1, 1]) for (const [x, y, z, k] of [[.24, .16, .5, 1], [.38, .27, .3, .62]]) { const e = mesh(S.low, red, s * x, y, z, .1 * k, .05 * k, .05); e.rotation.z = s * .45; e.castShadow = false; head.add(e); eyes.push(e); }
    for (let i = 0; i < 7; i++) head.add(mesh(S.spike, bone, (i - 3) * .085, -.1, .62 - Math.abs(i - 3) * .045, .032, -.2 - (i % 2) * .07, .032)); const jaw = new THREE.Group(); jaw.position.set(0, -.12, .02); head.add(jaw); jaw.add(mesh(S.ball, bone, 0, -.05, .28, .28, .09, .36)); const throat = mesh(S.low, red, 0, .0, .2, .19, .05, .24); throat.castShadow = false; jaw.add(throat); for (let i = 0; i < 6; i++) jaw.add(mesh(S.spike, bone, (i - 2.5) * .085, -.02, .55 - Math.abs(i - 2.5) * .05, .028, .2, .028));
    const ant = new THREE.Group(); ant.position.y = .3; head.add(ant); for (const s of [-1, 1]) { const add = (p, a, b) => { const m = new THREE.Mesh(taper(p.map(q => [q[0], q[1] - .3, q[2]]), a, b), bone); m.castShadow = true; ant.add(m); }; add([[s * .25, .32, 0], [s * .62, .72, -.1], [s * .9, 1.2, .0], [s * .72, 1.75, .15]], .085, .015); add([[s * .62, .72, -.1], [s * 1.0, .82, .1], [s * 1.26, 1.1, .2]], .055, .01); add([[s * .86, 1.1, 0], [s * 1.2, 1.36, .05], [s * 1.28, 1.72, .1]], .05, .01); add([[s * .45, .55, -.05], [s * .4, .9, .12], [s * .52, 1.15, .2]], .045, .01); }
    const hands = [-1, 1].map(s => { const h = new THREE.Group(); h.add(mesh(S.ball, hide, 0, 0, 0, .27, .22, .24)); for (let i = 0; i < 4; i++) { const a = -.75 + i * .5, m = new THREE.Mesh(taper([[Math.sin(a) * .18, .02, Math.cos(a) * .16], [Math.sin(a) * .42, .1, Math.cos(a) * .36], [Math.sin(a) * .55, -.16, Math.cos(a) * .5]], .075, .012, 9, 6), bone); m.castShadow = true; h.add(m); } h.position.set(s * 1.35, -.1, .45); f.add(h); return h; });
    f.scale.setScalar(r); const hot = new THREE.Color();
    const pose = (t, o = {}) => { const maw = o.maw || 0, hurt = o.hurt || 0; const op = o.open || 0, bg = 1 + (o.hold || 0) * .55; ribs.forEach((q, i) => { const s = i ? 1 : -1; q.rotation.y = s * op * 1.75; q.scale.set(1, 1 + (o.hold || 0) * .25, bg); }); const gr = o.ant ?? 1; ant.visible = gr > .01; ant.scale.set(.35 + .65 * gr, Math.max(.01, gr), .35 + .65 * gr); f.children.forEach(c => { if (c !== head) c.visible = !o.headOnly; }); jaw.rotation.x = .08 + maw * .75 + Math.sin(t * 1.3) * .03; head.rotation.set(-maw * .28 + Math.sin(t * .8) * .04, Math.sin(t * .55) * .1 + (o.look || 0), 0); hot.set('#ff2438').lerp(tmpC.set('#ffd9a0'), Math.min(1, hurt)); core.color.copy(hot).multiplyScalar(1.5 + Math.sin(t * 3.4) * .45 + hurt * 3); tails.forEach((k, i) => { k.rotation.x = Math.sin(t * 1.7 + i) * .16; k.rotation.z = Math.cos(i / 9 * 6.283) * .2 + Math.sin(t * 1.3 + i * 2) * .09; }); hands.forEach((h, i) => { const s = i ? 1 : -1, q = o.hands ? o.hands[i] : [s * (1.35 + maw * .2), -.1 + Math.sin(t * 1.4 + i * 2) * .12 + maw * .55, .45]; h.position.set(q[0], q[1], q[2]); h.rotation.set(-maw * .7, s * -.2, s * (.2 + maw * .5)); }); const bl = Math.sin(t * .9) > .985 ? .15 : 1; eyes.forEach(e => e.scale.y = Math.abs(e.scale.y) > 0 ? (e === eyes[0] || e === eyes[2] ? .05 : .031) * bl * (1 + maw * .5) : .05); };
    pose(0); return { g, f, pose, heart, skarn: true, sq: 0 };
  }
  const tmpC = new THREE.Color();

  /* ---------- Aurelle, princess of the dawn birds ---------- */
  function princess() {
    const S = shared(), g = new THREE.Group(), f = new THREE.Group(); g.add(f);
    const pl = rim(new THREE.MeshStandardMaterial({ color: '#f0dcc6', roughness: .65, emissive: '#ff9a5a', emissiveIntensity: .05 }), '#ffd9a0', 2.4, .4), rose = rim(new THREE.MeshStandardMaterial({ color: '#d9694f', roughness: .6, emissive: '#ff5a3a', emissiveIntensity: .07, side: THREE.DoubleSide }), '#ffe0b0', 2, .6), gold = M.bronze, lit = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc46a').multiplyScalar(2) }), gem = new THREE.MeshBasicMaterial({ color: new THREE.Color('#5ff0d8').multiplyScalar(1.7) });
    const body = mesh(S.ball, pl, 0, 0, 0, .46, .34, .31); body.rotation.z = .5; f.add(body, mesh(S.ball, rose, .16, .1, 0, .3, .29, .275));
    const nk = new THREE.Mesh(taper([[.22, .16, 0], [.44, .42, 0], [.36, .74, 0], [.42, 1.02, 0]], .2, .1, 20, 12), pl); nk.castShadow = true; f.add(nk); const col = mesh(S.band, gold, .4, .42, 0, .165, .165, .3); col.rotation.x = Math.PI / 2; f.add(col, mesh(S.low, gem, .56, .4, 0, .055, .075, .05));
    const head = new THREE.Group(); head.position.set(.44, 1.1, 0); f.add(head); head.add(mesh(S.ball, pl, 0, 0, 0, .19, .175, .165)); const bk = mesh(S.spike, gold, .15, -.01, 0, .06, .3, .055); bk.rotation.z = -Math.PI / 2 - .1; head.add(bk); const jaw = new THREE.Group(); jaw.position.set(.13, -.045, 0); head.add(jaw); const jb = mesh(S.spike, gold, 0, 0, 0, .042, .2, .042); jb.rotation.z = -Math.PI / 2 - .12; jaw.add(jb); const lids = [];
    for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(.085, .035, s * .135); e.rotation.y = s > 0 ? .35 : Math.PI - .35; e.add(mesh(S.ball, M.dark, 0, 0, 0, .058, .072, .028), mesh(S.low, M.fang, -.016, .028, .026, .02, .024, .01)); head.add(e); lids.push(e); head.add(mesh(S.low, rose, .07, -.055, s * .14, .04, .022, .02)); }
    const cr = mesh(S.band, gold, -.01, .145, 0, .115, .115, .22); cr.rotation.x = Math.PI / 2; cr.rotation.y = -.16; head.add(cr); for (let i = 0; i < 5; i++) { const a = -1 + i * .5, k = mesh(S.spike, gold, Math.cos(a) * .105, .15, Math.sin(a) * .105, .022, i === 2 ? .15 : .1, .022); head.add(k); } head.add(mesh(S.low, gem, .115, .165, 0, .024, .03, .024));
    const crest = [0, 1, 2].map(i => { const m = new THREE.Mesh(taper([[-.08, .1, 0], [-.24 - i * .03, .3 - i * .08, 0], [-.46 - i * .06, .4 - i * .16, 0]], .03, .008, 8, 6), rose), t = mesh(S.low, lit, -.47 - i * .06, .4 - i * .16, 0, .04, .05, .03); t.castShadow = false; head.add(m, t); return m; });
    const tail = []; for (let i = 0; i < 7; i++) { const u = (i - 3) / 3, t = new THREE.Group(); t.position.set(-.34, -.1, u * .1); const L = 1.75 - Math.abs(u) * .45, m = new THREE.Mesh(taper([[0, 0, 0], [-L * .4, .1, u * .2], [-L * .75, -.05, u * .42], [-L, -.32, u * .55]], .065, .026, 14, 6), i % 2 ? pl : rose), e = mesh(S.ball, lit, -L, -.32, u * .55, .11, .075, .045); m.castShadow = true; e.castShadow = false; t.add(m, e); f.add(t); tail.push(t); }
    const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(.02, .16, s * .2); for (let i = 0; i < 9; i++) { const u = i / 8, L = 1.15 - u * .55, m = mesh(S.ball, i % 3 === 1 ? rose : pl, -.05 - u * .42, -u * .02, s * (L * .5 + .06), .105, .022, L * .56); m.rotation.y = s * (-.12 - u * .75); w.add(m); if (i < 6) { const tip = mesh(S.low, lit, -.05 - u * .42 - Math.sin(.12 + u * .75) * L * .55, -u * .02, s * (.06 + L * .5 + Math.cos(.12 + u * .75) * L * .53), .035, .014, .06); tip.castShadow = false; w.add(tip); } } w.add(mesh(S.ball, pl, .02, .02, s * .3, .13, .06, .34)); f.add(w); return w; });
    const legs = [-1, 1].map(s => { const m = new THREE.Mesh(taper([[-.02, -.26, s * .1], [-.06, -.52, s * .1], [.0, -.8, s * .1]], .03, .018, 6, 5), gold); f.add(m); return m; });
    // flap: 0 folded, 1 flying. Origin sits at her heart; her feet are 0.8 below it.
    const pose = (t, o = {}) => { const fl = o.flap || 0, sp = o.speed || 5; wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.x = s * (lerpN(1.32, Math.sin(t * sp) * -.62 - .12, fl)); w.rotation.y = s * lerpN(-.95, 0, fl); w.scale.setScalar(lerpN(.72, 1.05, fl)); }); tail.forEach((q, i) => { q.rotation.z = lerpN(.42, .05, fl) + Math.sin(t * 1.6 + i * .5) * .07; q.rotation.y = Math.sin(t * 1.1 + i) * .05; }); head.rotation.z = (o.nod || 0) + Math.sin(t * 1.2) * .04; head.rotation.y = o.look || 0; f.rotation.z = o.pitch || 0; jaw.rotation.z = -(o.talk || 0) * .55; const bl = o.shut ? .12 : o.wide ? 1 + o.wide * .3 : (t % 3.7) < .12 ? .1 : 1; lids.forEach(e => e.scale.y = bl); legs.forEach(l => l.visible = fl < .6); pl.emissiveIntensity = .04 + (o.glow || 0) * .07; crest.forEach((c, i) => c.rotation.z = Math.sin(t * 1.9 + i) * .06); };
    pose(0); return { g, f, pose };
  }
  const lerpN = (a, b, k) => a + (b - a) * k;
  function cage() { const g = new THREE.Group(), S = shared(), b = []; for (const y of [-1.05, .75]) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.05, .07, 8, 36), M.iron); r.rotation.x = Math.PI / 2; r.position.y = y; r.castShadow = true; g.add(r); } const fl = new THREE.Mesh(new THREE.CylinderGeometry(1.02, .8, .1, 24), M.iron); fl.position.y = -1.08; g.add(fl); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .26, c = Math.cos(a), s = Math.sin(a), m = new THREE.Mesh(taper([[c * 1.05, -1.05, s * 1.05], [c * 1.05, .2, s * 1.05], [c * .98, .85, s * .98], [c * .5, 1.4, s * .5], [0, 1.6, 0]], .035, .025, 16, 6), M.bone || (M.bone = rim(new THREE.MeshStandardMaterial({ color: '#b9b2a6', roughness: .55 }), '#ffb0a0', 2.6, .3))); m.castShadow = true; g.add(m); b.push(m); } g.add(mesh(S.low, M.iron, 0, 1.65, 0, .14, .18, .14)); return { g, bars: b }; }
  function feather() { const g = new THREE.Group(), S = shared(), lit = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc46a').multiplyScalar(1.9) }); g.add(mesh(S.ball, new THREE.MeshStandardMaterial({ color: '#fff0dc', emissive: '#ff9a4a', emissiveIntensity: .8, roughness: .6 }), 0, 0, 0, .34, .1, .03), mesh(S.low, lit, .3, 0, 0, .1, .07, .035)); const q = new THREE.Mesh(taper([[-.62, -.04, 0], [-.3, 0, 0], [.2, 0, .02]], .012, .008, 6, 5), M.fang); g.add(q); return { g }; }

  const EMB = {
    cinder: { a: '#ffe27a', b: '#ff5a14', c: '#c91d08', glow: '#ff7a28', light: '#ff8a3c' },
    sparks: { a: '#ffffdf', b: '#ffc52e', c: '#f07a05', glow: '#ffc548', light: '#ffcf60' },
    basalt: { a: '#ffb23a', b: '#ff4a10', c: '#2c2438', glow: '#ff5a1c', light: '#ff6a2c' },
    nova:   { a: '#ffe6ff', b: '#b45cff', c: '#4a1ec9', glow: '#a562ff', light: '#b880ff' },
  };
  const time = { value: 0 }; let lowq = false; const low = m => { if (lowq) m.defines = { ...m.defines, LOWQ: 1 }; return m; };
  function ember(type, r) {
    const S = shared(), c = EMB[type], g = new THREE.Group(), f = new THREE.Group(); g.add(f);
    const u = { t: time, A: { value: new THREE.Color(c.a) }, B: { value: new THREE.Color(c.b) }, C: { value: new THREE.Color(c.c) }, rock: { value: type === 'basalt' ? 1 : 0 }, seed: { value: Math.random() * 40 } };
    const core = new THREE.Mesh(type === 'basalt' ? new THREE.IcosahedronGeometry(1, 2) : S.ball, new THREE.ShaderMaterial({ uniforms: u,
      vertexShader: `varying vec3 vP,vN,vV;void main(){vP=position;vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform float t,rock,seed;uniform vec3 A,B,C;varying vec3 vP,vN,vV;${NOISE}
        void main(){float f=1.-clamp(dot(vN,vV),0.,1.);
          if(rock>.5){float n=abs(n3(vP*2.6+seed)-.5)*2.;float k=smoothstep(.17,.0,n);float l=clamp(dot(vN,normalize(vec3(-.5,.8,.6))),0.,1.);
            vec3 c=C*(.35+1.1*l)+vec3(.5,.55,.9)*pow(f,3.)*.5;c=mix(c,mix(B,A,k)*(1.6+.6*sin(t*4.)),k);gl_FragColor=vec4(c,1.);return;}
          float n=fbm(vP*2.4+vec3(0.,-t*1.3,seed));vec3 c=mix(A*1.02,B*1.12,smoothstep(.02,.6,f+n*.75-.2));c=mix(c,C*1.25,smoothstep(.5,1.,f)*.85);
          c+=A*.3*smoothstep(.5,.9,dot(vN,normalize(vec3(-.5,.75,.5))));gl_FragColor=vec4(c,1.);}` }));
    core.castShadow = true; f.add(core);
    const eyes = []; for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * .33, .1, .86); e.rotation.y = s * .33; const w = mesh(S.ball, M.dark, 0, 0, 0, .15, .23, .08), h = mesh(S.low, M.fang, -.045, .085, .075, .052, .062, .03); w.castShadow = h.castShadow = false; if (type === 'basalt') w.material = M.eye, h.material = M.dark, h.position.set(.02, -.02, .07), h.scale.set(.07, .1, .04); e.add(w, h); f.add(e); eyes.push(e); }
    if (type === 'basalt') for (const s of [-1, 1]) { const b = mesh(S.cap, M.iron, s * .34, .4, .86, .07, .12, .07); b.rotation.z = Math.PI / 2 + s * .35; f.add(b); }
    const smile = mesh(S.smile, type === 'basalt' ? M.eye : M.dark, 0, -.17, .97, .1, type === 'basalt' ? .05 : -.1, .16); smile.castShadow = false; f.add(smile);
    let halo; if (type === 'nova') { halo = new THREE.Mesh(new THREE.TorusGeometry(1.42, .06, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#d9a4ff').multiplyScalar(1.7) })); f.add(halo); }
    const flame = new THREE.Mesh(S.quad, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float t,seed;uniform vec3 A,B,C;varying vec2 v;${NOISE}
        void main(){vec2 p=vec2((v.x-.5)*2.,v.y);float n=fbm(vec3(p.x*2.2,p.y*2.6-t*2.6,seed+t*.35));
          p.x+=(n-.47)*1.1*p.y;float w=mix(.86,.04,pow(p.y,.75))*smoothstep(0.,.16,p.y+.04);float d=1.-smoothstep(w*.35,w,abs(p.x));
          d*=smoothstep(1.,.5,p.y+(n-.5)*.7);d*=smoothstep(0.,.1,v.y);
          vec3 c=mix(C,B,smoothstep(.05,.5,d));c=mix(c,A,smoothstep(.5,1.,d)*(1.-p.y));float al=smoothstep(.04,.45,d);gl_FragColor=vec4(c*al*1.25,al*.93);}` }));
    low(core.material); low(flame.material);
    flame.renderOrder = 3; f.scale.setScalar(r); return { g, f, core, eyes, smile, flame, halo, c, r, type, sq: 0 };
  }

  /* ---------- the launcher: a bronze ring on standing stones ---------- */
  const RING = { r: 1.02, yaw: .92 };
  function launcher() {
    const S = shared(), g = new THREE.Group(), r = rnd(12), st = M.stone[0];
    const slab = (w, h, d, y) => { const m = new THREE.Mesh(paintEdges(new RoundedBoxGeometry(w, h, d, 2, .09), false, r), st); m.position.y = y; m.castShadow = m.receiveShadow = true; g.add(m); };
    slab(2.9, .5, 2.3, .1); slab(2.1, .4, 1.7, .52);
    const cap = new THREE.Mesh(snowCap(2.8, 2.2, r), M.snow); cap.position.y = .37; cap.scale.y = .7; cap.receiveShadow = true; g.add(cap);
    const ring = new THREE.Group(); ring.position.set(0, SIM.LAUNCH.y, 0); ring.rotation.y = RING.yaw; g.add(ring);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(RING.r, .1, 14, 56), M.bronze); hoop.castShadow = true; ring.add(hoop);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(RING.r - .1, .022, 8, 56), M.rune.clone()); ring.add(inner);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .26, m = mesh(S.low, i % 3 ? M.bronze : M.rune, Math.cos(a) * RING.r, Math.sin(a) * RING.r, .09, .06, .06, .05); ring.add(m); }
    for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([[s * .42, -1.75, 0], [s * 1.05, -1.3, 0], [s * 1.36, -.5, 0], [s * 1.22, .22, 0], [s * 1.0, .42, 0]].map(p => new THREE.Vector3(...p))); const geo = new THREE.TubeGeometry(c, 20, .2, 8, false), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 - Math.floor(i / 9) / 20 * .72, q = c.getPoint(Math.floor(i / 9) / 20); p.setXYZ(i, q.x + (p.getX(i) - q.x) * k, q.y + (p.getY(i) - q.y) * k, (p.getZ(i)) * k * 1.3); } geo.computeVertexNormals(); paintEdges(geo, false, r); const m = new THREE.Mesh(geo, st); m.castShadow = true; ring.add(m); }
    const tmat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb060').multiplyScalar(1.9), transparent: true }), tg = new THREE.CylinderGeometry(1, 1, 1, 6); const tethers = [.785, 2.356, 3.927, 5.498].map(a => { const m = new THREE.Mesh(tg, tmat); g.add(m); return { m, p: new THREE.Vector3(Math.cos(a) * (RING.r - .1), Math.sin(a) * (RING.r - .1), 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), RING.yaw).add(new THREE.Vector3(0, SIM.LAUNCH.y, 0)) }; });
    const seats = [-2.5, -3.6, -4.7, -5.8].map((x, i) => { const h = .55 - i * .05, m = new THREE.Mesh(paintEdges(new THREE.CylinderGeometry(.46, .54, h + .4, 14), false, r), st); m.position.set(x, h / 2 - .2, .5); m.castShadow = m.receiveShadow = true; const s = mesh(S.ball, M.snow, x, h, .5, .47, .09, .47); g.add(m, s); return { x, y: h + .05, z: .5 }; });
    return { g, ring, inner, tethers, tmat, seats };
  }

  /* ---------- scenery ---------- */
  function sky() {
    const u = { t: time, top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, sd: { value: new THREE.Vector3() }, st: { value: 0 }, au: { value: 0 }, ac: { value: new THREE.Color() }, moon: { value: 0 }, cloud: { value: 0 }, wind: { value: 1 }, ecl: { value: 0 } };
    const m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
      vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
      fragmentShader: `uniform float t,st,au,moon,cloud,wind,ecl;uniform vec3 top,mid,hor,sun,sd,ac;varying vec3 d;${NOISE}
        void main(){vec3 r=normalize(d);float y=max(r.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.12,.62,y));
          float s=max(dot(r,normalize(sd)),0.);
          c+=sun*(pow(s,7.)*.22+pow(s,60.)*.3)*(1.-moon*.7);float disc=smoothstep(mix(.9993,.9986,moon),mix(.9996,.9989,moon),s);
          float cr=moon*fbm(r*60.)*.45;c=mix(c,sun*(1.7-cr),disc*step(ecl,0.));if(ecl>0.&&s>.6){vec3 sn=normalize(sd),kx=normalize(cross(sn,vec3(0.,1.,0.))),ky=cross(kx,sn);vec2 p2=vec2(dot(r,kx),dot(r,ky))/.105;float q=length(p2),of=(1.-ecl)*2.25,m=length(p2-vec2(-of*.85,of*.5)),tot=smoothstep(.95,1.,ecl);
            float an=atan(p2.y,p2.x),ry=.55+.45*n3(vec3(cos(an)*3.,sin(an)*3.,t*.15));float lit=smoothstep(1.,.965,q)*smoothstep(.965,1.,m);
            c+=sun*exp(-max(q-1.,0.)*(2.6-ry*1.4))*step(1.,q)*(.35*(1.-ecl)+.95*tot)*ry+sun*2.5*smoothstep(.1,0.,abs(q-1.02))*tot;
            c=mix(c,vec3(.004,.001,.006),smoothstep(1.,.95,q)*max(tot,smoothstep(1.,.95,m)));c=mix(c,sun*1.55+.1,lit*(1.-tot));
            float dia=smoothstep(.9,.965,ecl)*(1.-smoothstep(.985,1.,ecl));c+=vec3(1.,.93,.82)*dia*6.*exp(-length(p2-vec2(.86,-.5))*4.);}
          vec2 cp=r.xz/(y+.13);float cl=fbm(vec3(cp*.62+vec2(t*.018*wind,0.),t*.012));cl=smoothstep(.36,.74,cl)*cloud;float cl2=fbm(vec3(cp*1.7+vec2(t*.03*wind,3.),1.));vec3 cc=mix(top*.55,mix(mid,hor,.35)+sun*pow(s,5.)*.75,clamp(cl2*1.25-.25+pow(s,9.)*.5,0.,1.));c=mix(c,cc,cl*.82*smoothstep(0.,.1,r.y));
          if(st>0.){vec3 q=r*95.;vec3 i=floor(q);float h=h31(i+3.);vec3 o=vec3(h31(i+11.),h31(i+23.),h31(i+37.))*.6+.2;float k=smoothstep(.16,.0,length(fract(q)-o));c+=vec3(.85,.92,1.)*k*step(.93,h)*(.6+.6*sin(t*2.+h*900.))*st*smoothstep(.1,.35,y)*1.5;}
          if(au>0.){float x=r.x*3.+sin(r.x*4.+t*.12)*.4;float b=0.;for(int k=0;k<2;k++){float f=float(k);float w=.13+.1*f+.07*sin(x*1.4+f*2.+t*.1)+.05*n3(vec3(x*2.,f,t*.1));float v=r.y-w;b+=smoothstep(-.012,.02,v)*exp(-max(v,0.)*8.5)*(.45+.55*n3(vec3(x*16.,f*3.,t*.35)))*(.7-.25*f);}
            c+=mix(ac,vec3(.55,.35,1.),smoothstep(.3,.62,r.y))*b*.75*au;}
          gl_FragColor=vec4(c,1.);}` }));
    m.frustumCulled = false; m.renderOrder = -10; return { m, u };
  }
  const mound = (x, z) => { const lane = 1 - THREE.MathUtils.smoothstep(Math.abs(z), 1.6, 7); return (fbm2(x * .13 + 9, z * .13 + 4) - .47) * 2.6 * (1 - lane) - .02 + (z < -8 ? (-z - 8) * .045 : 0) - (z > 7 ? (z - 7) * .035 : 0); };
  function scenery() {
    const g = new THREE.Group(), tmp = new THREE.Color();
    const n = 120, geo = new THREE.PlaneGeometry(2, 2, n, n), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), x = 6 + Math.sign(u) * (Math.abs(u) * 18 + Math.pow(Math.abs(u), 3) * 90), z = -(Math.sign(v) * (Math.abs(v) * 13 + Math.pow(Math.abs(v), 3) * 75)); p.setXYZ(i, x, mound(x, z), z); } geo.computeVertexNormals();
    const snow = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: .35 }); snow.onBeforeCompile = sh => { sh.uniforms.t = time; sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz;'); sh.fragmentShader = 'varying vec3 vW;uniform float t;\n' + NOISE + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n float nn=fbm(vec3(vW.xz*vec2(.7,1.6),0.));diffuseColor.rgb*=mix(vec3(.7,.76,.95),vec3(1.06),smoothstep(.3,.66,nn));`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n ${RELIEF('vec3(vW.x*.55+vW.z*.2,0.,vW.z*1.5-vW.x*.15)', '.45')}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n vec3 gq=floor(vW*26.);float gl=h31(gq);totalEmissiveRadiance+=vec3(1.,.95,.9)*step(.9965,gl)*pow(.5+.5*sin(gl*4000.+dot(cameraPosition,vec3(2.))+t),6.)*.9*smoothstep(70.,15.,length(vViewPosition));`); };
    const ground = new THREE.Mesh(geo, snow); ground.receiveShadow = true; g.add(ground);
    const A = 230, R = 60, hgt = []; for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const a = Math.PI * (1.18 - 1.36 * i / A), r = 42 + Math.pow(j / R, 1.3) * 230, x = 6 + Math.cos(a) * r, z = -Math.sin(a) * r; let h = 0, am = 1, f = .013, w = 1; for (let o = 0; o < 6; o++) { let n = 1 - Math.abs(n2(x * f + 13.1 + o * 7, z * f + 4.7) * 2 - 1); n *= n * w; w = clamp01(n * 1.7); h += n * am; am *= .5; f *= 2.07; } hgt.push(x, Math.pow(h * .62, 1.55) * (3 + (r - 42) * .24) * THREE.MathUtils.smoothstep(r, 42, 120) + .4, z); }
    const mi = []; for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1; mi.push(a, b, d, a, d, c); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(hgt, 3)); mg.setIndex(mi); mg.computeVertexNormals(); { const q = mg.attributes.normal; if (q.getY(20) < 0) for (let i = 0; i < q.count; i++) q.setXYZ(i, -q.getX(i), -q.getY(i), -q.getZ(i)); }
    const rockU = { value: new THREE.Color() }, mm = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }); mm.onBeforeCompile = sh => { sh.uniforms.uRock = rockU; sh.vertexShader = 'varying vec3 vW,vG;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=position;vG=normal;'); sh.fragmentShader = 'varying vec3 vW,vG;uniform vec3 uRock;\n' + NOISE + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n float sn=normalize(vG).y+(fbm(vW*vec3(.35,.9,.35))-.45)*.75;diffuseColor.rgb=mix(uRock*(.6+.8*n3(vW*vec3(.5,2.2,.5))),diffuseColor.rgb,smoothstep(.62,.8,sn));`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize((viewMatrix*vec4(normalize(vG),0.)).xyz);').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n ${RELIEF('vW*vec3(.42,.42,.42)', '.75')}`); };
    const mount = new THREE.Mesh(mg, mm); g.add(mount);
    // colossal broken rings and standing stones on the horizon
    const giantM = new THREE.MeshStandardMaterial({ color: '#23242f', roughness: .8, metalness: .25 }), runeM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a3a').multiplyScalar(2.4) }), rr = rnd(5);
    for (const [x, y, z, R0, arc, rz, ry] of [[31, 11, -112, 25, 4.9, -.7, .5], [-42, 4, -96, 15, 3.7, .3, -.55]]) { const G0 = new THREE.Group(), tg = new THREE.TorusGeometry(R0, R0 * .1, 9, 90, arc), q = tg.attributes.position; for (let i = 0; i < q.count; i++) { const k = 1 + (n2(q.getX(i) * .5, q.getY(i) * .5 + q.getZ(i)) - .5) * .07; q.setXYZ(i, q.getX(i) * k, q.getY(i) * k, q.getZ(i) * k); } tg.computeVertexNormals(); G0.add(new THREE.Mesh(tg, giantM)); for (let i = 0; i < 16; i++) { const a = arc * (i + .5) / 16; if (rr() < .4) continue; const m = new THREE.Mesh(new THREE.BoxGeometry(R0 * .02, R0 * .075, .4), runeM); m.position.set(Math.cos(a) * R0, Math.sin(a) * R0, R0 * .1); m.rotation.z = a + (rr() - .5) * 1.4; G0.add(m); } G0.position.set(x, y, z); G0.rotation.set(-.12, ry, rz); g.add(G0); }
    for (const [x, z, h] of [[-15, -46, 13], [-20, -50, 8], [27, -44, 15], [33, -50, 9], [11, -62, 17], [1, -58, 10]]) { const m = new THREE.Mesh(paintEdges(new RoundedBoxGeometry(2.6, h, 1.7, 2, .2), false, rr, 3), M.stone[0]); m.position.set(x, h / 2 + mound(x, z) - .6, z); m.rotation.set((rr() - .5) * .16, rr() * 2, (rr() - .5) * .22); g.add(m); }
    // pines
    const parts = [], cparts = []; const add = (geo, c) => { geo = plain(geo); const k = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < k.length; i += 3) { k[i] = c[0]; k[i + 1] = c[1]; k[i + 2] = c[2]; } geo.setAttribute('color', new THREE.BufferAttribute(k, 3)); parts.push(geo); };
    add(new THREE.CylinderGeometry(.05, .13, 1.2, 6).translate(0, .4, 0), [1.6, .9, .8]);
    const LY = 9, SG = 16; for (let l = 0; l < LY; l++) { const u = l / (LY - 1), r0 = 1.12 * Math.pow(1 - u, .85) + .1, y0 = .5 + u * 2.35, pos = [], nor = [], col = []; const v = i => { const a = i / SG * 6.2832 + l * 1.7, tip = i % 2 ? 1 : .56, j = .85 + .3 * hash2(i % SG, l), R0 = r0 * tip * j; return [Math.cos(a) * R0, y0 - r0 * .3 * tip * j, Math.sin(a) * R0, i % 2]; }; for (let i = 0; i < SG; i++) { const a = v(i), b = v(i + 1), ap = [0, y0 + .52, 0]; pos.push(...ap, ...b.slice(0, 3), ...a.slice(0, 3)); for (const q of [ap, b, a]) { const L = Math.hypot(q[0], q[2]) || 1; nor.push(q[0] / L * .75, .66, q[2] / L * .75); const s = q === ap ? .35 : q[3] ? 3.4 * (.55 + .6 * hash2(l, i)) : .75; col.push(s * 1.25, s, s * .98); } } const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); c.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); c.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); c.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); parts.push(c); }
    const tg = mergeGeometries(parts), tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide }), N = 340, trees = new THREE.InstancedMesh(tg, tm, N), o = new THREE.Object3D(), r = rnd(99); let k = 0, tries = 0;
    while (k < N && tries++ < 5000) { const z = -6.5 - Math.pow(r(), 1.7) * 62, x = 6 + (r() - .5) * (46 - z * 2.1); if (fbm2(x * .08, z * .08) < .43) continue; const near = z > -11; if (near && x > -1 && x < 18 && r() < .8) continue; if (x > 5 && x < 20 && z > -17 && r() < .75) continue; const s = (.75 + r() * .85) * (z < -30 ? 1.35 : 1); o.position.set(x, mound(x, z) - .15, z); o.scale.set(s, s * (1.15 + r() * .55), s); o.rotation.set((r() - .5) * .06, r() * 6, (r() - .5) * .06); o.updateMatrix(); trees.setMatrixAt(k++, o.matrix); }
    trees.count = k; trees.castShadow = trees.receiveShadow = true; trees.frustumCulled = false; g.add(trees);
    // lanterns and boulders
    const S = shared(), lamps = []; for (const [x, z] of [[-3.4, -2.6], [5.6, -4.2], [19.2, -2.4]]) { const l = new THREE.Group(), y = mound(x, z); l.position.set(x, y, z); l.add(mesh(new THREE.CylinderGeometry(.06, .09, 2.5, 7), M.iron, 0, 1.25)); l.add(mesh(new THREE.BoxGeometry(.6, .06, .06), M.iron, .24, 2.4)); const gl = mesh(new THREE.OctahedronGeometry(.2, 0), M.potGlow, .46, 2.02, 0, 1, 1.35, 1); gl.castShadow = false; l.add(gl, mesh(S.spike, M.iron, .46, 2.2, 0, .2, .18, .2), mesh(S.low, M.snow, 0, .02, 0, .34, .18, .34)); g.add(l); lamps.push(new THREE.Vector3(x + .46, y + 2.02, z)); }
    const rg = new THREE.IcosahedronGeometry(1, 1), rq = rg.attributes.position; for (let i = 0; i < rq.count; i++) { const f = .85 + .35 * hash2(Math.round(rq.getX(i) * 50), Math.round(rq.getY(i) * 50 + rq.getZ(i) * 90)); rq.setXYZ(i, rq.getX(i) * f, rq.getY(i) * f, rq.getZ(i) * f); } rg.computeVertexNormals(); const rockM = new THREE.MeshStandardMaterial({ color: '#777cab', roughness: .9 });
    for (let i = 0; i < 16; i++) { const x = -9 + r() * 34, z = r() < .62 ? -3.2 - r() * 5 : 4.2 + r() * 4, s = .25 + r() * .6, y = mound(x, z), m = mesh(rg, rockM, x, y, z, s * 1.3, s, s); m.rotation.y = r() * 6; m.receiveShadow = true; g.add(m, mesh(S.ball, M.snow, x, y + s * .72, z, s * .98, s * .3, s * .8)); }
    function theme(w) {
      snow.color.set(w.snow); mm.color.set(w.snow); rockU.value.set(w.rock); tm.color.set(w.tree); rockM.color.set(w.rock).lerp(tmp.set('#8a90b4'), .5);
    }
    // cross-fades the ground colours between two worlds while the sun is being covered
    const ca2 = new THREE.Color(), mixc = (t, a, b, k) => t.set(a).lerp(ca2.set(b), k); function blend(a, b, k) { mixc(snow.color, a.snow, b.snow, k); mm.color.copy(snow.color); mixc(rockU.value, a.rock, b.rock, k); mixc(tm.color, a.tree, b.tree, k); }
    return { g, theme, blend, lamps, trees, treeMax: k, noisy: [snow, mm] };
  }
  window.ART = { setLow: v => { lowq = v; }, low,  warden, skarn, princess, cage, feather, WORLDS, M, initMaterials, block, ledge, gloom, ember, launcher, sky, scenery, time, NOISE, rnd, EMB, DEPTH, mound };
})();
