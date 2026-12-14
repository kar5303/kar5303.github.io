// Chalk sketches for the unit headers: 1 a random signal and its bell curve; 2 a recreated Workbench link, Modal → Random Vibration.
'use strict';
(() => {
  let k = 0;
  const P = (d, cls = '', extra = '') => `<path class="d ${cls}" pathLength="1" style="--k:${k++}" d="${d}" ${extra}/>`;
  const Tx = (x, y, s, size = 24, cls = '', anchor = 'start') => `<text class="t ${cls}" style="--k:${k++}" x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}">${s}</text>`;
  const reset = s => { k = 0; return s; };
  // a seeded wiggle
  let a = 7; const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
  const sig = Array.from({ length: 70 }, (_, i) => `${(230 + i * 3.6).toFixed(1)} ${(92 + (r() - .5) * 70).toFixed(1)}`).join('L');
  const bell = Array.from({ length: 41 }, (_, i) => { const z = -3 + i * .15; return `${(500 + z * 26).toFixed(1)} ${(150 - 90 * Math.exp(-z * z / 2)).toFixed(1)}`; }).join('L');
  window.UNIT_ART = [
    reset(P('M228 150H480', 'a') + P('M' + sig) + P('M420 150H580', 'a') + P('M' + bell) + Tx(500, 40, '±3σ', 22, 'a', 'middle')),
    reset(P('M240 50H360V150H240Z', 'a') + Tx(300, 108, 'Modal', 22, '', 'middle') + P('M360 100C400 100 410 100 440 100', '', '') +
      P('M440 50H580V150H440Z', 'a') + Tx(510, 96, 'Random', 20, '', 'middle') + Tx(510, 122, 'Vibration', 20, '', 'middle') +
      `<circle class="t" cx="440" cy="100" r="6" fill="currentColor" style="--k:${k++}"/>`),
  ];
})();
