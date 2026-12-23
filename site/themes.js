// Each look is a guitar: body, plastics, pickup, the fretboard behind it, the page colours, and how its strings sound.
const ROSE = { wood: '#34201a', dark: '#1f110d', light: '#5b3a2b', fret: '#b9b4ab', inlay: '#c08a5e' }, EBONY = { wood: '#1b191d', dark: '#0e0c10', light: '#322d33', fret: '#a9a7ae', inlay: '#ffc93c' };
const MAPLE = { wood: '#8a5526', dark: '#6a3d17', light: '#b57a3d', fret: '#ded6c4', inlay: '#23150c' }, TEAL = { wood: '#0a3f4c', dark: '#083641', light: '#0a3f4c', fret: '#7fa19c', inlay: '#0f5361', plain: true };
const AGED = '#f1dfb4';
export const THEMES = [
  { id: 'seafoam', name: 'Sea foam', body: '#7ccfc7', metal: .04, rough: .36, guard: '#e6ecd2', a: AGED, aInk: '#1f6a59', b: AGED, bInk: '#3a2118', knob: AGED, hum: true, ink: '#24493f', neck: ROSE, ui: ['#241510', '#170c08', '#d9c3ad'], drive: 0, tune: 5, mini: ['#7ccfc7', '#3c8a76', '#e6ecd2'] },
  { id: 'sixties', name: 'Sixties red', body: '#e2281f', metal: .04, rough: .36, guard: '#dbe8c6', a: AGED, aInk: '#a3201a', b: AGED, bInk: '#3a2118', knob: AGED, hum: true, neck: ROSE, ui: ['#241510', '#170c08', '#d9c3ad'], drive: 0, tune: 0, mini: ['#e23a2e', '#9c1d18', '#dbe8c6'] },
  { id: 'burst', name: 'Sunburst', body: '#ffffff', burst: true, metal: .05, rough: .3, guard: '#f3ead4', a: '#fbf3dd', aInk: '#7a2a10', b: '#fbf3dd', bInk: '#24120a', knob: '#fbf3dd', neck: MAPLE, ui: ['#5a3414', '#331b09', '#f0d9b5'], drive: 0, tune: -2, mini: ['#e88a2a', '#5b2413', '#f3ead4'] },
  { id: 'retro', name: 'Retro', body: '#d90b27', metal: .5, rough: .34, guard: '#bfead3', a: '#ffb52b', aInk: '#5b2a00', b: '#fbe9c6', bInk: '#8c1d40', neck: TEAL, ui: ['#0a3f4c', '#062c37', '#b9d9d2'], drive: .3, tune: 0, mini: ['#e08a3c', '#b5532f', null] },
  { id: 'midnight', name: 'Not Batman', body: '#17151c', metal: .25, rough: .3, guard: '#ffc93c', a: '#ffc93c', aInk: '#17151c', b: '#2c2833', bInk: '#ffc93c', neck: EBONY, ui: ['#141217', '#26222b', '#d5cfc0'], drive: 1, tune: -5, mini: ['#2a2630', '#0f0d12', '#ffc93c'] },
];
