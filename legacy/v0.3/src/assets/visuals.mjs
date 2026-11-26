// Original vector artwork for Continuum. No network resources or executable SVG.
let sequence = 0;
const id = (name) => `continuum-${name}-${++sequence}`;
const escapeText = (value, limit = 64) => String(value ?? '').slice(0, limit).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const color = (value, fallback = '#477a63') => /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(String(value ?? '')) ? String(value) : fallback;
const number = (value, fallback, min, max) => Number.isFinite(Number(value)) ? Math.min(max, Math.max(min, Number(value))) : fallback;
const svg = (width, height, label, body, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeText(label)}" ${attrs}><title>${escapeText(label)}</title>${body}</svg>`;
const PI = Math.PI;
const fmt = (n) => n.toFixed(2);

export function logoSvg(size = 28) {
  const s = number(size, 28, 12, 200);
  return svg(48, 48, 'Continuum', `<g fill="none" stroke="currentColor" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"><path d="M8.8 28.9C3.8 23.9 3.8 15.8 8.8 10.8s13.1-5 18.1 0l12.3 12.3c5 5 5 13.1 0 18.1s-13.1 5-18.1 0L8.8 28.9Z" transform="translate(0 -2)"/><path d="M14.7 29.6c-3.5-3.5-3.5-9.2 0-12.7s9.2-3.5 12.7 0l5.9 5.9c3.5 3.5 3.5 9.2 0 12.7s-9.2 3.5-12.7 0l-5.9-5.9Z" transform="translate(0 -2)"/><path d="m12.3 14.4 22.5 22.5"/></g>`, `width="${s}" height="${s}"`);
}

// A shaded, projected Möbius surface. Faces are sorted back-to-front.
// It is computed once when the illustration is requested, not animated per frame.
function ribbon({ cx, cy, radius = 150, width = 46, scale = 1, angle = -0.35, material = [173, 82, 53], segments = 112, strips = 5 }) {
  const rotate = ([x, y, z]) => {
    const tilt = 0.79;
    const y1 = y * Math.cos(tilt) - z * Math.sin(tilt);
    const z1 = y * Math.sin(tilt) + z * Math.cos(tilt);
    const x1 = x * Math.cos(0.33) + z1 * Math.sin(0.33);
    const z2 = -x * Math.sin(0.33) + z1 * Math.cos(0.33);
    return [x1 * Math.cos(angle) - y1 * Math.sin(angle), x1 * Math.sin(angle) + y1 * Math.cos(angle), z2];
  };
  const point = (u, v) => rotate([(radius + v * Math.cos(u / 2)) * Math.cos(u), (radius + v * Math.cos(u / 2)) * Math.sin(u), v * Math.sin(u / 2)]);
  const project = ([x, y, z]) => {
    const perspective = 1000 / (1000 - z);
    return `${fmt(cx + x * scale * perspective)},${fmt(cy + y * scale * perspective)}`;
  };
  const faces = [];
  for (let i = 0; i < segments; i++) {
    const u0 = i / segments * PI * 2;
    const u1 = (i + 1) / segments * PI * 2;
    for (let j = 0; j < strips; j++) {
      const v0 = -width + 2 * width * j / strips;
      const v1 = -width + 2 * width * (j + 1) / strips;
      const points = [point(u0, v0), point(u1, v0), point(u1, v1), point(u0, v1)];
      const a = points[1].map((n, k) => n - points[0][k]);
      const b = points[3].map((n, k) => n - points[0][k]);
      const normal = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const length = Math.hypot(...normal) || 1;
      const illumination = Math.abs((-0.48 * normal[0] - 0.57 * normal[1] + 0.67 * normal[2]) / length);
      const light = 0.64 + illumination * 0.46;
      const edge = j === 0 || j === strips - 1 ? 0.96 : 1;
      const rgb = material.map((n) => Math.round(Math.min(245, n * light * edge + 14 * illumination)));
      const fill = `rgb(${rgb.join(',')})`;
      faces.push({ z: points.reduce((s, p) => s + p[2], 0) / 4, body: `<polygon points="${points.map(project).join(' ')}" fill="${fill}" stroke="${fill}" stroke-width=".65" stroke-linejoin="round"/>` });
    }
  }
  return faces.sort((a, b) => a.z - b.z).map((face) => face.body).join('');
}

export function heroSvg() {
  const p = id('hero');
  return svg(1200, 820, '一条没有终点的连续曲面', `
    <defs>
      <linearGradient id="${p}-paper" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#eeeae1"/><stop offset="1" stop-color="#dcded4"/></linearGradient>
      <linearGradient id="${p}-plane" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f5f2e9"/><stop offset="1" stop-color="#e7e4d9"/></linearGradient>
      <filter id="${p}-shadow" x="-60%" y="-180%" width="220%" height="460%"><feGaussianBlur stdDeviation="22"/></filter>
    </defs>
    <rect width="1200" height="820" fill="url(#${p}-paper)"/>
    <path d="M0 602 1200 430V820H0Z" fill="url(#${p}-plane)"/>
    <path d="M0 602 1200 430" stroke="#fff" stroke-opacity=".4"/>
    <ellipse cx="626" cy="642" rx="255" ry="38" fill="#4e5244" opacity=".22" filter="url(#${p}-shadow)" transform="rotate(-8 626 642)"/>
    ${ribbon({ cx: 610, cy: 390, radius: 177, width: 71, scale: 1.62, angle: -0.41, material: [88, 114, 91], segments: 144, strips: 7 })}
  `);
}

export function articleSvg(index = 0) {
  const p = id('article');
  const which = ((Math.trunc(number(index, 0, -1000, 1000)) % 8) + 8) % 8;
  const paper = ['#e6e6db', '#e9d3c0', '#d6ddd3', '#e1dfd9', '#d7e0e1', '#e5dfd3', '#ddd6c6', '#d2d9ce'][which];
  let art = '';
  if (which === 0) {
    art = Array.from({ length: 28 }, (_, i) => `<path d="M${-150 + i * 15} 390C${60 + i * 6} ${30 + i * 2} ${370 + i * 5} ${480 - i * 4} ${635 + i * 9} 20" stroke="${i % 7 === 0 ? '#b66645' : '#526b56'}" stroke-width="${i % 7 === 0 ? 3 : 1.3}" opacity="${.4 + (i % 4) * .14}"/>`).join('');
  } else if (which === 1) {
    art = `<g transform="translate(320 210) rotate(-24)">${Array.from({ length: 15 }, (_, i) => `<rect x="${-178 + i * 9}" y="${-126 + i * 6}" width="${356 - i * 18}" height="${252 - i * 12}" rx="${80 - i * 4}" stroke="${i < 8 ? '#9a4b34' : '#f5ede0'}" stroke-width="${i === 7 ? 7 : 2}"/>`).join('')}</g>`;
  } else if (which === 2) {
    art = `<ellipse cx="342" cy="339" rx="143" ry="17" fill="#6d7c68" opacity=".13"/>${ribbon({ cx: 326, cy: 199, radius: 113, width: 40, scale: 1.2, material: [109, 125, 97], segments: 76, strips: 4 })}`;
  } else if (which === 3) {
    art = `<path d="m106 301 209-217 212 92-204 192Z" fill="#cbc8bd"/><path d="m113 261 207-177 6 201-118 87Z" fill="#f8f5ea"/><path d="m320 84 100 119-94 82Z" fill="#888f7e"/><path d="m420 203 107-27-204 192 3-83Z" fill="#abb3a1"/><path d="m113 261 95 111 118-87Z" fill="#dedbce"/><path d="m320 84 6 201" stroke="#fff" stroke-opacity=".8"/>`;
  } else if (which === 4) {
    art = Array.from({ length: 19 }, (_, i) => { const x = 90 + i * 26; const h = 44 + 150 * Math.sin(i / 18 * PI) + 25 * Math.cos(i * .66); return `<path d="M${x} 332v-${fmt(h)}" stroke="${i === 12 ? '#bf6b4c' : '#385d61'}" stroke-width="14" stroke-linecap="round" opacity="${.25 + i * .037}"/>`; }).join('');
    art += `<path d="M72 353H590" stroke="#7c9795" stroke-opacity=".38"/>`;
  } else if (which === 5) {
    art = `<defs><clipPath id="${p}-circle"><circle cx="380" cy="210" r="132"/></clipPath></defs><circle cx="260" cy="210" r="132" fill="#2d3f35"/><circle cx="380" cy="210" r="132" fill="none" stroke="#2d3f35" stroke-width="2"/><g clip-path="url(#${p}-circle)">${Array.from({ length: 30 }, (_, i) => `<path d="M${190 + i * 8} 67v288" stroke="#faf5e8" stroke-width="3"/>`).join('')}</g><circle cx="380" cy="210" r="92" fill="none" stroke="#af6c4b" stroke-width="1.5"/>`;
  } else if (which === 6) {
    art = Array.from({ length: 24 }, (_, i) => `<ellipse cx="${320 + Math.sin(i * .2) * 35}" cy="${205 + Math.cos(i * .16) * 13}" rx="${36 + i * 10}" ry="${15 + i * 6}" transform="rotate(-27 320 210)" stroke="${i === 10 ? '#b05b3b' : '#5c6c54'}" stroke-width="${i === 10 ? 4 : 1.3}" opacity=".8"/>`).join('');
  } else {
    art = `<g transform="translate(320 210) rotate(-24)">${[-126, -42, 42, 126].map((x, i) => `<rect x="${x - 25}" y="-170" width="50" height="340" rx="25" fill="${['#63745f', '#84927b', '#a5ae96', '#bdc3ae'][i]}"/>`).join('')}${[-98, 0, 98].map((y, i) => `<path d="M-212 ${y}C-140 ${y - 29} -120 ${y + 29} -42 ${y}S70 ${y - 29} 126 ${y}S181 ${y + 13} 212 ${y}" fill="none" stroke="${['#e9e7da', '#cf9a71', '#e9e7da'][i]}" stroke-width="31" stroke-linecap="round"/>`).join('')}</g>`;
  }
  return svg(640, 420, ['连续上下文', '持久身份', '连续曲面', '推理的结构', '能力评估', '共同视野', '记忆的轮廓', '自主交互'][which], `<rect width="640" height="420" fill="${paper}"/><g fill="none">${art}</g>`);
}

function animalArt(kind, ink, vehicle) {
  const cream = '#fff7e6';
  const pedal = vehicle === 'scooter' ? [369, 407] : [390, 383];
  const otherPedal = vehicle === 'scooter' ? [425, 407] : [421, 395];
  const legs = (tone = '#d3914a', line = 9) => `<g fill="none" stroke="${tone}" stroke-width="${line}" stroke-linecap="round" stroke-linejoin="round"><path d="M344 280 353 322 ${pedal[0]} ${pedal[1]}h15"/><path d="M377 279 404 319 ${otherPedal[0]} ${otherPedal[1]}h15"/></g>`;
  const reach = (tone, width = 13) => `<path d="M389 239Q432 255 490 270" fill="none" stroke="${tone}" stroke-width="${width}" stroke-linecap="round"/>`;
  if (kind === 'pelican') return `${legs()}<path d="M308 247 280 252 309 268" fill="#d1d5cb"/><ellipse cx="354" cy="246" rx="62" ry="47" transform="rotate(-12 354 246)" fill="${cream}" stroke="${ink}" stroke-width="2.5"/><path d="M307 247q22-40 66-17-13 51-60 33" fill="#c9d0c6"/><path d="M374 235c17-14 1-43 14-63 10-15 30-12 31 3" fill="none" stroke="${cream}" stroke-width="29" stroke-linecap="round"/><circle cx="405" cy="171" r="26" fill="${cream}" stroke="${ink}" stroke-width="2.5"/><path d="m426 171 103 13-101 13Z" fill="#d9a04f" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="M428 180q55 38 85 7l-84 10Z" fill="#e7b268"/><path d="m429 180 90 5" stroke="#a76c32" stroke-width="1.5"/><circle cx="412" cy="165" r="4.5" fill="${ink}"/><circle cx="413" cy="164" r="1.3" fill="#fff"/>${reach('#d4d9ce', 13)}`;
  if (kind === 'cat') return `<path d="M311 263c-56 7-39-69-68-49" fill="none" stroke="#c18b65" stroke-width="19" stroke-linecap="round"/>${legs('#c18b65', 13)}<ellipse cx="351" cy="245" rx="53" ry="49" transform="rotate(-12 351 245)" fill="#d4a17b"/><path d="M378 226c-3-12 1-24 12-33" fill="none" stroke="#d4a17b" stroke-width="28" stroke-linecap="round"/><path d="m376 163 3-33 26 20 29-17 5 37" fill="#d4a17b" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/><path d="m382 152 1-12 12 13m24 2 10-12 3 15" fill="#b87565"/><ellipse cx="407" cy="176" rx="33" ry="30" fill="#d4a17b"/><path d="M385 181q22 29 43 0" fill="${cream}"/><path d="m405 178 7 1-4 5Z" fill="#855849"/><path d="m397 188-22-4m23 9-20 1m37-5 22-4m-21 9 19 1" fill="none" stroke="${ink}" stroke-width="1.5"/><path d="M390 167v3m33-3v3" stroke="${ink}" stroke-width="4" stroke-linecap="round"/><path d="m342 205 5 15m12-18 1 14m14-10-3 11" stroke="#b37a56" stroke-width="6" stroke-linecap="round"/>${reach('#d4a17b', 14)}`;
  if (kind === 'duck') return `${legs('#d18842')}<path d="m307 246-33-17 15 32 26 11" fill="#dfb95c"/><ellipse cx="352" cy="247" rx="59" ry="46" fill="#edcf76" stroke="${ink}" stroke-width="2.5"/><path d="M380 227q4-17 13-30" fill="none" stroke="#edcf76" stroke-width="31" stroke-linecap="round"/><circle cx="407" cy="178" r="31" fill="#edcf76" stroke="${ink}" stroke-width="2.5"/><path d="M433 176q48-7 48 8t-48 7" fill="#d78b3a" stroke="${ink}" stroke-width="2.3"/><circle cx="417" cy="171" r="4.5" fill="${ink}"/><path d="M314 241q22-22 50-8-4 37-36 29" fill="#d5b25e"/>${reach('#dfbc64', 13)}`;
  if (kind === 'rabbit') return `<circle cx="303" cy="255" r="18" fill="${cream}"/>${legs('#d5d5c9', 13)}<ellipse cx="351" cy="246" rx="53" ry="49" fill="${cream}" stroke="${ink}" stroke-width="2.5"/><path d="M379 226q5-18 16-26" stroke="${cream}" stroke-width="31" stroke-linecap="round"/><ellipse cx="395" cy="131" rx="12" ry="47" transform="rotate(-12 395 131)" fill="${cream}" stroke="${ink}" stroke-width="2.5"/><ellipse cx="418" cy="131" rx="12" ry="47" transform="rotate(11 418 131)" fill="${cream}" stroke="${ink}" stroke-width="2.5"/><ellipse cx="395" cy="128" rx="4" ry="32" transform="rotate(-12 395 128)" fill="#d9aaa1"/><ellipse cx="418" cy="128" rx="4" ry="32" transform="rotate(11 418 128)" fill="#d9aaa1"/><ellipse cx="408" cy="184" rx="33" ry="29" fill="${cream}"/><circle cx="418" cy="176" r="4" fill="${ink}"/><path d="m434 185 7 2-6 6" fill="#c58e86"/><path d="m427 194 14 3m-15-8 17-1" stroke="${ink}" stroke-width="1.3"/>${reach('#e3e4d7', 14)}`;
  if (kind === 'dog') return `<path d="M311 260q-46-8-41-48" fill="none" stroke="#a97a52" stroke-width="18" stroke-linecap="round"/>${legs('#b1855c', 14)}<ellipse cx="351" cy="246" rx="52" ry="48" fill="#c59664"/><path d="M377 225q11-13 16-29" stroke="#c59664" stroke-width="31" stroke-linecap="round"/><ellipse cx="407" cy="179" rx="32" ry="32" fill="#c59664"/><path d="M384 155c-25-13-29 51-10 55 14 2 19-42 10-55Z" fill="#805b40"/><ellipse cx="432" cy="190" rx="23" ry="17" fill="#ebd4ac"/><ellipse cx="448" cy="184" rx="7" ry="5" fill="${ink}"/><circle cx="416" cy="170" r="4.3" fill="${ink}"/><path d="M438 198q-8 6-14 0" stroke="${ink}" stroke-width="2" fill="none"/><path d="m386 210 28-4" stroke="#56735b" stroke-width="8"/>${reach('#c59664', 14)}`;
  return `${legs('#d99b4e', 10)}<path d="M304 268c-3-37 16-72 48-72s56 38 47 73c-9 35-86 36-95-1Z" fill="#2a3940"/><ellipse cx="359" cy="253" rx="31" ry="40" fill="${cream}"/><path d="M375 225c3-19 4-24 7-37" stroke="#2a3940" stroke-width="31" stroke-linecap="round"/><circle cx="407" cy="178" r="31" fill="#2a3940"/><path d="M407 169c13-16 31 5 26 19-5 19-31 21-37 2-3-11 3-18 11-21Z" fill="${cream}"/><circle cx="420" cy="174" r="4" fill="${ink}"/><path d="m432 182 28 9-29 7" fill="#d99b4e"/><path d="M383 234q63 7 107 36-59 3-90-9Z" fill="#2a3940"/>`;
}

export function sceneSvg(params = {}) {
  const p = id('scene');
  const animal = ['pelican', 'cat', 'duck', 'rabbit', 'dog', 'penguin'].includes(params.animal) ? params.animal : 'pelican';
  const vehicle = ['bicycle', 'scooter', 'car'].includes(params.vehicle) ? params.vehicle : 'bicycle';
  const paint = color(params.color);
  const night = params.night === true;
  const basket = params.basket === true;
  const animated = params.animated === true;
  const ink = '#2f3d35';
  const labels = { pelican: '鹈鹕', cat: '猫', duck: '鸭子', rabbit: '兔子', dog: '小狗', penguin: '企鹅', bicycle: '自行车', scooter: '滑板车', car: '汽车' };
  const wheel = (x, y, r) => `<g><circle cx="${x}" cy="${y}" r="${r}" fill="${night ? '#34444b' : '#e9e4d6'}" stroke="${ink}" stroke-width="9"/><circle cx="${x}" cy="${y}" r="${r - 7}" fill="none" stroke="#f4efe3" stroke-width="3"/><g class="${p}-wheel" style="transform-origin:${x}px ${y}px">${Array.from({ length: 10 }, (_, i) => { const a = i * PI / 5; return `<path d="M${x} ${y}l${fmt(Math.cos(a) * (r - 11))} ${fmt(Math.sin(a) * (r - 11))}" stroke="${night ? '#a7b0a7' : '#a6afa0'}" stroke-width="1.6"/>`; }).join('')}</g><circle cx="${x}" cy="${y}" r="7" fill="${ink}"/></g>`;
  const background=color(params.backgroundColor,night?'#1c303c':'#f2eee3');
  const sky = night
    ? `<rect width="800" height="520" fill="#1c303c"/><circle cx="650" cy="108" r="37" fill="#e8e7cc"/><circle cx="667" cy="96" r="35" fill="#1c303c"/>${[[103, 92], [221, 138], [338, 67], [565, 60], [712, 197], [597, 197], [127, 229], [486, 93]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 2.5 : 1.5}" fill="#e1e5d3" opacity=".8"/>`).join('')}<path d="M0 368q201-52 396-4t404-13v169H0Z" fill="#344649"/>`
    : `<rect width="800" height="520" fill="#f2eee3"/><circle cx="648" cy="112" r="43" fill="#dfb36a"/><path d="M113 127h96m-55-13h73m346 80h63" stroke="#d3dbcf" stroke-width="12" stroke-linecap="round"/><path d="M0 368q201-52 396-4t404-13v169H0Z" fill="#e2e5d7"/>`;
  let machine = '';
  let foreground = '';
  if (vehicle === 'bicycle') {
    machine = `${wheel(259, 390, 71)}${wheel(541, 390, 71)}<g fill="none" stroke="${paint}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"><path d="m259 390 87-102 44 102H259l216-91-85 91m-44-102 129 11 66 91m-66-91 24-29"/></g><path d="m345 290-6-22m-22 0h45m133 5 20-22 39 7" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/><circle cx="390" cy="390" r="19" fill="#e6e3d4" stroke="${ink}" stroke-width="4"/><path d="m378 376 26 28m-35-28h15m13 29h17" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`;
    if (basket) foreground += `<path d="m531 270 63 8-8 47-47-6Z" fill="#c99d69" stroke="#8d6e4b" stroke-width="3"/><path d="m536 285 54 7m-53 6 51 8m-51 5 49 7m-34-45-3 48m19-45-3 47" stroke="#a68051" stroke-width="2"/>`;
  } else if (vehicle === 'scooter') {
    machine = `${wheel(278, 420, 39)}${wheel(537, 420, 39)}<path d="M278 414h180q24 0 37-34l41-120" fill="none" stroke="${paint}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="m536 421-38-196m-27 0h68" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/><path d="M313 406h122" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`;
    if (basket) foreground += `<path d="m512 246 53 8-8 43-41-5Z" fill="#c99d69" stroke="#8d6e4b" stroke-width="3"/><path d="m516 261 45 6m-43 6 41 6m-39 5 37 6m-24-39-3 43m16-40-3 41" stroke="#a68051" stroke-width="2"/>`;
  } else {
    machine = `<path d="m247 337 57-83q10-15 32-15h103q22 0 39 21l57 77" fill="${paint}" stroke="${ink}" stroke-width="4"/><path d="m282 334 45-73h113q15 0 24 14l42 59Z" fill="${night ? '#738b88' : '#d5dfd5'}"/><path d="M397 260v77" stroke="${ink}" stroke-width="5"/>`;
    foreground = `<path d="M225 332h321q37 0 40 37l6 46H211v-56q0-27 14-27Z" fill="${paint}" stroke="${ink}" stroke-width="4"/><path d="M394 343v60m-92-60v60m17-48h18m75 0h18" stroke="${ink}" stroke-width="3" stroke-linecap="round"/><path d="M213 379h22m329-15h19" stroke="#f3dd9a" stroke-width="11" stroke-linecap="round"/>${wheel(285, 414, 43)}${wheel(516, 414, 43)}<path d="M203 403h27m345 0h26" stroke="#ccd2c6" stroke-width="9" stroke-linecap="round"/>`;
    if (basket) foreground += `<path d="M332 231v-22h90v22" fill="#c99d69" stroke="#8d6e4b" stroke-width="3"/><path d="M349 210v20m18-20v20m18-20v20m18-20v20" stroke="#a68051" stroke-width="2"/>`;
  }
  const person = animalArt(animal, ink, vehicle);
  return svg(800, 520, `${labels[animal]}骑${labels[vehicle]}${night ? '，夜晚' : ''}`, `
    <defs><clipPath id="${p}-driver"><rect width="800" height="335"/></clipPath></defs>
    ${animated ? `<style>@keyframes ${p}-turn{to{transform:rotate(360deg)}}@keyframes ${p}-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}.${p}-wheel{animation:${p}-turn ${1.8/(arguments[0].speed||1)}s linear infinite}.${p}-rider{animation:${p}-float ${1.2/(arguments[0].speed||1)}s ease-in-out infinite}@media(prefers-reduced-motion:reduce){.${p}-wheel,.${p}-rider{animation:none}}</style>` : ''}
    ${sky.replaceAll(night?'#1c303c':'#f2eee3',background)}<ellipse cx="404" cy="462" rx="245" ry="13" fill="${night ? '#111f28' : '#83947c'}" opacity=".18"/>
    <path d="M106 461h589" stroke="${night ? '#658078' : '#aab79c'}" stroke-width="2"/>
    <path d="m88 428 38-6m-15 22 33-5m530-9 32-6" stroke="${night ? '#60776c' : '#bac5ac'}" stroke-width="3" stroke-linecap="round"/>
    ${machine}<g class="${p}-rider" ${vehicle === 'car' ? `clip-path="url(#${p}-driver)"` : ''}>${vehicle === 'car' ? `<g transform="translate(0 64)">${person}</g>` : person}</g>${foreground}
    <path d="M694 457v-35m0 17q-15-13-18-4m18-1q13-17 19-8" fill="none" stroke="${night ? '#6b8974' : '#8da17d'}" stroke-width="4" stroke-linecap="round"/>
  `);
}

export function badgeSvg(params = {}) {
  const paint = color(params.color);
  const title = escapeText(params.title || 'CONTINUUM', 30);
  const subtitle = escapeText(params.subtitle || '创造，持续发生', 40);
  const textSize = String(params.title || 'CONTINUUM').length > 18 ? 24 : String(params.title || 'CONTINUUM').length > 12 ? 30 : 38;
  return svg(800, 520, `徽章：${String(params.title || 'CONTINUUM').slice(0, 30)}`, `
    <rect width="800" height="520" fill="#f2eee4"/>
    <g transform="translate(400 246)">${Array.from({ length: 24 }, (_, i) => `<path d="M0-174 11-155-11-155Z" fill="${paint}" transform="rotate(${i * 15})"/>`).join('')}</g>
    <circle cx="400" cy="246" r="153" fill="${paint}"/><circle cx="400" cy="246" r="139" fill="none" stroke="#f8f3e6" stroke-width="1.5" opacity=".8"/>
    <path d="M363 183c-10-10-10-27 0-37s27-10 37 0l37 37c10 10 10 27 0 37s-27 10-37 0l-37-37Z" fill="none" stroke="#f8f3e6" stroke-width="5"/><path d="m369 151 64 64" stroke="#f8f3e6" stroke-width="3"/>
    <path d="m228 259-19 44 31 43 36-4v-83m296 0 19 44-31 43-36-4v-83" fill="${paint}"/>
    <path d="M238 251h324v83H238Z" fill="#f6f0e2" stroke="${paint}" stroke-width="3"/>
    <text x="400" y="304" text-anchor="middle" fill="${paint}" font-size="${textSize}" font-weight="600" font-family="Arial,'Microsoft YaHei',sans-serif" letter-spacing="1">${title}</text>
    <text x="400" y="371" text-anchor="middle" fill="#f8f3e6" font-size="17" font-family="Arial,'Microsoft YaHei',sans-serif">${subtitle}</text>
  `);
}

export function iconsSvg(params = {}) {
  const paint = color(params.color);
  const paths = [
    '<path d="m-22 0 22-20L22 0v23H7V8H-7v15h-15Z"/>',
    '<path d="M-24-20h48v34H-4l-15 12V14h-5Z"/><path d="M-13-7h26M-13 2H5"/>',
    '<rect x="-21" y="-21" width="42" height="42" rx="8"/><path d="m-11 0 8 9L14-11"/>',
    '<circle r="14"/><path d="M0-27v-5M0 27v5M27 0h5M-27 0h-5M19-19l4-4M-19 19l-4 4M19 19l4 4M-19-19l-4-4"/>',
    '<circle cx="-4" cy="-4" r="19"/><path d="m10 10 17 17"/>',
  ];
  return svg(800, 400, '五枚统一线条图标', `<rect width="800" height="400" fill="#f3f0e8"/>${paths.map((path, i) => `<g transform="translate(${120 + i * 140} 191)"><rect x="-57" y="-71" width="114" height="142" rx="28" fill="#fffdf6" stroke="#d9dfd1" stroke-width="1.5"/><g fill="none" stroke="${paint}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${path}</g><path d="M-13 49h26" stroke="${paint}" stroke-width="2" opacity=".35" stroke-linecap="round"/></g>`).join('')}`);
}

export function patternSvg(params = {}) {
  const p = id('pattern');
  const paint = color(params.color);
  const density = Math.round(number(params.density, 5, 2, 12));
  const unit = 800 / density;
  const sw = unit * .095;
  return svg(800, 520, '连续弧线重复纹样', `
    <defs><pattern id="${p}-tile" width="${unit * 2}" height="${unit * 2}" patternUnits="userSpaceOnUse"><rect width="${unit * 2}" height="${unit * 2}" fill="#f0ebde"/>
      ${[0, 1, 2, 3].map((i) => `<g transform="translate(${i % 2 * unit} ${Math.floor(i / 2) * unit}) rotate(${i % 2 === Math.floor(i / 2) ? 0 : 180} ${unit / 2} ${unit / 2})" fill="none" stroke="${paint}" stroke-width="${sw}"><path d="M0 ${unit * .2}A${unit * .2} ${unit * .2} 0 0 0 ${unit * .2} 0"/><path d="M0 ${unit * .5}A${unit * .5} ${unit * .5} 0 0 0 ${unit * .5} 0"/><path d="M0 ${unit * .8}A${unit * .8} ${unit * .8} 0 0 0 ${unit * .8} 0"/><path d="M${unit * .2} ${unit}A${unit * .8} ${unit * .8} 0 0 1 ${unit} ${unit * .2}"/><path d="M${unit * .5} ${unit}A${unit * .5} ${unit * .5} 0 0 1 ${unit} ${unit * .5}"/><path d="M${unit * .8} ${unit}A${unit * .2} ${unit * .2} 0 0 1 ${unit} ${unit * .8}"/></g>`).join('')}
    </pattern></defs><rect width="800" height="520" fill="url(#${p}-tile)"/>
  `);
}

export function orbitSvg(params = {}) {
  const p = id('orbit');
  const paint = color(params.color);
  const animated = params.animated !== false;
  const night = params.night === true;
  const speed = number(params.speed, 1, .25, 4);
  const rings = [58, 99, 144, 190, 232];
  return svg(800, 520, '连续运行的轨道系统', `
    ${animated ? `<style>@keyframes ${p}-revolve{to{transform:rotate(360deg)}}.${p}-planet{transform-origin:400px 260px;animation:${p}-revolve var(--period) linear infinite}@media(prefers-reduced-motion:reduce){.${p}-planet{animation:none}}</style>` : ''}
    <rect width="800" height="520" fill="${night ? '#1d2d31' : '#efede2'}"/>
    <path d="M58 260h684M400 18v484" stroke="${night ? '#879d94' : '#758773'}" stroke-width="1" opacity=".12"/>
    ${rings.map((r, i) => `<circle cx="400" cy="260" r="${r}" fill="none" stroke="${night ? '#c4d3bb' : paint}" stroke-width="${i === 2 ? 1.7 : 1}" opacity="${i === 2 ? .42 : .23}"/>`).join('')}
    <circle cx="400" cy="260" r="26" fill="#cd8a4e"/><circle cx="392" cy="252" r="6" fill="#e1b77a" opacity=".8"/>
    ${rings.map((r, i) => { const angle = .5 + i * 1.7; const x = 400 + Math.cos(angle) * r; const y = 260 + Math.sin(angle) * r; const radius = [7, 11, 13, 18, 10][i]; return `<g class="${p}-planet" style="--period:${(9 + i * 7) / speed}s"><circle cx="${fmt(x)}" cy="${fmt(y)}" r="${radius}" fill="${['#ae8d6c', paint, '#cfb47f', '#6c8170', '#bc7958'][i]}"/>${i === 3 ? `<ellipse cx="${fmt(x)}" cy="${fmt(y)}" rx="30" ry="8" transform="rotate(-25 ${fmt(x)} ${fmt(y)})" fill="none" stroke="${night ? '#a9b4a0' : '#82917c'}" stroke-width="3"/>` : ''}</g>`; }).join('')}
  `);
}
