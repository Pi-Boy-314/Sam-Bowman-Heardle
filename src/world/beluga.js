// The beluga that hides on Sam's site.
const C = { body: '#f7fafb', shade: '#c4d3e0', deep: '#93a9bf', line: '#0a1326', cheek: '#f0c4b8' };
const eye = (x, y, r, shut) => shut
  ? `<path d="M${x - r * 1.5} ${y}q${r * 1.5} ${r * 1.4} ${r * 3} 0" fill="none" stroke="${C.line}" stroke-width="${r * .7}" stroke-linecap="round"/>`
  : `<g class="blink"><circle cx="${x}" cy="${y}" r="${r}" fill="${C.line}"/><circle cx="${x - r * .35}" cy="${y - r * .4}" r="${r * .36}" fill="#fff"/></g>`;

/** All of it, facing left, 124 x 72. */
export const swim = (shut, ink = 1.6) => `<g stroke="${C.line}" stroke-width="${ink}" stroke-linejoin="round">
<path d="M92 34C97 28 102 17 113 12C117 19 115 28 106 33C115 34 121 41 121 50C111 51 101 47 94 41Z" fill="${C.shade}"/>
<path d="M7 38C5.500 34 8 30.500 13 29.500C12 16 23 7 38 8C62 9 82 19 100 34C101 36 101 38 99 39.500C84 50 66 59 45 59C26 59 11 50 7 38Z" fill="${C.body}"/></g>
<path d="M11 44C22 50 38 52 52 50C70 47.500 86 42 99.500 36.500C99.800 37.500 99.600 38.600 98.600 39.200C84 49.300 66 58.200 45 58.200C29 58.200 16.500 52 11 44Z" fill="${C.shade}"/>
<path d="M46 46C44 55 47 65 57 70C62 63 62 54 58 47Z" fill="${C.shade}" stroke="${C.line}" stroke-width="${ink}" stroke-linejoin="round"/>
<path d="M13 29.500C15 31.500 18 32 21 31" fill="none" stroke="${C.deep}" stroke-width="1.400" stroke-linecap="round"/>
<path d="M7.500 38.500C13 42.500 21 42.500 26.500 37" fill="none" stroke="${C.line}" stroke-width="${ink}" stroke-linecap="round"/>
<ellipse cx="31" cy="38" rx="3.200" ry="1.900" fill="${C.cheek}"/>
${eye(29, 31.5, ink > 2 ? 3.4 : 2.5, shut)}`;
/** Its head up out of the water, 34 x 44. The rest hangs below, for when it leaps. */
export const peek = (shut) => `<g transform="translate(17 21) rotate(58) scale(.56) translate(-33 -33)">${swim(shut, 2.6)}</g>`;
