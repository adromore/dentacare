// Generates the 3D-style SVG tooth illustrations in public/illustrations.
// Run: node scripts/gen-illustrations.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = "public/illustrations";
mkdirSync(OUT, { recursive: true });

const TOOTH =
  "M100 30 C82 19 52 23 44 47 C36 71 46 93 54 109 C60 123 60 141 64 160 C68 178 80 182 86 168 C91 156 92 137 100 131 C108 137 109 156 114 168 C120 182 132 178 136 160 C140 141 140 123 146 109 C154 93 164 71 156 47 C148 23 118 19 100 30 Z";

const defs = `
  <linearGradient id="tBody" x1="0.15" y1="0" x2="0.85" y2="1">
    <stop offset="0" stop-color="#FFFFFF"/>
    <stop offset="0.55" stop-color="#F2F7FF"/>
    <stop offset="1" stop-color="#C6D8FB"/>
  </linearGradient>
  <radialGradient id="tShade" cx="0.72" cy="0.78" r="0.62">
    <stop offset="0" stop-color="#8FAEEB" stop-opacity="0.55"/>
    <stop offset="1" stop-color="#8FAEEB" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="tGloss" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#FFFFFF"/>
    <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="bgCircle" cx="0.5" cy="0.42" r="0.6">
    <stop offset="0" stop-color="#EAF2FF"/>
    <stop offset="1" stop-color="#D3E3FF"/>
  </radialGradient>
  <linearGradient id="blue" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#5B8CFF"/>
    <stop offset="1" stop-color="#1F55E0"/>
  </linearGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#8A97AD"/>
    <stop offset="0.45" stop-color="#E9EEF6"/>
    <stop offset="1" stop-color="#7D8AA1"/>
  </linearGradient>
  <filter id="blur6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="blur2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>`;

const tooth = (t = "") => `
  <g ${t}>
    <ellipse cx="100" cy="186" rx="46" ry="8" fill="#2F6BFF" opacity="0.22" filter="url(#blur6)"/>
    <path d="${TOOTH}" fill="url(#tBody)" stroke="#B5CAF3" stroke-width="1.5"/>
    <path d="${TOOTH}" fill="url(#tShade)"/>
    <path d="M86 33 C92 43 108 43 114 33" stroke="#D3E1FA" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="74" cy="58" rx="17" ry="11" fill="url(#tGloss)" transform="rotate(-35 74 58)"/>
    <path d="M58 70 C60 52 72 40 88 37" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.95"/>
    <circle cx="66" cy="96" r="3" fill="#FFFFFF" opacity="0.9"/>
  </g>`;

const sparkle = (x, y, s = 1, color = "#5B8CFF") =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -10 C1.5 -2 2 -1.5 10 0 C2 1.5 1.5 2 0 10 C-1.5 2 -2 1.5 -10 0 C-2 -1.5 -1.5 -2 0 -10 Z" fill="${color}"/>`;

const bg = `<circle cx="100" cy="100" r="92" fill="url(#bgCircle)"/>`;

const svg = (body, viewBox = "0 0 200 200") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="none"><defs>${defs}</defs>${body}</svg>\n`;

const files = {
  // Home hero: tooth on a glowing ring
  "tooth-hero.svg": svg(
    `
    <ellipse cx="100" cy="150" rx="78" ry="22" stroke="url(#blue)" stroke-width="6" opacity="0.9"/>
    <ellipse cx="100" cy="150" rx="78" ry="22" stroke="#7FA6FF" stroke-width="14" opacity="0.25" filter="url(#blur6)"/>
    <g transform="translate(20 -6) scale(0.8)">${tooth()}</g>
    <path d="M22 150 A78 22 0 0 0 178 150" stroke="url(#blue)" stroke-width="6" opacity="0.95"/>
    ${sparkle(40, 48, 1)}${sparkle(164, 72, 0.7, "#8FB0FF")}${sparkle(150, 30, 0.5)}
    <circle cx="30" cy="96" r="5" fill="#BFD3FF"/><circle cx="172" cy="118" r="4" fill="#5B8CFF" opacity="0.7"/>`,
  ),

  "cleaning.svg": svg(
    `${bg}
    <g transform="translate(14 14) scale(0.78)">${tooth()}</g>
    <g transform="rotate(-38 140 110)">
      <rect x="122" y="40" width="14" height="118" rx="7" fill="url(#blue)"/>
      <rect x="118" y="30" width="22" height="30" rx="5" fill="#FFFFFF" stroke="#C9DAFB" stroke-width="2"/>
      <path d="M122 34v22M127 34v22M132 34v22M137 34v22" stroke="#9DBBF5" stroke-width="2" stroke-linecap="round"/>
    </g>
    <circle cx="46" cy="58" r="8" fill="#FFFFFF" stroke="#BFD3FF" stroke-width="2"/>
    <circle cx="34" cy="80" r="5" fill="#FFFFFF" stroke="#BFD3FF" stroke-width="2"/>
    <circle cx="58" cy="40" r="4" fill="#FFFFFF" stroke="#BFD3FF" stroke-width="2"/>`,
  ),

  "filling.svg": svg(
    `${bg}
    <g transform="translate(14 10) scale(0.86)">${tooth()}
      <path d="M84 52 C90 46 110 46 116 52 C120 60 112 68 100 68 C88 68 80 60 84 52 Z" fill="url(#blue)"/>
      <ellipse cx="94" cy="54" rx="6" ry="3" fill="#FFFFFF" opacity="0.7"/>
    </g>
    ${sparkle(156, 52, 0.8)}${sparkle(40, 140, 0.6, "#8FB0FF")}`,
  ),

  "implant.svg": svg(
    `${bg}
    <g>
      <rect x="84" y="104" width="32" height="70" rx="8" fill="url(#metal)"/>
      <path d="M84 116 L116 110 M84 128 L116 122 M84 140 L116 134 M84 152 L116 146 M86 164 L114 158" stroke="#6E7C94" stroke-width="3" stroke-linecap="round"/>
      <path d="M90 174 L100 188 L110 174 Z" fill="#7D8AA1"/>
      <rect x="88" y="96" width="24" height="14" rx="4" fill="#C3CCDB"/>
    </g>
    <g transform="translate(36 6) scale(0.64)">
      <ellipse cx="100" cy="116" rx="46" ry="8" fill="#2F6BFF" opacity="0.18" filter="url(#blur6)"/>
      <path d="M100 30 C82 19 52 23 44 47 C38 66 44 84 50 98 C64 112 136 112 150 98 C156 84 162 66 156 47 C148 23 118 19 100 30 Z" fill="url(#tBody)" stroke="#B5CAF3" stroke-width="2"/>
      <path d="M100 30 C82 19 52 23 44 47 C38 66 44 84 50 98 C64 112 136 112 150 98 C156 84 162 66 156 47 C148 23 118 19 100 30 Z" fill="url(#tShade)"/>
      <ellipse cx="74" cy="56" rx="17" ry="11" fill="url(#tGloss)" transform="rotate(-35 74 56)"/>
      <path d="M58 70 C60 52 72 40 88 37" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round"/>
    </g>
    ${sparkle(158, 60, 0.7)}`,
  ),

  "braces.svg": svg(
    `${bg}
    <g transform="translate(14 14) scale(0.86)">${tooth()}</g>
    <path d="M24 96 C60 88 140 88 176 96" stroke="#7D8AA1" stroke-width="4" stroke-linecap="round"/>
    <rect x="86" y="82" width="28" height="26" rx="6" fill="url(#metal)" stroke="#6E7C94" stroke-width="1.5"/>
    <rect x="94" y="89" width="12" height="12" rx="2" fill="#5B8CFF"/>
    <rect x="30" y="86" width="16" height="18" rx="4" fill="url(#metal)"/>
    <rect x="154" y="86" width="16" height="18" rx="4" fill="url(#metal)"/>`,
  ),

  "whitening.svg": svg(
    `${bg}
    <circle cx="100" cy="96" r="62" fill="#FFFFFF" opacity="0.7" filter="url(#blur6)"/>
    <g transform="translate(14 12) scale(0.86)">${tooth()}</g>
    ${sparkle(150, 44, 1.2)}${sparkle(46, 54, 0.8, "#8FB0FF")}${sparkle(160, 128, 0.7, "#8FB0FF")}${sparkle(38, 128, 0.5)}`,
  ),

  "aesthetic.svg": svg(
    `${bg}
    <g transform="translate(6 14) scale(0.8)">${tooth()}</g>
    <g transform="translate(126 34)">
      <path d="M0 14 L12 0 H36 L48 14 L24 44 Z" fill="url(#blue)"/>
      <path d="M0 14 H48 M12 0 L18 14 L24 44 M36 0 L30 14 L24 44 M18 14 L24 0 L30 14" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="1.5" fill="none"/>
    </g>
    ${sparkle(44, 44, 0.7)}`,
  ),

  "kids.svg": svg(
    `${bg}
    <g transform="translate(14 12) scale(0.86)">${tooth()}
      <ellipse cx="82" cy="82" rx="6" ry="8" fill="#1E2B4D"/>
      <ellipse cx="118" cy="82" rx="6" ry="8" fill="#1E2B4D"/>
      <circle cx="84" cy="79" r="2" fill="#FFFFFF"/><circle cx="120" cy="79" r="2" fill="#FFFFFF"/>
      <path d="M88 100 C94 108 106 108 112 100" stroke="#1E2B4D" stroke-width="4" stroke-linecap="round" fill="none"/>
      <ellipse cx="70" cy="98" rx="7" ry="4" fill="#FF9EB3" opacity="0.6"/>
      <ellipse cx="130" cy="98" rx="7" ry="4" fill="#FF9EB3" opacity="0.6"/>
    </g>
    ${sparkle(160, 50, 0.8, "#FFC24B")}${sparkle(40, 60, 0.6, "#8FB0FF")}`,
  ),

  "consultation.svg": svg(
    `${bg}
    <g transform="translate(4 18) scale(0.76)">${tooth()}</g>
    <g transform="translate(112 36)">
      <rect x="0" y="0" width="58" height="44" rx="14" fill="url(#blue)"/>
      <path d="M14 44 L10 58 L28 44 Z" fill="#1F55E0"/>
      <path d="M18 22 L26 30 L42 14" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>`,
  ),

  "success.svg": svg(
    `<circle cx="100" cy="104" r="80" fill="url(#bgCircle)"/>
    <g transform="translate(16 12) scale(0.84)">${tooth()}</g>
    <circle cx="146" cy="136" r="26" fill="#22C55E"/>
    <circle cx="146" cy="136" r="26" fill="#FFFFFF" opacity="0.12"/>
    <path d="M134 136 L143 145 L159 128" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    ${sparkle(40, 40, 0.9)}${sparkle(168, 50, 0.7, "#FFC24B")}${sparkle(30, 120, 0.6, "#22C55E")}
    <circle cx="160" cy="88" r="4" fill="#FF8FA3"/><circle cx="52" cy="160" r="4" fill="#5B8CFF"/><circle cx="62" cy="28" r="3" fill="#22C55E"/>`,
  ),

  // Small mark for logos/favicons
  "tooth-mark.svg": svg(`<g transform="translate(0 -6)">${tooth()}</g>`, "0 0 200 200"),
};

for (const [name, content] of Object.entries(files)) writeFileSync(`${OUT}/${name}`, content);
console.log(`Generated ${Object.keys(files).length} illustrations in ${OUT}`);
