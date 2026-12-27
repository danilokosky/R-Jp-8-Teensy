/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Heavy Copper-Etch Vector Cartouche & Typography Engine for JP-8 Synth Rev 8.4 (200 x 150 mm FR-4).
 *
 * Engineered specifically for DIY thermal-transfer + ferric chloride (percloreto de ferro) etching:
 * - Rounded-corner cartouche border: 1.05 mm solid copper stroke (rx = 2.0 mm)
 * - Bold "KOSKY" inscription inside cartouche: 1.10 mm solid copper stroke (rounded caps & joins)
 * - Bold "JP-8 Synth - Rev 8.4" subtitle below cartouche: 0.62 mm solid copper stroke (thicker than 0.55 mm traces)
 * - Positioned in the dedicated lower-left unobstructed copper showcase zone (x = 13.7..57.1 mm, y = 130.3..146.9 mm)
 *   with > 2.3 mm clearance from all traces, pads, and M3 mounting holes.
 * - Supports mirroredX = true for B.Cu toner-transfer photoliths (reads normally left-to-right on etched copper!)
 *   and mirroredX = false for top-side assembly/silkscreen reference views.
 */

export interface CopperLogoPoint {
  readonly xMm: number;
  readonly yMm: number;
}

export interface CopperLogoStroke {
  readonly id: string;
  readonly role: 'CARTOUCHE' | 'BRAND' | 'SUBTITLE';
  readonly widthMm: number;
  readonly closed?: boolean;
  readonly points: ReadonlyArray<CopperLogoPoint>;
}

export interface CopperLogoGeometry {
  readonly centerXMm: number;
  readonly cartouche: {
    readonly xMm: number;
    readonly yMm: number;
    readonly widthMm: number;
    readonly heightMm: number;
    readonly rxMm: number;
    readonly strokeWidthMm: number;
  };
  readonly boundsMm: {
    readonly minX: number;
    readonly maxX: number;
    readonly minY: number;
    readonly maxY: number;
  };
  readonly minStrokeWidthMm: number;
  readonly brandText: string;
  readonly subtitleText: string;
  readonly mirroredX: boolean;
  readonly strokes: ReadonlyArray<CopperLogoStroke>;
}

interface GlyphSpec {
  readonly widthRatio: number; // width relative to capHeight
  readonly strokes: ReadonlyArray<ReadonlyArray<readonly [number, number]>>; // normalized x in [0..1], y in [0..1] (descenders > 1)
}

const r2 = (n: number): number => Number(n.toFixed(2));

function buildRoundedRectPoints(
  x: number,
  y: number,
  w: number,
  h: number,
  rx: number,
  arcSteps = 5
): CopperLogoPoint[] {
  const r = Math.min(rx, w / 2, h / 2);
  const corners = [
    { cx: x + w - r, cy: y + r, a0: -Math.PI / 2, a1: 0 }, // Top-right
    { cx: x + w - r, cy: y + h - r, a0: 0, a1: Math.PI / 2 }, // Bottom-right
    { cx: x + r, cy: y + h - r, a0: Math.PI / 2, a1: Math.PI }, // Bottom-left
    { cx: x + r, cy: y + r, a0: Math.PI, a1: (3 * Math.PI) / 2 }, // Top-left
  ];
  const pts: CopperLogoPoint[] = [];
  for (const c of corners) {
    for (let i = 0; i <= arcSteps; i++) {
      const a = c.a0 + ((c.a1 - c.a0) * i) / arcSteps;
      pts.push({
        xMm: r2(c.cx + Math.cos(a) * r),
        yMm: r2(c.cy + Math.sin(a) * r),
      });
    }
  }
  return pts;
}

/** Smooth stadium/rounded-box loop in normalized [0..1] x [0..1] glyph coordinates (for O, 0, etc.). */
function buildNormalizedOvalPoints(rx = 0.36, ry = 0.28): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  const corners = [
    { cx: 1 - rx, cy: ry, a0: -Math.PI / 2, a1: 0 },
    { cx: 1 - rx, cy: 1 - ry, a0: 0, a1: Math.PI / 2 },
    { cx: rx, cy: 1 - ry, a0: Math.PI / 2, a1: Math.PI },
    { cx: rx, cy: ry, a0: Math.PI, a1: (3 * Math.PI) / 2 },
  ];
  const steps = 4;
  for (const c of corners) {
    for (let i = 0; i <= steps; i++) {
      const a = c.a0 + ((c.a1 - c.a0) * i) / steps;
      pts.push([Number((c.cx + Math.cos(a) * rx).toFixed(3)), Number((c.cy + Math.sin(a) * ry).toFixed(3))]);
    }
  }
  pts.push(pts[0]);
  return pts;
}

const BOLD_VECTOR_GLYPHS: Readonly<Record<string, GlyphSpec>> = {
  K: {
    widthRatio: 0.88,
    strokes: [
      [
        [0.02, 0.0],
        [0.02, 1.0],
      ],
      [
        [0.98, 0.0],
        [0.14, 0.52],
      ],
      [
        [0.36, 0.38],
        [1.0, 1.0],
      ],
    ],
  },
  O: {
    widthRatio: 0.92,
    strokes: [buildNormalizedOvalPoints(0.38, 0.3)],
  },
  S: {
    widthRatio: 0.86,
    strokes: [
      [
        [0.95, 0.16],
        [0.8, 0.02],
        [0.22, 0.02],
        [0.05, 0.17],
        [0.05, 0.34],
        [0.2, 0.47],
        [0.8, 0.53],
        [0.97, 0.67],
        [0.97, 0.85],
        [0.8, 0.98],
        [0.2, 0.98],
        [0.03, 0.84],
      ],
    ],
  },
  Y: {
    widthRatio: 0.9,
    strokes: [
      [
        [0.0, 0.0],
        [0.5, 0.52],
        [1.0, 0.0],
      ],
      [
        [0.5, 0.52],
        [0.5, 1.0],
      ],
    ],
  },
  J: {
    widthRatio: 0.48,
    strokes: [
      [
        [0.28, 0.0],
        [0.96, 0.0],
      ],
      [
        [0.78, 0.0],
        [0.78, 0.78],
        [0.6, 0.98],
        [0.22, 0.98],
        [0.02, 0.8],
      ],
    ],
  },
  P: {
    widthRatio: 0.54,
    strokes: [
      [
        [0.04, 1.0],
        [0.04, 0.0],
        [0.72, 0.0],
        [0.96, 0.14],
        [0.96, 0.4],
        [0.72, 0.54],
        [0.04, 0.54],
      ],
    ],
  },
  R: {
    widthRatio: 0.56,
    strokes: [
      [
        [0.04, 1.0],
        [0.04, 0.0],
        [0.72, 0.0],
        [0.96, 0.14],
        [0.96, 0.38],
        [0.72, 0.52],
        [0.04, 0.52],
      ],
      [
        [0.54, 0.52],
        [0.98, 1.0],
      ],
    ],
  },
  '8': {
    widthRatio: 0.56,
    strokes: [
      [
        [0.24, 0.48],
        [0.06, 0.34],
        [0.06, 0.14],
        [0.26, 0.0],
        [0.74, 0.0],
        [0.94, 0.14],
        [0.94, 0.34],
        [0.76, 0.48],
        [0.24, 0.48],
        [0.04, 0.64],
        [0.04, 0.85],
        [0.24, 1.0],
        [0.76, 1.0],
        [0.96, 0.85],
        [0.96, 0.64],
        [0.76, 0.48],
      ],
    ],
  },
  '3': {
    widthRatio: 0.54,
    strokes: [
      [
        [0.08, 0.12],
        [0.28, 0.0],
        [0.76, 0.0],
        [0.95, 0.14],
        [0.95, 0.34],
        [0.74, 0.48],
        [0.36, 0.48],
      ],
      [
        [0.74, 0.48],
        [0.98, 0.64],
        [0.98, 0.84],
        [0.76, 1.0],
        [0.26, 1.0],
        [0.04, 0.86],
      ],
    ],
  },
  '4': {
    widthRatio: 0.54,
    strokes: [
      [
        [0.74, 1.0],
        [0.74, 0.0],
        [0.04, 0.68],
        [0.98, 0.68],
      ],
    ],
  },
  '4': {
    widthRatio: 0.54,
    strokes: [
      [
        [0.74, 1.0],
        [0.74, 0.0],
        [0.04, 0.68],
        [0.98, 0.68],
      ],
    ],
  },
  '-': {
    widthRatio: 0.36,
    strokes: [
      [
        [0.0, 0.54],
        [1.0, 0.54],
      ],
    ],
  },
  '.': {
    widthRatio: 0.12,
    strokes: [
      [
        [0.5, 0.92],
        [0.5, 0.98],
      ],
    ],
  },
  y: {
    widthRatio: 0.5,
    strokes: [
      [
        [0.04, 0.28],
        [0.5, 0.98],
      ],
      [
        [0.96, 0.28],
        [0.34, 1.2],
        [0.14, 1.24],
      ],
    ],
  },
  n: {
    widthRatio: 0.5,
    strokes: [
      [
        [0.04, 0.28],
        [0.04, 1.0],
      ],
      [
        [0.04, 0.44],
        [0.26, 0.28],
        [0.74, 0.28],
        [0.96, 0.46],
        [0.96, 1.0],
      ],
    ],
  },
  t: {
    widthRatio: 0.38,
    strokes: [
      [
        [0.44, 0.04],
        [0.44, 0.86],
        [0.64, 1.0],
        [0.94, 0.98],
      ],
      [
        [0.06, 0.32],
        [0.88, 0.32],
      ],
    ],
  },
  h: {
    widthRatio: 0.5,
    strokes: [
      [
        [0.04, 0.0],
        [0.04, 1.0],
      ],
      [
        [0.04, 0.44],
        [0.26, 0.28],
        [0.74, 0.28],
        [0.96, 0.46],
        [0.96, 1.0],
      ],
    ],
  },
  e: {
    widthRatio: 0.5,
    strokes: [
      [
        [0.06, 0.64],
        [0.96, 0.64],
        [0.96, 0.46],
        [0.76, 0.28],
        [0.26, 0.28],
        [0.04, 0.46],
        [0.04, 0.82],
        [0.26, 1.0],
        [0.86, 1.0],
      ],
    ],
  },
  v: {
    widthRatio: 0.5,
    strokes: [
      [
        [0.02, 0.28],
        [0.5, 1.0],
        [0.98, 0.28],
      ],
    ],
  },
};

function layoutTextStrokes(
  text: string,
  centerXMm: number,
  topYMm: number,
  capHeightMm: number,
  strokeWidthMm: number,
  charGapMm: number,
  spaceWidthMm: number,
  role: 'BRAND' | 'SUBTITLE',
  idPrefix: string
): CopperLogoStroke[] {
  const chars = Array.from(text);
  const widths = chars.map((ch) => {
    if (ch === ' ') return spaceWidthMm;
    const spec = BOLD_VECTOR_GLYPHS[ch];
    if (!spec) throw new Error(`Unsupported copper logo glyph: "${ch}"`);
    return spec.widthRatio * capHeightMm;
  });

  // Compute exact centerline width so spaces don't double-pad with inter-glyph gaps
  let totalWidth = 0;
  for (let i = 0; i < chars.length; i++) {
    totalWidth += widths[i];
    if (i < chars.length - 1 && chars[i] !== ' ' && chars[i + 1] !== ' ') {
      totalWidth += charGapMm;
    }
  }

  let cursorX = centerXMm - totalWidth / 2;
  const result: CopperLogoStroke[] = [];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const w = widths[i];
    if (ch !== ' ') {
      const spec = BOLD_VECTOR_GLYPHS[ch];
      spec.strokes.forEach((poly, sIdx) => {
        result.push({
          id: `${idPrefix}_${i}_${sIdx}`,
          role,
          widthMm: ch === '.' ? Number((strokeWidthMm * 1.25).toFixed(2)) : strokeWidthMm,
          points: poly.map(([nx, ny]) => ({
            xMm: r2(cursorX + nx * w),
            yMm: r2(topYMm + ny * capHeightMm),
          })),
        });
      });
    }
    cursorX += w;
    if (i < chars.length - 1 && ch !== ' ' && chars[i + 1] !== ' ') {
      cursorX += charGapMm;
    }
  }

  return result;
}

export const REV83_COPPER_LOGO_BRAND = 'KOSKY';
export const REV83_COPPER_LOGO_SUBTITLE = 'JP-8 Synth - Rev 8.4';

/**
 * Build the complete etch-safe heavy copper logo geometry for Rev 8.4 (200 x 150 mm).
 *
 * - mirroredX = true  -> B.Cu copper orientation (mirrored on top-down photolith so it reads
 *                        100% normally left-to-right on the etched copper side after toner transfer!)
 * - mirroredX = false -> Component-side (F.SilkS / Assembly Guide) orientation (reads left-to-right from top).
 */
export function buildRev83CopperLogo(options?: { mirroredX?: boolean }): CopperLogoGeometry {
  const mirroredX = options?.mirroredX ?? false;
  const centerXMm = 35.4;

  // Rounded-corner cartouche around KOSKY (36.0 x 9.4 mm, rx = 2.0 mm, heavy 1.05 mm copper stroke)
  const cartouche = {
    xMm: 17.4,
    yMm: 130.8,
    widthMm: 36.0,
    heightMm: 9.4,
    rxMm: 2.0,
    strokeWidthMm: 1.05,
  };

  const cartoucheStroke: CopperLogoStroke = {
    id: 'LOGO_CARTOUCHE',
    role: 'CARTOUCHE',
    widthMm: cartouche.strokeWidthMm,
    closed: true,
    points: buildRoundedRectPoints(
      cartouche.xMm,
      cartouche.yMm,
      cartouche.widthMm,
      cartouche.heightMm,
      cartouche.rxMm
    ),
  };

  // Bold KOSKY inside the cartouche (5.0 mm tall, 1.10 mm heavy copper stroke -> 43 mil!)
  const brandStrokes = layoutTextStrokes(
    REV83_COPPER_LOGO_BRAND,
    centerXMm,
    133.0,
    5.0,
    1.1,
    1.75,
    2.2,
    'BRAND',
    'LOGO_KOSKY'
  );

  // Bold "JP-8 Synth - Rev 8.4" directly below cartouche (3.4 mm tall, 0.62 mm heavy copper stroke -> 24.4 mil!)
  const subtitleStrokes = layoutTextStrokes(
    REV83_COPPER_LOGO_SUBTITLE,
    centerXMm,
    142.4,
    3.4,
    0.62,
    0.96,
    1.45,
    'SUBTITLE',
    'LOGO_SUB'
  );

  const rawStrokes: CopperLogoStroke[] = [cartoucheStroke, ...brandStrokes, ...subtitleStrokes];

  const strokes: CopperLogoStroke[] = mirroredX
    ? rawStrokes.map((st) => ({
        ...st,
        points: st.points.map((pt) => ({
          xMm: r2(2 * centerXMm - pt.xMm),
          yMm: pt.yMm,
        })),
      }))
    : rawStrokes;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minStrokeWidthMm = Infinity;

  for (const st of strokes) {
    const half = st.widthMm / 2;
    if (st.widthMm < minStrokeWidthMm) minStrokeWidthMm = st.widthMm;
    for (const pt of st.points) {
      if (pt.xMm - half < minX) minX = pt.xMm - half;
      if (pt.xMm + half > maxX) maxX = pt.xMm + half;
      if (pt.yMm - half < minY) minY = pt.yMm - half;
      if (pt.yMm + half > maxY) maxY = pt.yMm + half;
    }
  }

  return {
    centerXMm,
    cartouche,
    boundsMm: {
      minX: r2(minX),
      maxX: r2(maxX),
      minY: r2(minY),
      maxY: r2(maxY),
    },
    minStrokeWidthMm,
    brandText: REV83_COPPER_LOGO_BRAND,
    subtitleText: REV83_COPPER_LOGO_SUBTITLE,
    mirroredX,
    strokes,
  };
}

/** Render the heavy copper cartouche + KOSKY + JP-8 Synth - Rev 8.4 into standalone SVG markup. */
export function renderRev83CopperLogoSvg(options: {
  strokeColor: string;
  mirroredX: boolean;
  groupId?: string;
}): string {
  const logo = buildRev83CopperLogo({ mirroredX: options.mirroredX });
  const c = logo.cartouche;
  const elements: string[] = [
    `    <rect x="${c.xMm}" y="${c.yMm}" width="${c.widthMm}" height="${c.heightMm}" rx="${c.rxMm}" ry="${c.rxMm}" fill="none" stroke="${options.strokeColor}" stroke-width="${c.strokeWidthMm}" />`,
  ];

  for (const st of logo.strokes) {
    if (st.role === 'CARTOUCHE') continue;
    const pts = st.points.map((p) => `${p.xMm},${p.yMm}`).join(' ');
    elements.push(
      `    <polyline points="${pts}" fill="none" stroke="${options.strokeColor}" stroke-width="${st.widthMm}" stroke-linecap="round" stroke-linejoin="round" />`
    );
  }

  const idAttr = options.groupId ? ` id="${options.groupId}"` : '';
  return `  <g${idAttr} data-brand="KOSKY" data-subtitle="JP-8 Synth - Rev 8.4" data-mirrored="${options.mirroredX}">\n${elements.join('\n')}\n  </g>`;
}

/** Render the heavy copper logo directly onto KiCad B.Cu layer as thick graphic line segments. */
export function renderRev83CopperLogoKicadLines(layer: 'B.Cu' | 'F.SilkS' = 'B.Cu'): string[] {
  const logo = buildRev83CopperLogo({ mirroredX: layer === 'B.Cu' });
  const out: string[] = [];
  for (const st of logo.strokes) {
    const count = st.closed ? st.points.length : st.points.length - 1;
    for (let i = 0; i < count; i++) {
      const a = st.points[i];
      const b = st.points[(i + 1) % st.points.length];
      out.push(
        `  (gr_line (start ${a.xMm} ${a.yMm}) (end ${b.xMm} ${b.yMm}) (layer "${layer}") (width ${st.widthMm}))`
      );
    }
  }
  return out;
}
