import React from 'react';
import { Arrow, Caption, CardFrame } from './diagramParts';

const GREEN = 'hsl(142 45% 45%)';
const BLUE = 'hsl(210 60% 55%)';
const DATES = ['Jan', 'Feb', 'Mar'];

/** One map location sampled across dated COGs, with each band becoming a series. */
export const PixelTimeSeriesDiagram: React.FC = () => (
  <svg viewBox="0 0 360 200" className="w-full h-auto" role="img"
    aria-label="Pixel Time Series: select a pixel on a stack of Jan, Feb and Mar COG files, extract dated B01 and B02 values into a table, and plot each band as its own series over time.">
    {/* Dated files share one selected pixel location. */}
    <CardFrame x={8} y={40} w={96} h={120} />
    {[2, 1, 0].map((i) => (
      <g key={DATES[i]}>
        <rect x={19 + i * 9} y={60 + i * 24} width="57" height="47" rx="3"
          fill="hsl(var(--card))" stroke="hsl(var(--muted-foreground))" strokeWidth="0.8" />
        {Array.from({ length: 12 }, (_, cell) => (
          <rect key={cell} x={24 + i * 9 + (cell % 4) * 11} y={65 + i * 24 + Math.floor(cell / 4) * 11}
            width="9" height="9"
            fill={i === 0 && cell === 6 ? 'hsl(var(--primary) / 0.3)' : 'hsl(var(--muted-foreground) / 0.12)'}
            stroke={i === 0 && cell === 6 ? 'hsl(var(--primary))' : 'hsl(var(--border))'}
            strokeWidth={i === 0 && cell === 6 ? 1.5 : 0.5} />
        ))}
        <text x={47.5 + i * 9} y={104 + i * 24} textAnchor="middle" fontSize="9" fontWeight="600" fill="hsl(var(--foreground))">{DATES[i]}</text>
      </g>
    ))}
    <path d="M50 80 v14 l3 -3 l3 6 l2 -1 l-3 -6 h5 Z" fill="hsl(var(--foreground))" stroke="hsl(var(--card))" strokeWidth="0.8" />
    <Caption x={56}>Same pixel, dated files</Caption>
    <Arrow x={110} />

    {/* Per-date band values become a table, matching the CSV diagram. */}
    <CardFrame x={134} y={40} w={96} h={120} />
    <text x="142" y="58" fontSize="10" fontWeight="600" fill="hsl(var(--foreground))">Extracted values</text>
    <rect x="141" y="72" width="82" height="15" rx="2" fill="hsl(var(--muted))" />
    <text x="145" y="83" fontSize="8" fill="hsl(var(--foreground))">Date</text>
    <text x="190" y="83" textAnchor="middle" fontSize="8" fontWeight="600" fill={GREEN}>B01</text>
    <text x="213" y="83" textAnchor="middle" fontSize="8" fontWeight="600" fill={BLUE}>B02</text>
    {DATES.map((date, i) => (
      <g key={date}>
        <line x1="141" y1={90 + i * 18} x2="223" y2={90 + i * 18} stroke="hsl(var(--border))" />
        <text x="145" y={103 + i * 18} fontSize="9" fill="hsl(var(--muted-foreground))">{date}</text>
        <text x="190" y={103 + i * 18} textAnchor="middle" fontSize="9" fill={GREEN}>{[12, 25, 20][i]}</text>
        <text x="213" y={103 + i * 18} textAnchor="middle" fontSize="9" fill={BLUE}>{[6, 14, 28][i]}</text>
      </g>
    ))}
    <Caption x={182}>Values for each date</Caption>
    <Arrow x={236} />

    {/* Matching band colours carry through to separate chronological series. */}
    <CardFrame x={260} y={40} w={92} h={120} />
    <line x1="271" y1="55" x2="281" y2="55" stroke={GREEN} strokeWidth="2" />
    <text x="285" y="58" fontSize="8" fill="hsl(var(--foreground))">B01</text>
    <line x1="271" y1="67" x2="281" y2="67" stroke={BLUE} strokeWidth="2" />
    <text x="285" y="70" fontSize="8" fill="hsl(var(--foreground))">B02</text>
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