// node tools/mapa-telmo.ts — carta imprimível traçada sobre os eixos de circulação.
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import type { V2 } from '../src/core/math.ts';
import { coastline, RUNWAY, X0, Z0, SIZE } from '../src/world/map.ts';
import { BAIRROS_NOVOS, LAGOA, viaNova } from '../src/world/telmo.ts';
import { RoadNet } from '../src/world/roads.ts';

const net = new RoadNet(), costa = coastline();
const path = (p: V2[]) => 'M' + p.map(([x, z]) => Math.round(x) + ',' + Math.round(z)).join(' ');
const vias = (tipo: string, cor: string, w: number, dash = '') =>
  '<path d="' + net.edges.filter(e => tipo === 'antiga' ? !viaNova(e.name) : tipo === 'nova' ? viaNova(e.name) : e.cls === tipo)
    .map(e => path(e.p)).join('') + '" fill="none" stroke="' + cor + '" stroke-width="' + w + '" ' + dash + '/>';
const km = (rod = false) => (net.edges.reduce((s, e) => s + (!rod || e.cls === 'rod' ? e.len : 0), 0) / 1000).toFixed(1).replace('.', ',');
const bairros = BAIRROS_NOVOS.map(b => {
  const w = 46 + b.nome.length * 43;
  return `<g transform="translate(${b.x} ${b.z})"><rect x="${-w/2}" y="-56" width="${w}" height="110" rx="20" fill="#113b38"/><text y="24" fill="#fffbe8" font-size="76" font-weight="bold">${b.nome}</text></g>`;
}).join('');
const rotulos = [[370, 5, 'Centro Novo'], [790, 275, 'Orla Dourada'], [-370, -200, 'Candeia'], [315, -866, 'Aeroporto'], [150, 537, 'Porto'], [-917, 856, 'Farol'], [640, 963, 'Ilha do Forte']]
  .map(([x,z,n]) => `<text x="${x}" y="${z}" stroke="#153e46" stroke-width="23" paint-order="stroke" fill="white" font-size="66" font-weight="bold">${n}</text>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X0} ${Z0} ${SIZE} ${SIZE}" width="2250" height="2250" font-family="Arial, sans-serif" text-anchor="middle" stroke-linejoin="round" stroke-linecap="round">
<rect x="${X0}" y="${Z0}" width="${SIZE}" height="${SIZE}" fill="#123949"/>
<path d="${path(costa.main)}Z${path(costa.isle)}Z" fill="#47806c" stroke="#559594" stroke-width="40"/>
<path d="${path(costa.main)}Z${path(costa.isle)}Z" fill="#396756" stroke="#ebd69f" stroke-width="10"/>
<path d="${path(LAGOA.p)}Z" fill="#123949"/>
<path d="${net.faces.filter(f => f.block).map(f => path(f.poly) + 'Z').join('')}" fill="#628272"/>
<path d="M${RUNWAY.x0} ${RUNWAY.z}H${RUNWAY.x1}" stroke="#173940" stroke-width="${RUNWAY.w}"/>
${vias('antiga','#143b40',24)}${vias('nova','#143b40',25)}
${vias('antiga','#e8f0e6',12)}${vias('nova','#a0eece',13)}
${vias('terra','#d9b787',14,'stroke-dasharray="14 14"')}${vias('rod','#643b25',32)}${vias('rod','#ffb256',19)}
${rotulos}${bairros}
<g transform="translate(1980 -1890)"><path d="M0 -90L55 48L0 22L-55 48Z" fill="#fff6d8"/><text y="134" font-size="78" fill="white">N</text></g>
<g transform="translate(920 1490)" font-size="75" text-anchor="start">
<text font-size="140" font-weight="bold" fill="#fff6d8">São Telmo</text>
<text y="122" fill="#cbdfdf">${km()} km de vias</text>
<path d="M0 271h117" stroke="#ffb256" stroke-width="22"/><text x="165" y="295" fill="white">Rodovias · ${km(true)} km</text>
<path d="M0 385h117" stroke="#a0eece" stroke-width="18"/><text x="165" y="408" fill="white">Vias novas</text>
<path d="M0 499h117" stroke="#e8f0e6" stroke-width="18"/><text x="165" y="522" fill="white">Vias originais</text>
<path d="M0 613h117" stroke="#d9b787" stroke-width="18" stroke-dasharray="14 14"/><text x="165" y="636" fill="white">Terra</text>
</g><g transform="translate(-2070 2090)" fill="white"><path d="M0 -32V0H500V-32" stroke="white" stroke-width="9" fill="none"/><text x="250" y="-40" font-size="72">500 m</text></g>
</svg>`;
writeFileSync(new URL('../assets-src/saotelmo.svg', import.meta.url), svg);
await sharp(Buffer.from(svg)).png().toFile('assets-src/saotelmo.png');
