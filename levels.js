/* Emberfling: levels. Units are metres; x is the centre, y is the underside. */
(function (root) {
  const B = (m, x, y, w, h) => ({ k: 'block', s: 'box', m, x, y, w, h });
  const T = (m, x, y, w, h) => ({ k: 'block', s: 'tri', m, x, y, w, h });
  const O = (m, x, y, d) => ({ k: 'block', s: 'ball', m, x, y, w: d, h: d });
  const U = (x, y) => ({ k: 'block', s: 'box', m: 'urn', x, y, w: .7, h: .8 });
  const L = (x, y, w, h) => ({ k: 'ledge', x, y, w, h });
  const g = (x, y, type = 'gloom') => ({ k: 'gloom', type, x, y });
  // two posts and a beam
  const gate = (m, x, y, w, h, beam = m) => [B(m, x - w / 2 + .2, y, .4, h), B(m, x + w / 2 - .2, y, .4, h), B(beam, x, y + h, w + .3, .36)];

  const LEVELS = [
    { name: 'First light', world: 0, par: 2, embers: ['cinder', 'cinder', 'cinder'], make: () => [
      ...gate('ice', 12, 0, 2.4, 1.7, 'wood'), g(12, 0), g(12, 2.06, 'imp'), T('ice', 14.2, 0, 1.2, 1)] },
    { name: 'Two sheds', world: 0, par: 2, embers: ['cinder', 'cinder', 'cinder', 'cinder'], make: () => [
      ...gate('wood', 10.5, 0, 2.2, 1.6), g(10.5, 0), T('wood', 10.5, 1.96, 2, .9),
      ...gate('ice', 14, 0, 2.2, 2.2, 'wood'), g(14, 0), g(14, 2.56, 'imp')] },
    { name: 'The loft', world: 0, par: 2, embers: ['cinder', 'cinder', 'cinder', 'cinder'], make: () => [
      ...gate('wood', 12, 0, 3, 1.7), g(12, 0), ...gate('ice', 12, 2.06, 2.4, 1.6, 'wood'), g(12, 2.06), T('ice', 12, 4.02, 2.2, .9),
      B('stone', 9.4, 0, .8, .8), B('wood', 9.4, .8, .8, .8), B('ice', 15, 0, .8, .8), g(15, .8, 'imp')] },
    { name: 'Three of a kind', world: 0, par: 2, embers: ['sparks', 'sparks', 'cinder', 'sparks'], make: () => [
      ...[9.6, 12.4, 15.2].flatMap((x, i) => [B('ice', x - .45, 0, .4, 1.1 + i * .75), B('ice', x + .45, 0, .4, 1.1 + i * .75), B('wood', x, 1.1 + i * .75, 1.5, .34), g(x, 1.44 + i * .75, 'imp')])] },
    { name: 'The gatehouse', world: 0, par: 2, embers: ['cinder', 'sparks', 'cinder', 'cinder', 'sparks'], make: () => [
      ...gate('stone', 12.8, 0, 3, 2, 'wood'), g(12.8, 0), g(12.2, 2.36, 'imp'), g(13.6, 2.36, 'imp'), B('wood', 12.9, 2.36, .35, 1.3), B('wood', 12.9, 3.66, 2.6, .32), T('wood', 12.9, 3.98, 2, .8),
      B('stone', 10.2, 0, .7, 1.9), B('ice', 10.2, 1.9, .7, .7), B('ice', 15.6, 0, .6, 1.7), g(15.6, 1.7)] },
    { name: 'Heavy weather', world: 1, par: 2, embers: ['basalt', 'cinder', 'basalt', 'cinder'], make: () => [
      ...gate('stone', 12.2, 0, 2.8, 1.9, 'wood'), g(12.2, 0), B('stone', 11.5, 2.26, .8, .7), B('stone', 12.9, 2.26, .8, .7), B('wood', 12.2, 2.96, 2.4, .34), g(12.2, 3.3, 'imp'),
      B('stone', 9.2, 0, .6, 2.2), g(15.4, 0), B('ice', 16.4, 0, .5, 1.5), B('ice', 14.5, 0, .4, 1.5), B('wood', 15.45, 1.5, 2.5, .34)] },
    { name: 'Lamp oil', world: 1, par: 2, embers: ['cinder', 'sparks', 'cinder', 'cinder'], make: () => [
      ...gate('stone', 12, 0, 3, 1.6, 'wood'), U(12.9, 0), g(11.6, 0), B('wood', 11, 1.96, .4, 1.4), B('wood', 13, 1.96, .4, 1.4), B('wood', 12, 3.36, 2.8, .34), U(12.5, 1.96), g(11.7, 1.96, 'imp'),
      ...gate('wood', 16, 0, 2.2, 1.5), g(16, 0), g(16, 1.86, 'imp')] },
    { name: 'High ground', world: 1, par: 2, embers: ['cinder', 'basalt', 'sparks', 'cinder', 'cinder'], make: () => [
      L(14.5, 0, 5, 2), L(9.8, 0, 1.8, .9), B('wood', 9.4, .9, .35, 1.3), B('wood', 10.2, .9, .35, 1.3), B('ice', 9.8, 2.2, 1.5, .34), g(9.8, 2.54, 'imp'),
      ...gate('wood', 14.4, 2, 3, 1.6), g(13.9, 2), g(15, 2, 'imp'), ...gate('ice', 14.4, 3.96, 2, 1.3, 'ice'), g(14.4, 3.96), T('wood', 14.4, 5.62, 2, .8)] },
    { name: 'Rolling stones', world: 1, par: 3, embers: ['cinder', 'cinder', 'basalt', 'sparks', 'cinder'], make: () => [
      L(10.6, 0, 1.6, 2.6), O('stone', 10.6, 2.6, 1.1), B('ice', 11.25, 2.6, .25, .5),
      ...gate('wood', 13.3, 0, 2.3, 1.5), g(13.3, 0), O('stone', 13.3, 1.86, .9),
      ...gate('ice', 16.3, 0, 2.5, 2.2, 'wood'), g(16.3, 0), g(16.3, 2.56), B('ice', 15.4, 2.56, .35, 1), B('ice', 17.2, 2.56, .35, 1), B('wood', 16.3, 3.56, 2.4, .32)] },
    { name: 'The Warden', world: 1, boss: 'warden', par: 6, embers: ['cinder', 'basalt', 'sparks', 'cinder', 'basalt', 'cinder', 'sparks', 'basalt', 'cinder'], make: () => [
      L(13.9, 0, 5.4, 1.2), g(14.4, 1.2, 'warden'), B('wood', 11.75, 1.2, .55, 1.5), B('ice', 11.75, 2.7, .55, 1.3), B('stone', 16.3, 1.2, .5, 2.6), U(9.6, 0)] },
    { name: 'Nova', world: 2, par: 2, embers: ['nova', 'cinder', 'nova', 'cinder'], make: () => [
      ...gate('wood', 12.5, 0, 2.5, 1.7), g(12.5, 0), ...gate('wood', 12.5, 2.06, 2.5, 1.6), g(12.5, 2.06), ...gate('ice', 12.5, 4.02, 2, 1.2, 'wood'), g(12.5, 4.02, 'imp'),
      B('stone', 9.8, 0, .7, 1.6), B('stone', 15.2, 0, .7, 1.6)] },
    { name: 'The toll bridge', world: 2, par: 2, embers: ['basalt', 'nova', 'sparks', 'cinder', 'cinder'], make: () => [
      L(10, 0, 1.6, 2.2), L(16.6, 0, 1.8, 2.2), B('wood', 13.3, 2.2, 5.6, .4), g(12.1, 2.6), U(13.3, 2.6), g(14.5, 2.6), B('stone', 13.3, 0, .8, 2.2 - .01), g(11.8, 0, 'imp'), g(14.9, 0, 'imp'),
      B('ice', 11.3, 2.6, .35, 1.5), B('ice', 15.3, 2.6, .35, 1.5), B('wood', 13.3, 4.1, 4.6, .36), g(16.7, 2.2), T('stone', 13.3, 4.46, 1.6, .9)] },
    { name: 'Watchtowers', world: 2, par: 3, embers: ['sparks', 'basalt', 'nova', 'cinder', 'basalt'], make: () => [
      ...[10.2, 16.4].flatMap(x => [B('stone', x - .6, 0, .45, 1.8), B('stone', x + .6, 0, .45, 1.8), B('wood', x, 1.8, 2, .34), B('wood', x - .6, 2.14, .35, 1.4), B('wood', x + .6, 2.14, .35, 1.4), B('wood', x, 3.54, 1.9, .34), g(x, 0, 'imp'), g(x, 2.14), T('ice', x, 3.88, 1.8, .9)]),
      ...gate('ice', 13.3, 0, 2.2, 1.4, 'wood'), g(13.3, 0), U(13.3, 1.76)] },
    { name: 'Frostkeep', world: 2, par: 3, embers: ['basalt', 'sparks', 'nova', 'cinder', 'basalt'], make: () => [
      L(13.6, 0, 7.4, .8), B('stone', 10.4, .8, .6, 2.6), B('stone', 16.8, .8, .6, 2.6), T('ice', 10.4, 3.4, .9, .9), T('ice', 16.8, 3.4, .9, .9),
      ...gate('stone', 13.6, .8, 3.4, 1.8, 'wood'), g(13.6, .8, 'chief'), B('wood', 12.4, 2.96, .4, 1.5), B('wood', 14.8, 2.96, .4, 1.5), B('wood', 13.6, 4.46, 3.2, .36), g(13.6, 2.96), U(14.35, 2.96), 
      ...gate('ice', 13.6, 4.82, 1.9, 1.2, 'ice'), g(13.6, 4.82, 'imp'), T('ice', 13.6, 6.38, 1.7, .9), g(11.3, .8, 'imp'), g(15.9, .8, 'imp')] },
    { name: 'Broken spans', world: 2, par: 3, embers: ['cinder', 'nova', 'basalt', 'sparks', 'cinder'], make: () => [
      L(9.6, 0, 1.4, 1.4), L(13, 0, 1.4, 2.2), L(16.6, 0, 1.6, 3), B('stone', 9.6, 1.4, .5, .8), B('wood', 11.3, 2.2, 3.9, .36), g(10.8, 2.56), U(12, 2.56),
      ...gate('wood', 14.75, 0, 1.9, 1.5), g(14.75, 0), g(14.75, 1.86, 'imp'), ...gate('ice', 16.6, 3, 1.7, 1.3, 'wood'), g(16.6, 3, 'imp'), T('ice', 16.6, 4.66, 1.6, .8)] },
    { name: 'Cinder road', world: 3, par: 2, embers: ['basalt', 'cinder', 'nova', 'sparks', 'cinder'], make: () => [
      ...gate('wood', 11, 0, 2.6, 1.5), g(11, 0), U(11, 1.86), ...gate('stone', 14.6, 0, 3, 2, 'wood'), g(14.6, 0, 'chief'), B('ice', 13.7, 2.36, .35, 1.3), B('ice', 15.5, 2.36, .35, 1.3), B('wood', 14.6, 3.66, 2.4, .34), g(14.6, 2.36), T('ice', 14.6, 4, 2, .9)] },
    { name: 'Powder stair', world: 3, par: 3, embers: ['sparks', 'cinder', 'basalt', 'nova', 'cinder', 'sparks'], make: () => [
      L(10.5, 0, 1.8, .8), L(12.3, 0, 1.8, 1.6), L(14.1, 0, 1.8, 2.4), L(15.9, 0, 1.8, 3.2), g(10.1, .8, 'imp'), U(10.95, .8), g(12.1, 1.6), B('stone', 12.95, 1.6, .4, 1.2), g(13.8, 2.4), U(14.6, 2.4), ...gate('ice', 15.9, 3.2, 1.7, 1.2, 'wood'), g(15.9, 3.2, 'imp')] },
    { name: 'Hanging lamps', world: 3, par: 3, embers: ['cinder', 'basalt', 'sparks', 'nova', 'cinder', 'basalt'], make: () => [
      B('stone', 10.6, 0, .6, 3.2), B('stone', 15.8, 0, .6, 3.2), B('wood', 13.2, 3.2, 5.9, .4), g(12, 3.6), U(13.2, 3.6), g(14.4, 3.6), ...gate('ice', 13.2, 0, 2.6, 1.6, 'wood'), g(13.2, 0), g(13.2, 1.96, 'imp'), B('ice', 11.1, 3.6, .35, 1.1), B('ice', 15.3, 3.6, .35, 1.1)] },
    { name: 'The black gate', world: 3, par: 3, embers: ['basalt', 'cinder', 'nova', 'sparks', 'basalt', 'cinder', 'nova'], make: () => [
      L(13.6, 0, 7.8, .6), B('stone', 10.3, .6, .7, 2.6), T('stone', 10.3, 3.2, 1, .9), ...gate('stone', 12.4, .6, 2.6, 1.8, 'wood'), g(12.4, .6, 'chief'), ...gate('wood', 15.4, .6, 2.6, 1.8), g(15.4, .6, 'chief'), B('wood', 13.9, 2.76, 4.6, .36), U(13.9, 3.12), g(12.7, 3.12), g(15.1, 3.12)] },
    { name: 'Skarn', world: 3, boss: 'skarn', par: 8, embers: ['cinder', 'basalt', 'sparks', 'nova', 'cinder', 'cinder', 'basalt', 'sparks', 'cinder', 'nova', 'cinder', 'basalt'], make: () => [
      L(10.4, 0, 1.7, 1.2), L(17.2, 0, 1.7, 1.8), g(14, 2.9, 'skarn'), g(10.4, 1.2, 'imp'), ...[0, 1, 2].map(i => ({ k: 'block', s: 'box', m: 'ice', x: 14 + Math.cos(i * 2.0944) * 2.5, y: 4.35 + Math.sin(i * 2.0944) * 2.5 - .55, w: .5, h: 1.1, orbit: i * 2.0944 }))] },
  ];
  const api = { LEVELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LV = api;
})(typeof self !== 'undefined' ? self : globalThis);
