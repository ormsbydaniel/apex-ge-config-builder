import React from 'react';
import { Arrow, Caption, CardFrame } from './diagramParts';

const GREEN = 'hsl(142 45% 45%)';
const BLUE = 'hsl(210 60% 55%)';
const DATES = ['Jan', 'Feb', 'Mar'];

/** One map location sampled across dated COGs, with each band becoming a series. */
export const PixelTimeSeriesDiagram: React.FC = () => (
  <svg viewBox="0 0 360 200" className="w-full h-auto" role="img"
    aria-label="Pixel Time Series: click a pixel, read the same location in each dated COG, and plot each band as its own series over time. Each COG may contain one or more bands.">
    {/* One fixed location on the map. */}
    <CardFrame x={8} y={40} w={96} h={120} />
    {Array.from({ length: 16 }, (_, i) => (
      <rect key={i} x={21 + (i % 4) * 18} y={65 + Math.floor(i / 4) * 18} width="16" height="16"
        fill={i === 6 ? 'hsl(var(--primary) / 0.3)' : `hsl(var(--muted-foreground) / ${0.06 + (i % 5) * 0.04})`}
        stroke={i === 6 ? 'hsl(var(--primary))' : 'hsl(var(--border))'} strokeWidth={i === 6 ? 2 : 0.5} />
    ))}
    <path d="M65 91 v16 l4 -4 l3 7 l3 -1.5 l-3 -7 h5.5 Z" fill="hsl(var(--foreground))" stroke="hsl(var(--card))" strokeWidth="1" />
    <Caption x={56}>Click a pixel</Caption>
    <Arrow x={110} />

    {/* Repeated grids highlight exactly the same cell on every date. */}
    <CardFrame x={134} y={40} w={96} h={120} />
    <text x="144" y="56" fontSize="10" fontWeight="600" fill="hsl(var(--foreground))">Dated COGs</text>
    {DATES.map((date, i) => (
      <g key={date}>
        <text x="143" y={78 + i * 28} fontSize="9" fill="hsl(var(--muted-foreground))">{date}</text>
        {Array.from({ length: 9 }, (_, cell) => (
          <rect key={cell} x={166 + (cell % 3) * 7} y={64 + i * 28 + Math.floor(cell / 3) * 7} width="6" height="6"
            fill={cell === 4 ? 'hsl(var(--primary) / 0.3)' : 'hsl(var(--muted-foreground) / 0.12)'}
            stroke={cell === 4 ? 'hsl(var(--primary))' : 'hsl(var(--border))'} strokeWidth={cell === 4 ? 1.2 : 0.5} />
        ))}
        <rect x="194" y={65 + i * 28} width="28" height="8" rx="2" fill={GREEN} />
        <rect x="194" y={76 + i * 28} width="28" height="8" rx="2" fill={BLUE} />
      </g>
    ))}
    <text x="182" y="153" textAnchor="middle" fontSize="8" fill="hsl(var(--muted-foreground))">1+ bands per COG</text>
    <Caption x={182}>Same pixel, each date</Caption>
    <Arrow x={236} />

    {/* Matching band colours carry through to separate chronological series. */}
    <CardFrame x={260} y={40} w={92} h={120} />
    <line x1="271" y1="55" x2="281" y2="55" stroke={GREEN} strokeWidth="2" />
    <text x="285" y="58" fontSize="8" fill="hsl(var(--foreground))">Band 1</text>
    <line x1="271" y1="67" x2="281" y2="67" stroke={BLUE} strokeWidth="2" />
    <text x="285" y="70" fontSize="8" fill="hsl(var(--foreground))">Band 2</text>
    <line x1="273" y1="92" x2="342" y2="92" stroke="hsl(var(--border))" />
    <line x1="273" y1="113" x2="342" y2="113" stroke="hsl(var(--border))" />
    <path d="M273 79 V132 H342" fill="none" stroke="hsl(var(--muted-foreground))" />
    <path d="M280 112 L307 90 L334 99" fill="none" stroke={GREEN} strokeWidth="2" strokeLinejoin="round" />
    <path d="M280 122 L307 108 L334 85" fill="none" stroke={BLUE} strokeWidth="2" strokeLinejoin="round" />
    {[112, 90, 99].map((y, i) => <circle key={`a-${i}`} cx={280 + i * 27} cy={y} r="2.5" fill={GREEN} />)}
    {[122, 108, 85].map((y, i) => <circle key={`b-${i}`} cx={280 + i * 27} cy={y} r="2.5" fill={BLUE} />)}
    {DATES.map((date, i) => <text key={date} x={280 + i * 27} y="144" textAnchor="middle" fontSize="8" fill="hsl(var(--muted-foreground))">{date}</text>)}
    <Caption x={306}>Each band over time</Caption>
  </svg>
);