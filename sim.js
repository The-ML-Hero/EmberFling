/* Emberfling: physics and rules. No drawing here, so it also runs headless in Node. */
(function (root) {
  const pl = root.planck || require('planck');
  const V = (x, y) => new pl.Vec2(x, y);
  const DT = 1 / 60, G = -13;
  const LAUNCH = { x: 0, y: 2.35 }, MAX_PULL = 2.1, MAX_SPEED = 20.5;

  // density, friction, bounce, toughness per unit of area, points
  const MATS = {
    ice:   { d: 0.75, f: 0.25, r: 0.02, hp: 7,  pts: 30 },
    wood:  { d: 0.70, f: 0.55, r: 0.05, hp: 16, pts: 50 },
    stone: { d: 1.70, f: 0.65, r: 0.02, hp: 46, pts: 90 },
    urn:   { d: 0.80, f: 0.5,  r: 0.05, hp: 5,  pts: 120 },
  };
  const EMBERS = {
    cinder: { r: 0.42, d: 3.4, name: 'Cinder', tip: 'Tap in flight: dash to your finger' },
    sparks: { r: 0.36, d: 3.2, name: 'Sparks', tip: 'Tap in flight: split into three' },
    basalt: { r: 0.54, d: 5.2, name: 'Basalt', tip: 'Tap in flight: slam straight down' },
    nova:   { r: 0.42, d: 2.6, name: 'Nova',   tip: 'Tap any time: open a gravity well' },
  };
  const GLOOMS = {
    imp:   { r: 0.40, hp: 3.5,  d: 0.9, pts: 1000 },
    gloom: { r: 0.50, hp: 6.5,  d: 0.9, pts: 1500 },
    chief: { r: 0.72, hp: 20, d: 1.0, pts: 3000 },
    warden: { r: 1.2, hp: 105, d: 5, pts: 10000, boss: true, name: 'The Warden' },
    skarn: { r: 1.45, hp: 165, d: 5, pts: 25000, boss: true, name: 'Skarn, the Winter Maw' },
  };

  class Sim {
    constructor(level, emit) {
      this.emit = emit || (() => {});
      this.level = level;
      this.world = new pl.World({ gravity: V(0, G), allowSleep: true });
      this.items = [];      // everything with a body
      this.id = 0; this.n = 0; this.log = []; this.t = 0; this.score = 0; this.armed = false;
      this.queue = level.embers.slice(); this.used = 0; this.active = null; this.wells = []; this.later = []; this.turn = 0; this.ready = false;
      this.addStatic(0, 0, 0, 0, true);
      for (const d of level.make()) this.spawn(d);
      this.world.on('post-solve', (c, imp) => this.onImpulse(c, imp));
      this.world.on('begin-contact', c => this.onTouch(c));
      const quiet = this.emit; this.emit = () => {};
      for (let i = 0; i < 150; i++) this.step();
      for (const it of this.items) if (it.kind !== 'static') { it.body.setLinearVelocity(V(0, 0)); it.body.setAngularVelocity(0); it.body.setAwake(false); this.save(it); this.save(it); }
      this.emit = quiet; this.t = 0; this.n = 0; this.ready = true;
    }
    get boss() { return this.items.find(i => i.boss && !i.dead); }
    // on a boss level only the boss has to fall
    get glooms() { return this.items.filter(i => i.kind === 'gloom' && !i.dead && (!this.level.boss || i.boss)); }
    addStatic(x, y, w, h, ground) {
      const body = this.world.createBody({ type: 'static', position: V(ground ? 0 : x, ground ? 0 : y + h / 2) });
      if (ground) body.createFixture({ shape: new pl.Edge(V(-60, 0), V(120, 0)), friction: 0.8 });
      else body.createFixture({ shape: new pl.Box(w / 2, h / 2), friction: 0.8 });
      const it = { id: ++this.id, kind: 'static', ground: !!ground, body, w, h, x, y, cx: x, cy: y + h / 2, ca: 0 };
      body.setUserData(it); this.items.push(it); return it;
    }
    spawn(d) {
      if (d.k === 'ledge') return this.addStatic(d.x, d.y, d.w, d.h);
      const it = { id: ++this.id, kind: d.k, dead: false, dmg: 0, stage: 0 };
      const body = this.world.createBody({ type: 'dynamic', position: V(d.x, d.y), angle: d.a || 0, angularDamping: 0.35 });
      if (d.k === 'gloom') {
        const g = GLOOMS[d.type]; it.type = d.type; it.r = g.r; it.hp = g.hp; it.pts = g.pts;
        body.setPosition(V(d.x, d.y + g.r)); body.setAngularDamping(2.5); if (g.boss) { it.boss = true; it.name = g.name; it.phase = 0; it.lastHit = -99; body.setFixedRotation(true); if (d.type === 'skarn') { it.kin = true; it.bx = d.x; it.by = d.y + g.r; body.setKinematic(); } }
        body.createFixture({ shape: new pl.Circle(g.r), density: g.d, friction: 0.7, restitution: 0.1 });
      } else {
        const m = MATS[d.m]; it.mat = d.m; it.shape = d.s; it.w = d.w; it.h = d.h; it.pts = m.pts;
        body.setPosition(V(d.x, d.y + d.h / 2));
        let shape, area = d.w * d.h;
        if (d.s === 'ball') { shape = new pl.Circle(d.w / 2); area *= .785; }
        else if (d.s === 'tri') { shape = new pl.Polygon([V(-d.w / 2, -d.h / 2), V(d.w / 2, -d.h / 2), V(0, d.h / 2)]); body.setPosition(V(d.x, d.y + d.h / 2)); area /= 2; }
        else shape = new pl.Box(d.w / 2, d.h / 2);
        body.createFixture({ shape, density: m.d, friction: m.f, restitution: m.r });
        it.hp = m.hp * (0.35 + Math.sqrt(area));
        if (d.orbit !== undefined) { it.kin = true; it.orbit = d.orbit; body.setKinematic(); }
      }
      it.max = it.hp; body.setUserData(it); it.body = body; this.save(it); this.items.push(it); return it;
    }
    save(it) { const p = it.body.getPosition(); it.px = it.cx ?? p.x; it.py = it.cy ?? p.y; it.pa = it.ca ?? it.body.getAngle(); it.cx = p.x; it.cy = p.y; it.ca = it.body.getAngle(); }

    makeEmber(type, x, y, vx, vy, scale) {
      const e = EMBERS[type], it = { id: ++this.id, kind: 'ember', type, r: e.r * (scale || 1), born: this.t, hitAt: 0, usedPower: !!scale, dead: false };
      it.body = this.world.createBody({ type: 'dynamic', bullet: true, position: V(x, y), linearVelocity: V(vx, vy), angularDamping: 1.2 });
      it.body.createFixture({ shape: new pl.Circle(it.r), density: e.d, friction: 0.6, restitution: 0.22 });
      it.body.setUserData(it); this.save(it); this.items.push(it); this.emit('ember', it); return it;
    }
    // pull: vector from the ring to the held ember, world units
    static velocity(pull) { const l = Math.hypot(pull.x, pull.y) || 1, k = Math.min(l, MAX_PULL) / MAX_PULL * MAX_SPEED / l; return { x: -pull.x * k, y: -pull.y * k }; }
    fire(pull) {
      if (!this.queue.length) return null;
      this.log.push({ n: this.n, f: 'fire', a: [{ ...pull }] });
      const type = this.queue.shift(), v = Sim.velocity(pull);
      this.used++; this.armed = true;
      // starts at the ring; the pulled-back run-up is drawn by the renderer
      return (this.active = this.makeEmber(type, LAUNCH.x, LAUNCH.y, v.x, v.y));
    }
    clear() { this.log.push({ n: this.n, f: 'clear', a: [] }); for (const it of this.items) if (it.kind === 'ember' && !it.dead) { it.dead = true; this.emit('fade', it, it.cx, it.cy); } this.active = null; }
    canUse() { const e = this.active; return !!e && !e.dead && !e.usedPower && (e.type === 'nova' ? this.t - e.born < 4 : !e.hitAt); }
    power(tx, ty) {
      if (!this.canUse()) return false;
      this.log.push({ n: this.n, f: 'power', a: [tx, ty] });
      const e = this.active, p = e.body.getPosition(), v = e.body.getLinearVelocity(); e.usedPower = true;
      if (e.type === 'cinder') {
        let dx = tx - p.x, dy = ty - p.y, l = Math.hypot(dx, dy);
        if (l < 0.3) { dx = v.x; dy = v.y; l = Math.hypot(dx, dy) || 1; }
        e.body.setLinearVelocity(V(dx / l * 25, dy / l * 25));
      } else if (e.type === 'sparks') {
        const s = Math.max(15, Math.hypot(v.x, v.y) * 1.08), a = Math.atan2(v.y, v.x);
        for (const o of [-0.2, 0.2]) this.makeEmber('sparks', p.x - Math.sin(a) * o * 4, p.y + Math.cos(a) * o * 4, Math.cos(a + o) * s, Math.sin(a + o) * s, 0.92);
        e.body.setLinearVelocity(V(Math.cos(a) * s, Math.sin(a) * s));
      } else if (e.type === 'basalt') { e.slam = true; e.body.setLinearVelocity(V(v.x * 0.12, -27)); }
      else if (e.type === 'nova') { e.body.setLinearVelocity(V(0, 0)); e.body.setGravityScale(0); e.well = true; this.wells.push({ x: p.x, y: p.y, end: this.t + 1.05, e }); }
      this.emit('power', e, p.x, p.y); return true;
    }
    onTouch(c) {
      const a = c.getFixtureA().getBody().getUserData(), b = c.getFixtureB().getBody().getUserData();
      for (const [e, o] of [[a, b], [b, a]]) if (e.kind === 'ember' && o.kind !== 'ember') {
        if (!e.hitAt) { e.hitAt = this.t || 1e-3; if (e === this.active) this.firstHit = this.t; }
        if (e.slam) { e.slam = false; const p = e.body.getPosition(); this.later.push(() => this.blast(p.x, p.y - .2, 2.9, 15, 'slam', e)); }
      }
    }
    onImpulse(c, imp) {
      let j = 0; for (const n of imp.normalImpulses) j += n || 0;
      const a = c.getFixtureA().getBody().getUserData(), b = c.getFixtureB().getBody().getUserData();
      if (j < 1.1) return;
      const m = c.getWorldManifold(null), p = m && m.points[0] || a.body.getPosition();
      if (j > 3.4) a.shed = b.shed = true;
      if (j > 1.6) this.emit('hit', a, b, p.x, p.y, j);
      if (!this.armed) return;
      this.hurt(a, j, b); this.hurt(b, j, a);
    }
    hurt(it, j, by) {
      if (it.dead || it.hp === undefined) return;
      if (it.boss) {
        if (this.n - it.lastHit < 14 || j < 5) return; const d = Math.min(30, (j - 4) * (by && by.kind !== 'ember' ? .5 : 1)); it.lastHit = this.n; it.hp -= d; this.score += Math.round(d) * 20; this.emit('bosshit', it, d);
        if (it.hp <= 0) { this.kill(it); return; }
        const ph = it.hp < it.max * .34 ? 2 : it.hp < it.max * .67 ? 1 : 0; if (ph > it.phase) { it.phase = ph; it.stage = ph; this.later.push(() => this.rage(it)); } return;
      }
      if (it.orbit !== undefined && by && by.boss) return;
      const soft = it.kind === 'gloom' ? 2.0 : 2.6, mul = by && by.kind === 'ember' ? 1.25 : 0.85;
      const d = Math.max(0, j - soft) * mul; if (d <= 0) return;
      it.hp -= d; this.score += Math.round(Math.min(d, it.max) * 2) * 5;
      const f = it.hp / it.max, s = f < 0.34 ? 2 : f < 0.72 ? 1 : 0;
      if (s > it.stage) { it.stage = s; this.emit('crack', it, s); }
      if (it.hp <= 0) this.kill(it);
    }
    kill(it) {
      if (it.dead) return; it.dead = true; this.score += it.pts || 0; const p = it.body.getPosition();
      this.emit(it.kind === 'gloom' ? 'gloom' : 'break', it, p.x, p.y);
      if (it.boss) this.later.push(() => { for (const o of this.items) if (!o.dead && (o.kind === 'gloom' || o.orbit !== undefined)) this.kill(o); });
      if (it.mat === 'urn') this.later.push(() => this.blast(p.x, p.y, 3.3, 19, 'urn', it));
    }
    blast(x, y, R, power, why, src) {
      this.emit('blast', x, y, R, why);
      for (const it of this.items) {
        if (it.dead || it.kind === 'static' || it === src || it.kind === 'ember') continue;
        const p = it.body.getPosition(), dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 0.01, q = d - (it.r || Math.min(it.w, it.h) / 2);
        if (q > R) continue;
        const f = power * (1 - Math.max(0, q) / R), m = it.body.getMass();
        it.body.setAwake(true); it.body.applyLinearImpulse(V(dx / d * f * Math.min(m, 1.4) * .55, (dy / d * f + f * .35) * Math.min(m, 1.4) * .55), p);
        this.hurt(it, f * 1.25 + 2, null);
      }
    }
    add(d) { // drops something into the arena if there is room for it
      const g = d.k === 'gloom' ? GLOOMS[d.type] : null, w = g ? g.r * 2 : d.w, h = g ? g.r * 2 : d.h;
      for (const i of this.items) { if (i.dead || i.ground || i.kind === 'ember') continue; const p = i.body.getPosition(), iw = i.r ? i.r * 2 : Math.max(i.w, i.mat ? i.h * Math.abs(Math.sin(i.ca)) : 0), ih = i.r ? i.r * 2 : Math.max(i.h, i.mat ? i.w * Math.abs(Math.sin(i.ca)) : 0); if (Math.abs(p.x - d.x) < (iw + w) / 2 - .02 && Math.abs(p.y - (d.y + h / 2)) < (ih + h) / 2 - .02) return false; }
      this.emit('spawn', this.spawn(d)); return true;
    }
    rage(b) {
      const p = b.body.getPosition(); this.emit('rage', b, p.x, p.y);
      for (const it of this.items) { if (it.dead || it.kin || it.boss || it.kind === 'static' || it.kind === 'ember') continue; const q = it.body.getPosition(), dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || .01; if (d > 4.5) continue; const f = (1 - d / 5) * 9 * it.body.getMass(); it.body.setAwake(true); it.body.applyLinearImpulse(V(dx / d * f, dy / d * f + f * .4), q); }
      if (b.type === 'skarn') { b.bx = b.phase === 1 ? 15.2 : 13; b.by = b.phase === 1 ? 5.6 : 4.4; b.moveAt = this.n; b.fromX = p.x; b.fromY = p.y; for (let i = 0; i < 2 + b.phase; i++) this.shard(b, i / (2 + b.phase)); }
    }
    shard(b, u) { const p = b.body.getPosition(), a = u * 6.2832; this.emit('spawn', this.spawn({ k: 'block', s: 'box', m: 'ice', x: p.x + Math.cos(a) * 2.5, y: p.y + Math.sin(a) * 2.5 - .55, w: .5, h: 1.1, orbit: a - this.n * .022 })); }
    // the boss acts between your shots
    bossTurn() {
      this.log.push({ n: this.n, f: 'bossTurn', a: [] }); const b = this.boss; if (!b) return; const t = this.turn++; this.emit('turn', b);
      if (b.type === 'warden') {
        const m = b.phase ? 'stone' : 'wood'; this.add({ k: 'block', s: 'box', m, x: 11.75, y: 1.25, w: .55, h: 1.5 }); this.add({ k: 'block', s: 'box', m: 'ice', x: 11.75, y: 2.85, w: .55, h: 1.3 });
        if (t % 2) this.add({ k: 'block', s: 'box', m: 'urn', x: 12.55, y: 1.3, w: .7, h: .8 });
      } else {
        const fed = this.items.filter(i => i.kind === 'gloom' && !i.boss && !i.dead).length; if (fed && b.hp < b.max) { const h = Math.min(b.max - b.hp, fed * 5); b.hp += h; this.emit('heal', b, h); }
        if (t % 2) { const at = [[10.4, 1.25], [17.2, 1.85]]; this.add({ k: 'gloom', type: 'imp', x: at[(t >> 1) % 2][0], y: at[(t >> 1) % 2][1] }); }
        if (b.phase && t % 3 === 0 && !this.items.some(i => i.orbit !== undefined)) { this.shard(b, 0); this.shard(b, .5); }
      }
    }
    steer() {
      const b = this.boss; if (!b || !b.kin) return; const p = b.body.getPosition(), n = this.ready ? this.n : 0, sp = .017 + b.phase * .007; let x = b.bx + Math.sin(n * sp * .7) * .7, y = b.by + Math.sin(n * sp) * (1 + b.phase * .3); if (b.moveAt) { const k = Math.min(1, (n - b.moveAt) / 70), e = k * k * (3 - 2 * k); x = b.fromX + (x - b.fromX) * e; y = b.fromY + (y - b.fromY) * e; }
      b.body.setLinearVelocity(V((x - p.x) / DT, (y - p.y) / DT));
      for (const o of this.items) if (o.orbit !== undefined && !o.dead) { const a = o.orbit + n * .022, q = o.body.getPosition(); o.body.setLinearVelocity(V((x + Math.cos(a) * 2.5 - q.x) / DT, (y + Math.sin(a) * 2.5 - q.y) / DT)); o.body.setAngularVelocity(.022 / DT); }
    }
    step() {
      this.t += DT; this.n++;
      for (const w of this.wells) {
        w.e.body.setLinearVelocity(V(0, 0));
        for (const it of this.items) {
          if (it.dead || it.kin || it.kind === 'static' || it === w.e) continue;
          const p = it.body.getPosition(), dx = w.x - p.x, dy = w.y - p.y, d = Math.hypot(dx, dy); if (d > 4.3 || d < .05) continue;
          const k = 62 * (1 - d / 4.6) * it.body.getMass(); it.body.setAwake(true); it.body.applyForceToCenter(V(dx / d * k, dy / d * k + 13 * it.body.getMass() * .6));
        }
        if (this.t > w.end) { w.done = true; w.e.body.setGravityScale(1); this.blast(w.x, w.y, 3.4, 15, 'nova', w.e); }
      }
      this.wells = this.wells.filter(w => !w.done);
      for (const it of this.items) if (it.kind !== 'static') this.save(it);
      this.steer(); this.world.step(DT, 8, 4);
      for (const it of this.items) if (it.kind !== 'static') { const p = it.body.getPosition(); it.cx = p.x; it.cy = p.y; it.ca = it.body.getAngle(); }
      const L = this.later; this.later = []; L.forEach(f => f());
      for (const it of this.items) {
        if (it.dead || it.kind === 'static') continue;
        const p = it.body.getPosition();
        if (it.kind === 'ember') { if ((it.hitAt && this.t - it.hitAt > 3.2 && !it.well) || this.t - it.born > 8 || p.x > 48 || p.x < -20) { it.dead = true; this.emit('fade', it, p.x, p.y); } }
        else if (p.x > 46 || p.x < -14 || p.y < -3) this.kill(it);
      }
      if (this.items.some(i => i.dead)) this.items = this.items.filter(i => { if (i.dead) this.world.destroyBody(i.body); return !i.dead; });
    }
    moving() { return this.items.some(i => { if (i.kin || i.kind === 'static' || i.kind === 'ember' || !i.body.isAwake()) return false; const v = i.body.getLinearVelocity(); return v.x * v.x + v.y * v.y > 0.12 || Math.abs(i.body.getAngularVelocity()) > .5; }); }
    // the current shot is spent and the scene has calmed down
    settled() { const e = this.active; if (!e) return true; const since = e.hitAt ? this.t - e.hitAt : 0; if (this.wells.length) return false; return (since > 1.3 && !this.moving()) || since > 4.5 || (e.dead && !this.moving()) || (e.dead && this.t - e.born > 9); }
    stars() { const over = this.used - this.level.par; return over <= 0 ? 3 : over === 1 ? 2 : 1; }
  }
  const api = { Sim, MATS, EMBERS, GLOOMS, DT, G, LAUNCH, MAX_PULL, MAX_SPEED };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SIM = api;
})(typeof self !== 'undefined' ? self : globalThis);
