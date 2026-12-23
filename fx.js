/* Emberfling: particles, debris, snowfall and the post-processing chain. */
(function () {
  const { THREE } = VENDOR;
  // One draw call for glows (0), rings (1), soft puffs (2) and streaks (3), premultiplied so additive and alpha mix.
  class Sprites {
    constructor(cap) {
      this.cap = cap; this.list = []; this.now = []; const g = this.geo = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position);
      this.P = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.C = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.K = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      for (const a of [this.P, this.C, this.K]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', this.P); g.setAttribute('iC', this.C); g.setAttribute('iK', this.K);
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, 
        vertexShader: `attribute vec4 iP,iC;attribute vec3 iK;varying vec2 v;varying vec4 c;varying vec2 k;void main(){v=position.xy;c=iC;k=iK.yz;vec2 q=position.xy;if(iK.y>2.5)q*=vec2(iK.z,.16);float s=sin(iK.x),o=cos(iK.x);q=mat2(o,s,-s,o)*q;vec4 m=viewMatrix*vec4(iP.xyz,1.);m.xy+=q*iP.w;gl_Position=projectionMatrix*m;}`,
        fragmentShader: `varying vec2 v;varying vec4 c;varying vec2 k;${ART.NOISE}
          void main(){float r=length(v);if(k.x<.5){float a=max(0.,1.-r);a=a*a*(.55+a*a*1.6);gl_FragColor=vec4(c.rgb*a*c.a,0.);}
            else if(k.x<1.5){float a=smoothstep(.72,.94,r)*smoothstep(1.,.95,r);a=a*.8+smoothstep(.55,1.,r)*step(r,.95)*.07;gl_FragColor=vec4(c.rgb*a*c.a,0.);}
            else if(k.x<2.5){float n=n3(vec3(v*2.2,k.y*30.));float a=smoothstep(1.,.15,r+n*.55-.15)*c.a;gl_FragColor=vec4(c.rgb*a*(.86+.25*v.y),a);}
            else{float a=max(0.,1.-r);a*=a;gl_FragColor=vec4(c.rgb*a*c.a*1.6,0.);}}` });
      this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    }
    add(o) { if (this.list.length < this.cap - 60) this.list.push({ vx: 0, vy: 0, vz: 0, g: 0, drag: 0, s0: .2, s1: 0, a: 1, rot: 0, k: 0, z: 0, age: 0, x2: Math.random(), ...o }); }
    glow(x, y, z, size, c, a) { this.now.push(x, y, z, size, c.r, c.g, c.b, a); }
    update(dt) {
      let n = 0; const P = this.P.array, C = this.C.array, K = this.K.array, L = this.list;
      for (let i = 0; i < L.length; i++) {
        const p = L[i]; p.age += dt; if (p.age >= p.life) { L[i--] = L[L.length - 1]; L.pop(); continue; } if (p.age < 0) continue;
        const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .04 && p.vy < 0 && p.g) { p.y = .04; p.vy *= -.35; p.vx *= .6; }
        const f = p.age / p.life, e = p.k === 1 ? 1 - Math.pow(1 - f, 3) : f, s = p.s0 + (p.s1 - p.s0) * e, a = p.a * (p.k === 2 ? Math.min(1, f * 9) * (1 - f) : 1 - f * f);
        if (n >= this.cap) break; P[n * 4] = p.x; P[n * 4 + 1] = p.y; P[n * 4 + 2] = p.z; P[n * 4 + 3] = s; C[n * 4] = p.c.r; C[n * 4 + 1] = p.c.g; C[n * 4 + 2] = p.c.b; C[n * 4 + 3] = a;
        if (p.k === 3) { const sp = Math.hypot(p.vx, p.vy); K[n * 3] = Math.atan2(p.vy, p.vx); K[n * 3 + 2] = .3 + sp * .09; } else { K[n * 3] = p.rot; K[n * 3 + 2] = p.x2; } K[n * 3 + 1] = p.k; n++;
      }
      const N = this.now; for (let i = 0; i < N.length && n < this.cap; i += 8, n++) { for (let j = 0; j < 4; j++) { P[n * 4 + j] = N[i + j]; C[n * 4 + j] = N[i + 4 + j]; } K[n * 3] = K[n * 3 + 1] = K[n * 3 + 2] = 0; } N.length = 0;
      this.geo.instanceCount = n; this.P.needsUpdate = this.C.needsUpdate = this.K.needsUpdate = true;
    }
  }
  class Shards {
    constructor(cap) { this.cap = cap; this.list = []; const geo = new THREE.TetrahedronGeometry(1, 0); geo.scale(1, .62, .75); this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .5, flatShading: true }), cap); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.o = new THREE.Object3D(); this.mesh.setColorAt(0, new THREE.Color()); this.mesh.count = 0; }
    add(p) { if (this.list.length < this.cap) this.list.push({ age: 0, rx: Math.random() * 6, ry: Math.random() * 6, wx: (Math.random() - .5) * 16, wy: (Math.random() - .5) * 16, ...p }); }
    update(dt) { const L = this.list, o = this.o; for (let i = 0; i < L.length; i++) { const p = L[i]; p.age += dt; if (p.age > p.life) { L[i--] = L[L.length - 1]; L.pop(); } } L.forEach((p, i) => { p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.s * .4 && p.vy < 0) { p.y = p.s * .4; p.vy *= -.32; p.vx *= .55; p.vz *= .55; p.wx *= .4; p.wy *= .4; } p.rx += p.wx * dt; p.ry += p.wy * dt; const k = Math.min(1, (p.life - p.age) * 2.5); o.position.set(p.x, p.y, p.z); o.rotation.set(p.rx, p.ry, 0); o.scale.setScalar(p.s * k); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); this.mesh.setColorAt(i, p.c); }); this.mesh.count = L.length; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; }
  }
  function snowfall(n) {
    const a = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < n * 3; i++) a[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const u = { t: ART.time, wd: { value: 1 }, c: { value: new THREE.Vector3() }, px: { value: 600 }, box: { value: 30 } };
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `uniform float t,px,box,wd;uniform vec3 c;varying float a;void main(){vec3 p=position;float s=.5+p.x*.8;vec3 b=vec3(box*1.5,box,box);vec3 q=p*b+vec3(sin(t*.5+p.y*30.)*.7-t*1.7*wd*s,-t*1.3*s,cos(t*.4+p.x*30.)*.5);q=mod(q-c,b)-b*.5+c;vec4 m=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(px*(.035+.075*p.z*p.z)/-m.z,1.2,30.);a=.62*smoothstep(.5,.38,abs((q.y-c.y)/b.y));}`, fragmentShader: `varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.75,.8,.9),a*smoothstep(1.,.2,r));}` })); m.frustumCulled = false; m.renderOrder = 6; return { m, u };
  }
  class Post {
    constructor(R) {
      this.R = R; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.scene.add(this.q); this.ao = true; this.low = false;
      const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', mk = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 v;' + f, depthTest: false, depthWrite: false }), V2 = () => ({ value: new THREE.Vector2() }), V3 = () => ({ value: new THREE.Vector3() }), T = () => ({ value: null }), F = x => ({ value: x }), Cc = () => ({ value: new THREE.Color() });
      const Z = 'uniform sampler2D dep;uniform vec2 nf;float vz(vec2 u){float d=texture2D(dep,u).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}', IGN = 'float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
      this.nf = V2();
      this.pre = mk({ s: T(), px: V2() }, `uniform sampler2D s;uniform vec2 px;vec3 g(vec2 o){vec3 c=min(texture2D(s,v+o*px).rgb,vec3(9.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(1.,2.1,l);}void main(){gl_FragColor=vec4((g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.25,1.);}`);
      this.blur = mk({ s: T(), d: V2() }, `uniform sampler2D s;uniform vec2 d;void main(){vec4 c=texture2D(s,v)*.227;c+=(texture2D(s,v+d*1.385)+texture2D(s,v-d*1.385))*.316;c+=(texture2D(s,v+d*3.231)+texture2D(s,v-d*3.231))*.0703;gl_FragColor=c;}`);
      // drifting ground mist, marched through the scene and lit by the sun, the ember, blasts and the lanterns
      this.vol = mk({ dep: T(), nf: this.nf, iv: { value: new THREE.Matrix4() }, cp: V3(), sd: V3(), sc: Cc(), mist: Cc(), dens: F(1), wind: F(1), t: ART.time, rng: V2(), lp: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector3()) }, lc: { value: [0, 1, 2, 3, 4].map(() => new THREE.Color(0, 0, 0)) } }, `uniform mat4 iv;uniform vec3 cp,sd,sc,mist,lp[5],lc[5];uniform float dens,wind,t;uniform vec2 rng;${Z}${IGN}${ART.NOISE}
        void main(){float d=texture2D(dep,v).r;vec4 h=iv*vec4(v*2.-1.,d*2.-1.,1.);vec3 w=h.xyz/h.w,r=w-cp;float L=length(r);r/=L;float a=rng.x,b=min(L,rng.y),st=(b-a)/12.;vec3 c=vec3(0.);float T=1.;
          if(st>0.){float p=a+st*ign(gl_FragCoord.xy);float ph=pow(max(dot(r,sd),0.),6.);vec3 base=mist*.26+sc*(ph*.32+.015);
            for(int i=0;i<12;i++){vec3 q=cp+r*p;float y=max(q.y,0.);float n=n3(q*vec3(.2,.42,.3)+vec3(-t*.32*wind,-t*.05,t*.07));float n2=n3(q*vec3(.62,1.1,.7)+vec3(-t*.75*wind,0.,2.));
              float k=dens*(.075*exp(-y*.62)*smoothstep(.22,.85,n*.75+n2*.35)+.0035);vec3 l=base;for(int j=0;j<5;j++){vec3 e=q-lp[j];l+=lc[j]/(1.+dot(e,e)*.9);}
              float s=exp(-k*st);c+=T*(1.-s)*l;T*=s;p+=st;}}
          gl_FragColor=vec4(c,T);}`);
      this.rays = mk({ s: T(), dep: T(), nf: this.nf, sp: V2(), k: F(0), sc: Cc(), asp: F(1) }, `uniform sampler2D s;uniform vec2 sp;uniform float k,asp;uniform vec3 sc;${Z}${IGN}void main(){vec2 d=(sp-v)/22.;vec2 u=v+d*ign(gl_FragCoord.xy);float a=0.,w=1.;for(int i=0;i<22;i++){float m=step(.99999,texture2D(dep,u).r);vec2 e=(u-sp)*vec2(asp,1.);a+=m*exp(-dot(e,e)*9.)*w*min(dot(texture2D(s,u).rgb,vec3(.4)),1.4);w*=.955;u+=d;}gl_FragColor=vec4(sc*a/22.*k,1.);}`);
      this.occ = mk({ dep: T(), nf: this.nf, pj: V2() }, `uniform vec2 pj;${Z}${IGN}vec3 P(vec2 u){float z=vz(u);return vec3((u*2.-1.)*pj*z,-z);}void main(){vec3 p=P(v);if(-p.z>120.){gl_FragColor=vec4(1.);return;}vec3 n=normalize(cross(dFdx(p),dFdy(p)));float a=ign(gl_FragCoord.xy)*6.283,o=0.;for(int i=0;i<9;i++){float f=(float(i)+.6)/9.;a+=2.4;vec2 u=v+vec2(cos(a),sin(a))*f*.75/(pj*-p.z)*.5;vec3 q=P(u)-p;float l=dot(q,q);o+=max(0.,dot(q,n)-.03)/(l+.05)*smoothstep(1.7,.2,l);}gl_FragColor=vec4(vec3(clamp(1.-o*.2,0.,1.)),1.);}`);
      this.out = mk({ s: T(), b1: T(), b2: T(), b3: T(), bs: T(), vo: T(), ra: T(), oc: T(), dep: T(), nf: this.nf, hp: V2(), qp: V2(), exp: F(1), flash: F(0), asp: F(1), fade: F(0), ab: F(0), aoK: F(1), dof: F(0), foc: F(20), rad: F(0), t: ART.time, gS: Cc(), gH: Cc() }, `uniform sampler2D s,b1,b2,b3,bs,vo,ra,oc;uniform vec2 hp,qp;uniform float exp,flash,asp,fade,ab,aoK,dof,foc,rad,t;uniform vec3 gS,gH;${Z}${IGN}
        vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
        #ifdef LOWQ
        void main(){vec2 d=v-.5;vec3 c=texture2D(s,v).rgb;c+=texture2D(b1,v).rgb*.75;c*=exp*(1.+flash);c=aces(c*.78);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.06);c*=mix(vec3(1.),gH,smoothstep(.35,.95,l));c=mix(c,c*c*(3.-2.*c),.42);
          float vg=dot(d*vec2(min(asp,1.2),1.),d*vec2(min(asp,1.2),1.));c*=(1.-smoothstep(.06,.62,vg)*.7)*(1.-fade);c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}
        #else
        void main(){vec2 d=v-.5;vec3 c;float j=ign(gl_FragCoord.xy);
          if(dof>.001){float z=vz(v),co=clamp(abs(z-foc)/z*dof,0.,1.)*.021;c=texture2D(s,v).rgb;float W=1.;float a=j*6.283;for(int i=0;i<14;i++){float f=sqrt((float(i)+.5)/14.);a+=2.39996;vec2 u=v+vec2(cos(a)/asp,sin(a))*f*co;float zz=vz(u);float w=zz<z-.6?clamp(abs(zz-foc)/zz*dof,0.,1.):1.;vec3 q=min(texture2D(s,u).rgb,vec3(7.));c+=q*w;W+=w;}c/=W;}
          else if(rad>.001){c=vec3(0.);for(int i=0;i<9;i++)c+=texture2D(s,v-d*rad*(float(i)+j)/9.*smoothstep(.08,.6,length(d))).rgb;c/=9.;}
          else if(ab>.001){vec2 o=d*dot(d,d)*ab*.05;c=vec3(texture2D(s,v+o).r,texture2D(s,v).g,texture2D(s,v-o).b);}else c=texture2D(s,v).rgb;
          if(aoK>0.){float o=(texture2D(oc,v+hp*vec2(-1.,.5)).r+texture2D(oc,v+hp*vec2(1.,-.5)).r+texture2D(oc,v+hp*vec2(.5,1.)).r+texture2D(oc,v+hp*vec2(-.5,-1.)).r)*.25;c*=mix(vec3(1.),mix(vec3(.1,.12,.2),vec3(1.),o),aoK*smoothstep(2.,.8,max(c.r,c.g)));}
          vec4 m=(texture2D(vo,v+qp*vec2(-1.,.5))+texture2D(vo,v+qp*vec2(1.,-.5))+texture2D(vo,v+qp*vec2(.5,1.))+texture2D(vo,v+qp*vec2(-.5,-1.)))*.25;c=c*m.a+m.rgb;c+=texture2D(ra,v).rgb;
          c+=texture2D(b1,v).rgb*.36+texture2D(b2,v).rgb*.32+texture2D(b3,v).rgb*.34+texture2D(bs,v).rgb*vec3(.5,.62,1.)*.22;c*=exp*(1.+flash);c=aces(c*.78);
          float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.06);c+=gS*(1.-smoothstep(0.,.45,l))*.05;c*=mix(vec3(1.),gH,smoothstep(.35,.95,l));c=mix(c,c*c*(3.-2.*c),.5);
          float vg=dot(d*vec2(min(asp,1.2),1.),d*vec2(min(asp,1.2),1.));c*=1.-smoothstep(.06,.62,vg)*.78;c*=1.-fade;
          c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy+fract(t)*91.,vec2(12.9898,78.233)))*43758.5)-.5)*.026;gl_FragColor=vec4(c,1.);}
        #endif
`);
      this.ivp = new THREE.Matrix4(); this.sun = new THREE.Vector3(.2, .1, -1); this.sv = new THREE.Vector3();
    }
    size(w, h, samples) {
      const f = { type: THREE.HalfFloatType, depthBuffer: false }; if (this.main) { this.main.depthTexture && this.main.depthTexture.dispose(); this.main.dispose(); } (this.rts || []).concat(this.vr || [], this.rr || [], this.or || [], this.sr || []).forEach(r => r.dispose());
      const dt = this.low ? null : new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthTexture: dt });
      const mk = (k, o) => new THREE.WebGLRenderTarget(Math.max(2, w / k | 0), Math.max(2, h / k | 0), o || f); this.rts = [4, 4, 8, 8, 16, 16].map(k => mk(k)); this.vr = mk(4); this.rr = [mk(4), mk(4)]; this.or = mk(2, { depthBuffer: false }); this.sr = [mk(16), mk(16)]; this.w = w; this.h = h; const u = this.out.uniforms; u.asp.value = this.rays.uniforms.asp.value = w / h; u.hp.value.set(1.2 / this.or.width, 1.2 / this.or.height); u.qp.value.set(1.1 / this.vr.width, 1.1 / this.vr.height);
    }
    theme(w) { const u = this.vol.uniforms; u.mist.value.set(w.mist); u.sc.value.set(w.sun).multiplyScalar(.9); u.dens.value = w.mistD; u.wind.value = w.wind; this.sun.set(...w.sunDir).normalize(); u.sd.value.copy(this.sun); this.rays.uniforms.sc.value.set(w.sun); this.out.uniforms.exp.value = w.exp; this.out.uniforms.gS.value.set(w.mid); this.out.uniforms.gH.value.set('#fff').lerp(new THREE.Color(w.key), .22); this.rayK = w.aurora ? .4 : .62; }
    pass(m, t) { this.q.material = m; this.R.setRenderTarget(t); this.R.render(this.scene, this.cam); }
    bl(src, tmp, dst, wx, wy) { const u = this.blur.uniforms; u.s.value = src.texture; u.d.value.set(wx / src.width, 0); this.pass(this.blur, tmp); u.s.value = tmp.texture; u.d.value.set(0, wy / dst.height); this.pass(this.blur, dst); }
    render(scene, cam, dist) {
      const R = this.R, r = this.rts, sh = R.shadowMap.autoUpdate, D = this.main.depthTexture; R.setRenderTarget(this.main); R.render(scene, cam); R.shadowMap.autoUpdate = false; this.nf.value.set(cam.near, cam.far); if (this.low) { const u = this.out.uniforms; this.pre.uniforms.s.value = this.main.texture; this.pre.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.pre, r[2]); this.bl(r[2], r[3], r[2], 1, 1); this.bl(r[2], r[3], r[2], 1.7, 1.7); u.s.value = this.main.texture; u.b1.value = r[2].texture; this.pass(this.out, null); R.shadowMap.autoUpdate = sh; return; }
      const vu = this.vol.uniforms; this.ivp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); vu.iv.value.copy(this.ivp); vu.cp.value.setFromMatrixPosition(cam.matrixWorld); vu.dep.value = D; vu.rng.value.set(Math.max(.4, dist - 24), dist + 46); this.pass(this.vol, this.vr);
      const s = this.sv.copy(vu.cp.value).addScaledVector(this.sun, 100).project(cam), on = s.z < 1 ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(s.x), Math.abs(s.y)) - 1) * 1.6) : 0, ru = this.rays.uniforms; ru.k.value = on * this.rayK; ru.sp.value.set(s.x * .5 + .5, s.y * .5 + .5); ru.dep.value = D; ru.s.value = this.main.texture; this.pass(this.rays, this.rr[0]); this.bl(this.rr[0], this.rr[1], this.rr[0], 1, 1);
      if (this.ao) { const t = Math.tan(cam.fov * Math.PI / 360); this.occ.uniforms.pj.value.set(t * cam.aspect, t); this.occ.uniforms.dep.value = D; this.pass(this.occ, this.or); }
      this.pre.uniforms.s.value = this.main.texture; this.pre.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.pre, r[0]); this.bl(r[0], r[1], r[0], 1, 1); this.bl(r[0], r[3], r[2], 1, 1); this.bl(r[2], r[5], r[4], 1, 1); this.bl(r[4], this.sr[1], this.sr[0], 6, .4); this.bl(this.sr[0], this.sr[1], this.sr[0], 13, .3);
      const u = this.out.uniforms; u.s.value = this.main.texture; u.b1.value = r[0].texture; u.b2.value = r[2].texture; u.b3.value = r[4].texture; u.bs.value = this.sr[0].texture; u.vo.value = this.vr.texture; u.ra.value = this.rr[0].texture; u.oc.value = this.or.texture; u.dep.value = D; u.aoK.value = this.ao ? 1 : 0; this.pass(this.out, null); R.shadowMap.autoUpdate = sh;
    }
  }
  window.FX = { Sprites, Shards, snowfall, Post };
})();
