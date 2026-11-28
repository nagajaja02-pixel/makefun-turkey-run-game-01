// Restricted-sandbox fallback: execute the real game's drawing calls into SVG for local rasterization.
// This is a source render, not a Chromium screenshot; capture-shots.mjs is the canonical browser path.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadGame } from './simulation-qa.mjs';
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const matrix = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
/** Minimal Canvas 2D recorder for the actual drawing vocabulary in art.js and ui.js. */
class SourceCanvas {
    constructor() { this.nodes = []; this.defs = []; this.stack = []; this.path = ''; this.state = { transform: [1, 0, 0, 1, 0, 0], fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, font: '10px sans-serif', textAlign: 'left', lineCap: 'butt', lineJoin: 'miter' }; for (const p of ['fillStyle', 'strokeStyle', 'lineWidth', 'globalAlpha', 'font', 'textAlign', 'textBaseline', 'lineCap', 'lineJoin', 'shadowBlur', 'shadowColor', 'letterSpacing'])
        Object.defineProperty(this, p, { get: () => this.state[p], set: v => this.state[p] = v }); }
    save() { this.stack.push({ ...this.state, transform: [...this.state.transform] }); }
    restore() { this.state = this.stack.pop() || this.state; }
    translate(x, y) { this.state.transform = matrix(this.state.transform, [1, 0, 0, 1, x, y]); }
    scale(x, y) { this.state.transform = matrix(this.state.transform, [x, 0, 0, y, 0, 0]); }
    rotate(a) { this.state.transform = matrix(this.state.transform, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); }
    setTransform(...m) { this.state.transform = m; }
    beginPath() { this.path = ''; }
    moveTo(x, y) { this.path += `M${x},${y} `; }
    lineTo(x, y) { this.path += `L${x},${y} `; }
    closePath() { this.path += 'Z '; }
    bezierCurveTo(...p) { this.path += 'C' + p.join(',') + ' '; }
    roundRect(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); this.path += `M${x + r},${y}h${w - 2 * r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${-w + 2 * r}a${r},${r} 0 0 1 ${-r},${-r}v${-h + 2 * r}a${r},${r} 0 0 1 ${r},${-r}Z `; }
    ellipse(x, y, rx, ry, rotation, start, end) { const co = Math.cos(rotation), si = Math.sin(rotation), f = a => [x + co * rx * Math.cos(a) - si * ry * Math.sin(a), y + si * rx * Math.cos(a) + co * ry * Math.sin(a)]; const a = f(start), b = f(start + Math.PI), z = f(end); this.moveTo(...a); if (end - start >= 6.28) {
        this.path += `A${rx},${ry} ${rotation * 180 / Math.PI} 0 1 ${b[0]},${b[1]} A${rx},${ry} ${rotation * 180 / Math.PI} 0 1 ${a[0]},${a[1]} `;
    }
    else
        this.path += `A${rx},${ry} ${rotation * 180 / Math.PI} ${end - start > Math.PI ? 1 : 0} 1 ${z[0]},${z[1]} `; }
    arc(x, y, r, a, b) { const px = x + r * Math.cos(a), py = y + r * Math.sin(a); if (this.path)
        this.lineTo(px, py);
    else
        this.moveTo(px, py); if (b - a >= 6.28) {
        this.path += `A${r},${r} 0 1 1 ${x - r * Math.cos(a)},${y - r * Math.sin(a)} A${r},${r} 0 1 1 ${px},${py} `;
    }
    else
        this.path += `A${r},${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${x + r * Math.cos(b)},${y + r * Math.sin(b)} `; }
    paint(v) { return typeof v === 'object' ? `url(#${v.id})` : esc(v || '#000'); }
    attr() { const s = this.state; return `transform="matrix(${s.transform.join(' ')})" opacity="${s.globalAlpha}"${s.clip ? ` clip-path="url(#${s.clip})"` : ''}`; }
    fill() { this.nodes.push(`<path d="${this.path}" fill="${this.paint(this.fillStyle)}" ${this.attr()}/>`); }
    stroke() { this.nodes.push(`<path d="${this.path}" fill="none" stroke="${this.paint(this.strokeStyle)}" stroke-width="${this.lineWidth}" stroke-linecap="${this.lineCap}" stroke-linejoin="${this.lineJoin}" ${this.attr()}/>`); }
    fillRect(x, y, w, h) { this.nodes.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${this.paint(this.fillStyle)}" ${this.attr()}/>`); }
    clearRect() { this.nodes = []; this.defs = []; }
    createLinearGradient(x1, y1, x2, y2) { return this.gradient('linearGradient', { x1, y1, x2, y2 }); }
    createRadialGradient(x, y, r, cx, cy, radius) { return this.gradient('radialGradient', { cx, cy, r: radius, fx: x, fy: y }); }
    gradient(type, attrs) { const id = 'g' + this.defs.length, stops = []; const a = Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' '), g = { id, addColorStop: (offset, color) => stops.push(`<stop offset="${offset}" stop-color="${color}"/>`) }; this.defs.push({ toString: () => `<${type} id="${id}" gradientUnits="userSpaceOnUse" ${a}>${stops.join('')}</${type}>` }); return g; }
    clip() { const id = 'c' + this.defs.length; this.defs.push(`<clipPath id="${id}"><path d="${this.path}"/></clipPath>`); this.state.clip = id; }
    text(text, x, y, stroke) { const m = this.font.match(/(\d+)px/), size = m ? m[1] : 10, anchor = { left: 'start', center: 'middle', right: 'end' }[this.textAlign] || 'start'; this.nodes.push(`<text x="${x}" y="${y}" font-family="DejaVu Sans,sans-serif" font-size="${size}" font-weight="900" text-anchor="${anchor}" ${stroke ? `fill="none" stroke="${this.paint(this.strokeStyle)}" stroke-width="${this.lineWidth}" stroke-linejoin="round"` : `fill="${this.paint(this.fillStyle)}"`} ${this.attr()}>${esc(text)}</text>`); }
    fillText(t, x, y) { this.text(t, x, y, false); }
    strokeText(t, x, y) { this.text(t, x, y, true); }
    svg() { return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720"><defs>${this.defs.join('')}</defs>${this.nodes.join('')}</svg>`; }
}
const root = new URL('../', import.meta.url), context = new SourceCanvas(), { game } = loadGame(context);
const records = [];
for (const shot of ['title', 'play1', 'play2', 'end']) {
    const state = game.stageShot(shot);
    const svg = '/tmp/gobbleston-' + shot + '.svg';
    fs.writeFileSync(svg, context.svg());
    const name = ({ title: '1-title', play1: '2-play1', play2: '3-play2', end: '4-end' })[shot];
    const out = fileURLToPath(new URL('screenshots/' + name + '.jpg', root));
    const result = spawnSync('python3', [fileURLToPath(new URL('rasterize.py', import.meta.url)), svg, out], { encoding: 'utf8' });
    if (result.status !== 0)
        throw new Error(result.stderr);
    records.push({ name: name + '.jpg', state, ...JSON.parse(result.stdout) });
}
console.log(JSON.stringify(records, null, 2));
fs.writeFileSync(new URL('source-render-report.json', root), JSON.stringify({ method: 'Real drawing code → Canvas-command SVG recorder → librsvg/Cairo. Browser launch blocked by sandbox. These are source renders, not Chromium captures.', images: records }, null, 2) + '\n');
