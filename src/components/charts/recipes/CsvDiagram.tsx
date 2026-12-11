import React from 'react';
import { Arrow, Caption, CardFrame } from './diagramParts';

const GREEN = 'hsl(142 45% 45%)';
const BLUE = 'hsl(210 60% 55%)';
const ROWS = [
  ['Jan', '12', '8'],
  ['Feb', '18', '14'],
  ['Mar', '15', '20'],
];

/** Two alternative URL locations lead to the same CSV-to-chart workflow. */
export const CsvDiagram: React.FC = () => (
  <svg viewBox="0 0 360 200" className="w-full h-auto" role="img"
    aria-label="CSV files: Option A uses a CSV URL saved in the layer config; Option B uses a CSV URL from a field on the clicked vector feature. Either option reads a CSV table and plots its columns as chart series.">
    {/* A: one URL configured for the whole layer. */}
    <CardFrame x={8} y={12} w={96} h={76} />
    <text x="18" y="28" fontSize="10" fontWeight="600" fill="hsl(var(--foreground))">Option A</text>
    <rect x="18" y="36" width="76" height="25" rx="4" fill="hsl(var(--primary) / 0.08)" stroke="hsl(var(--border))" />
    <path d="M25 44 h9 M25 49 h13 M25 54 h9" stroke="hsl(var(--primary))" strokeWidth="1.5" />
    <text x="43" y="52" fontSize="9" fill="hsl(var(--foreground))">Layer config</text>
    <text x="56" y="76" textAnchor="middle" fontSize="9" fill="hsl(var(--muted-foreground))">URL to CSV</text>

    {/* B: click a vector feature to read its own CSV URL. */}
    <CardFrame x={8} y={106} w={96} h={76} />
    <text x="18" y="122" fontSize="10" fontWeight="600" fill="hsl(var(--foreground))">Option B</text>
    <path d="M19 138 l13 -7 l11 9 l-5 15 l-17 -3 Z" fill="hsl(var(--primary) / 0.2)" stroke="hsl(var(--primary))" strokeWidth="1.5" />
    <path d="M31 143 v13 l3 -3 l3 6 l2 -1 l-3 -6 h5 Z" fill="hsl(var(--foreground))" stroke="hsl(var(--card))" strokeWidth="0.8" />
    <rect x="50" y="132" width="44" height="24" rx="4" fill="hsl(var(--muted))" stroke="hsl(var(--border))" />
    <text x="72" y="142" textAnchor="middle" fontSize="8" fill="hsl(var(--foreground))">URL field</text>
    <text x="72" y="152" textAnchor="middle" fontSize="8" fill="hsl(var(--muted-foreground))">…/file.csv</text>
    <text x="56" y="171" textAnchor="middle" fontSize="9" fill="hsl(var(--muted-foreground))">Click a feature</text>

    {/* Alternatives converge, rather than being two steps or two inputs. */}
    <path d="M104 50 H114 V100 H128 M104 144 H114 V100 M122 95 l6 5 l-6 5" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" strokeLinejoin="round" />
    <text x="114" y="96" textAnchor="middle" fontSize="8" fill="hsl(var(--foreground))" paintOrder="stroke" stroke="hsl(var(--background))" strokeWidth="3">or</text>

    {/* Both sources yield a header row and tabular values. */}
    <CardFrame x={134} y={52} w={96} h={96} />
    <text x="144" y="69" fontSize="10" fontWeight="600" fill="hsl(var(--foreground))">CSV table</text>
    <rect x="141" y="78" width="82" height="15" rx="2" fill="hsl(var(--muted))" />
    <text x="145" y="89" fontSize="8" fill="hsl(var(--foreground))">Month</text>
    <text x="192" y="89" textAnchor="middle" fontSize="8" fontWeight="600" fill={GREEN}>A</text>
    <text x="214" y="89" textAnchor="middle" fontSize="8" fontWeight="600" fill={BLUE}>B</text>
    {ROWS.map(([month, a, b], i) => (
      <g key={month}>
        <line x1="141" y1={96 + i * 15} x2="223" y2={96 + i * 15} stroke="hsl(var(--border))" />
        <text x="145" y={107 + i * 15} fontSize="9" fill="hsl(var(--muted-foreground))">{month}</text>
        <text x="192" y={107 + i * 15} textAnchor="middle" fontSize="9" fill={GREEN}>{a}</text>
        <text x="214" y={107 + i * 15} textAnchor="middle" fontSize="9" fill={BLUE}>{b}</text>
      </g>
    ))}
    <Caption x={182}>Read CSV columns</Caption>
    <Arrow x={236} />

    {/* The coloured columns become matching series. */}
    <CardFrame x={260} y={52} w={92} h={96} />
    <line x1="272" y1="82" x2="342" y2="82" stroke="hsl(var(--border))" />
    <line x1="272" y1="106" x2="342" y2="106" stroke="hsl(var(--border))" />
    <path d="M272 65 V130 H342" fill="none" stroke="hsl(var(--muted-foreground))" />
    <path d="M280 100 L307 85 L334 92.5" fill="none" stroke={GREEN} strokeWidth="2" strokeLinejoin="round" />
    <path d="M280 110 L307 95 L334 80" fill="none" stroke={BLUE} strokeWidth="2" strokeLinejoin="round" />
    {[100, 85, 92.5].map((y, i) => <circle key={`a-${i}`} cx={280 + i * 27} cy={y} r="2.5" fill={GREEN} />)}
    {[110, 95, 80].map((y, i) => <circle key={`b-${i}`} cx={280 + i * 27} cy={y} r="2.5" fill={BLUE} />)}
    {ROWS.map(([month], i) => (
      <text key={month} x={280 + i * 27} y="142" textAnchor="middle" fontSize="8" fill="hsl(var(--muted-foreground))">{month}</text>
    ))}
    <Caption x={306}>Plot chosen columns</Caption>
  </svg>
);