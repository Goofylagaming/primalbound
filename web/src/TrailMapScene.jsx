import React, {memo} from 'react';
import {MAP_HEIGHT, MAP_WIDTH, REGION_COLOURS, TRAIL_PATH, TRAIL_POINTS} from './trailMap.js';

/* The drawing runs past the 360 × 400 frame on both sides so wide screens fill without a second map. */
const EDGE = 620;
const CLEARINGS = [[66, 292, 62, 46], [70, 112, 72, 40], [300, 326, 58, 46], [184, 188, 84, 42], [262, 46, 104, 44], [352, 168, 74, 56], [66, 60, 150, 62]];

function plantTrees() {
  let seed = 91;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const trees = [];
  for (let tries = 0; tries < 4000 && trees.length < 340; tries++) {
    const x = Math.round(random() * (MAP_WIDTH + EDGE * 2) - EDGE), y = Math.round(28 + random() * (MAP_HEIGHT - 16));
    const size = 0.75 + random() * 0.5, kind = random() < 0.62 ? 'round' : 'fern';
    if (TRAIL_POINTS.some(point => Math.abs(point.x - x) < 21 && point.y - y < 17 && y - point.y < 33)) continue;
    if (CLEARINGS.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1)) continue;
    if (y < 112 && (x < 190 || x > 385)) continue;
    if (x > 306 && x < 716 && y > 128 && y < 236) continue;
    if (trees.some(tree => Math.abs(tree.x - x) < 15 && Math.abs(tree.y - y) < 10)) continue;
    trees.push({x, y, size: Math.round(size * 100) / 100, kind});
  }
  return trees.sort((a, b) => a.y - b.y);
}
const TREES = plantTrees();
const PEAKS = [[-520, 104, 92], [-410, 96, 74], [-300, 108, 96], [-190, 98, 78], [-96, 106, 90], [-10, 98, 74], [54, 106, 88], [122, 98, 62], [440, 92, 70], [540, 104, 92], [650, 96, 74], [760, 108, 96], [880, 100, 80]];

function TrailMapScene({regionId}) {
  const [ground, forest, treetop, water, rock] = REGION_COLOURS[regionId] || REGION_COLOURS['verdant-expanse'];
  return <svg className="tm-scene" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} aria-hidden="true" focusable="false"
    style={{'--tm-ground': ground, '--tm-forest': forest, '--tm-treetop': treetop, '--tm-water': water, '--tm-rock': rock}}>
    <defs>
      <g id="tm-round"><ellipse cx="0" cy="1" rx="9" ry="3" fill="#0005"/><path d="M-1.6 0V-8H1.6V0Z" fill="#3b2c1f"/><path d="M-9-9a6 6 0 0 1 4-8 6 6 0 0 1 10-1 6 6 0 0 1 4 9 6 6 0 0 1-8 3 6 6 0 0 1-10-3Z" className="tm-leaf-dark"/><path d="M-6-13a5 5 0 0 1 5-6 5 5 0 0 1 6 4 8 8 0 0 0-11 2Z" className="tm-leaf"/></g>
      <g id="tm-fern"><ellipse cx="0" cy="1" rx="7" ry="2.4" fill="#0005"/><path d="M0 0C-3-7-8-8-11-5-8-11-3-10 0-5-2-12-5-14-8-14-2-17 1-12 1-6 3-12 7-13 11-10 6-10 3-6 0 0Z" className="tm-leaf"/></g>
    </defs>
    <rect x={-EDGE} y="0" width={MAP_WIDTH + EDGE * 2} height={MAP_HEIGHT} className="tm-ground"/>
    <path d={`M${-EDGE} 0H${MAP_WIDTH + EDGE}V84C840 116 760 70 640 98S480 74 400 92 260 112 190 96 70 118-20 100-180 116-300 98-500 118-620 96Z`} className="tm-far"/>
    {PEAKS.map(([x, y, height]) => <g key={x}><path d={`M${x - height * 0.7} ${y}L${x - 8} ${y - height}L${x + 6} ${y - height * 0.9}L${x + height * 0.72} ${y}Z`} className="tm-rock"/><path d={`M${x - 8} ${y - height}L${x + 6} ${y - height * 0.9}L${x + height * 0.72} ${y}H${x + 4}L${x - 4} ${y - height * 0.45}Z`} fill="#0003"/></g>)}
    <g className="tm-patch"><path d="M-620 250C-500 190-380 290-240 240S-60 170-10 220 10 330-70 360-420 330-620 400Z"/><path d="M100 300C130 262 190 260 226 280S230 320 190 328 92 334 100 300Z"/><path d="M330 300C400 250 520 320 640 280S900 260 980 300V400H300C280 360 300 320 330 300Z"/><path d="M12 150C40 110 90 104 84 134S40 200 14 196-6 176 12 150Z"/></g>
    <path d="M318 172C312 142 356 128 404 136S560 120 640 146 720 214 620 220 500 206 430 216 324 206 318 172Z" className="tm-shore"/>
    <path d="M325 172C320 148 358 135 404 143S556 128 632 151 706 207 618 213 500 199 430 209 330 200 325 172Z" className="tm-water"/>
    <path d="M344 168h22M352 180h30M420 160h34M470 178h26M560 158h40" className="tm-ripple"/>
    <path d={TRAIL_PATH + 'C286 66 288 50 296 30'} className="tm-trail-edge"/>
    <path d={TRAIL_PATH + 'C286 66 288 50 296 30'} className="tm-trail"/>
    {TREES.map(tree => <use key={tree.x + '-' + tree.y} href={'#tm-' + tree.kind} transform={`translate(${tree.x} ${tree.y}) scale(${tree.size})`}/>)}
  </svg>;
}
export default memo(TrailMapScene);
