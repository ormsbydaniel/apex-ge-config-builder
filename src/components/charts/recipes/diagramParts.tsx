import React from 'react';

/** Shared drawing parts for the chart recipe diagrams. */

export const CardFrame: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => (
  <rect x={x} y={y} width={w} height={h} rx="8" fill="hsl(var(--card))" stroke="hsl(var(--border))" />
);

export const Arrow: React.FC<{ x: number }> = ({ x }) => (
  <path d={`M${x} 100 h18 m-6 -5 l6 5 l-6 5`} fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" />
);

export const Caption: React.FC<{ x: number; children: React.ReactNode }> = ({ x, children }) => (
  <text x={x} y="182" textAnchor="middle" fontSize="10" fill="hsl(var(--muted-foreground))">{children}</text>
);
