import React from 'react';
import { Arrow, Caption, CardFrame } from './diagramParts';

/** Pixel Values: a clicked pixel → its value in every band → a curve over band number or wavelength. */
const BANDS = [
  { name: 'B02', value: 0.04, color: 'hsl(210 60% 55%)' },
  { name: 'B03', value: 0.09, color: 'hsl(142 45% 45%)' },
  { name: 'B04', value: 0.07, color: 'hsl(4 60% 55%)' },
  { name: 'B08', value: 0.34, color: 'hsl(28 60% 50%)' },
];

const MAX_VALUE = 0.4;
const PLOT = { left: 278, right: 340, base: 130, top: 70 };
const px = (i: number) => PLOT.left + (i * (PLOT.right - PLOT.left)) / (BANDS.length - 1);
const py = (v: number) => PLOT.base - (v / MAX_VALUE) * (PLOT.base - PLOT.top);
const POINTS = BANDS.map((b, i) => ({ x: px(i), y: py(b.value), color: b.color }));
const LINE = POINTS.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
const AREA = `${LINE} L${PLOT.right} ${PLOT.base} L${PLOT.left} ${PLOT.base} Z`;

/** 4x4 pixel grid; the highlighted cell is the one that was clicked. */
const CELL = 16, PITCH = 18, GRID_X = 21, GRID_Y = 65;
const TONES = [0.06, 0.1, 0.14, 0.08, 0.12, 0.18, 0.22, 0.1, 0.08, 0.14, 0.3, 0.16, 0.1, 0.12, 0.16, 0.09];
const CLICKED = 6; // row 1, column 2

export const PixelValuesDiagram: React.FC = () => (
  <svg viewBox="0 0 360 200" className="w-full h-auto" role="img"
    aria-label="Pixel Values: click a pixel on the map, its value in every band is read and plotted as a curve over band number or wavelength">
    {/* 1. Map raster with one clicked pixel */}
    <CardFrame x={8} y={40} w={96} h={120} />
    {TONES.map((t, i) => {
      const x = GRID_X + (i % 4) * PITCH, y = GRID_Y + Math.floor(i / 4) * PITCH;
      return <rect key={i} x={x} y={y} width={CELL} height={CELL}
        fill={i === CLICKED ? 'hsl(var(--primary) / 0.3)' : `hsl(var(--muted-foreground) / ${t})`}
        stroke={i === CLICKED ? 'hsl(var(--primary))' : 'hsl(var(--border))'} strokeWidth={i === CLICKED ? 2 : 0.5} />;
    })}
    <path d="M65 91 l0 16 l4 -4 l3 7 l3 -1.5 l-3 -7 l5.5 0 Z" fill="hsl(var(--foreground))" stroke="hsl(var(--card))" strokeWidth="1" />
    <Caption x={56}>Click a pixel</Caption>
    <Arrow x={110} />

    {/* 2. One value read from every band */}
    <CardFrame x={134} y={52} w={96} h={96} />
    <text x="144" y="70" fontSize="10" fontWeight="600" fill="hsl(var(--foreground))">Bands</text>
    <line x1="134" y1="78" x2="230" y2="78" stroke="hsl(var(--border))" />
    {BANDS.map((b, i) => (
      <g key={b.name}>
        <rect x="144" y={86 + i * 16} width="8" height="8" rx="2" fill={b.color} />
        <text x="157" y={94 + i * 16} fontSize="10" fill="hsl(var(--foreground))">{b.name}</text>
        <text x="222" y={94 + i * 16} fontSize="10" textAnchor="end" fill="hsl(var(--muted-foreground))">{b.value.toFixed(2)}</text>
      </g>
    ))}
    <Caption x={182}>Value in each band</Caption>
    <Arrow x={236} />

    {/* 3. Curve over band number / wavelength */}
    <CardFrame x={260} y={52} w={92} h={96} />
    <line x1="272" y1="90" x2="346" y2="90" stroke="hsl(var(--border))" />
    <line x1="272" y1="110" x2="346" y2="110" stroke="hsl(var(--border))" />
    <path d={AREA} fill="hsl(var(--primary) / 0.12)" />
    <path d={LINE} fill="none" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinejoin="round" />
    {POINTS.map((p, i) => (
      <circle key={i} cx={p.x} cy={p.y} r="2.5" fill={p.color} stroke="hsl(var(--card))" strokeWidth="1" />
    ))}
    <line x1="272" y1="62" x2="272" y2="134" stroke="hsl(var(--muted-foreground))" strokeWidth="1" />
    <line x1="272" y1="130" x2="346" y2="130" stroke="hsl(var(--muted-foreground))" strokeWidth="1" />
    {BANDS.map((band, i) => band.name !== 'B04' && (
      <text key={band.name} x={px(i)} y="142" textAnchor="middle" fontSize="7" fill="hsl(var(--muted-foreground))">{band.name}</text>
    ))}
    <Caption x={306}>Plotted as a curve</Caption>
  </svg>
);
