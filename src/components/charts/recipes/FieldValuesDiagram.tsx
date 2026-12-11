import React from 'react';

/** Field Values: a clicked vector feature → its attribute values → a pie chart. */
const SLICES = [
  { label: 'forest', value: 45, color: 'hsl(var(--primary))' },
  { label: 'urban', value: 35, color: 'hsl(var(--primary) / 0.55)' },
  { label: 'water', value: 20, color: 'hsl(var(--primary) / 0.25)' },
];

const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  const p = (a: number) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${cx} ${cy} L${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1} Z`;
};

const Arrow: React.FC<{ x: number }> = ({ x }) => (
  <path d={`M${x} 100 h18 m-6 -5 l6 5 l-6 5`} fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" />
);

const Caption: React.FC<{ x: number; children: React.ReactNode }> = ({ x, children }) => (
  <text x={x} y="182" textAnchor="middle" fontSize="10" fill="hsl(var(--muted-foreground))">{children}</text>
);

export const FieldValuesDiagram: React.FC = () => {
  let a = 0;
  return (
    <svg viewBox="0 0 360 200" className="w-full h-auto" role="img"
      aria-label="Field Values: click a map feature, its attribute values are read and plotted as a chart">
      {/* 1. Map with a vector feature being clicked */}
      <rect x="8" y="40" width="96" height="120" rx="8" fill="hsl(var(--card))" stroke="hsl(var(--border))" />
      <path d="M20 70 L40 55 L60 62 L58 85 L30 92 Z" fill="none" stroke="hsl(var(--border))" />
      <path d="M44 100 L78 88 L94 110 L84 140 L52 146 L38 122 Z" fill="hsl(var(--primary) / 0.15)" stroke="hsl(var(--primary))" strokeWidth="2" />
      <path d="M64 114 l0 16 l4 -4 l3 7 l3 -1.5 l-3 -7 l5.5 0 Z" fill="hsl(var(--foreground))" stroke="hsl(var(--card))" strokeWidth="1" />
      <Caption x={56}>Click a feature</Caption>
      <Arrow x={110} />

      {/* 2. Feature attributes */}
      <rect x="134" y="52" width="96" height="96" rx="8" fill="hsl(var(--card))" stroke="hsl(var(--border))" />
      <text x="144" y="70" fontSize="10" fontWeight="600" fill="hsl(var(--foreground))">Attributes</text>
      <line x1="134" y1="78" x2="230" y2="78" stroke="hsl(var(--border))" />
      {SLICES.map((s, i) => (
        <g key={s.label}>
          <rect x="144" y={88 + i * 18} width="8" height="8" rx="2" fill={s.color} />
          <text x="157" y={96 + i * 18} fontSize="10" fill="hsl(var(--foreground))">{s.label}</text>
          <text x="222" y={96 + i * 18} fontSize="10" textAnchor="end" fill="hsl(var(--muted-foreground))">{s.value}%</text>
        </g>
      ))}
      <Caption x={182}>Values read from fields</Caption>
      <Arrow x={236} />

      {/* 3. Resulting chart */}
      <rect x="260" y="52" width="92" height="96" rx="8" fill="hsl(var(--card))" stroke="hsl(var(--border))" />
      {SLICES.map((s) => {
        const a0 = a; a += (s.value / 100) * 2 * Math.PI;
        return <path key={s.label} d={arc(306, 100, 32, a0, a)} fill={s.color} stroke="hsl(var(--card))" strokeWidth="1.5" />;
      })}
      <Caption x={306}>Plotted as a chart</Caption>
    </svg>
  );
};
