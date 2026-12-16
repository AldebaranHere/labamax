/**
 * JS mirror of the design tokens in src/index.css for surfaces that cannot
 * read CSS variables (recharts SVG attributes, <canvas> 2D context).
 * Keep in sync with :root primitives.
 */
export const CHART = {
  ink: '#080F1E',
  inkMuted: '#64748B',
  grid: '#EDF1F5',
  axis: '#CBD5E1',
  cursor: '#94A3B8',
  surface: '#FFFFFF',
  font: '"Plus Jakarta Sans", system-ui, sans-serif',
  fontDisplay: '"Plus Jakarta Sans", system-ui, sans-serif',

  // Monochrome blue scale for standard comparisons
  blue: {
    midnight: '#080F1E',
    ocean: '#172C58',
    electric: '#087DC1',
    glacier: '#72B9E7',
    ice: '#C5F3F8',
    mist: '#C9D6E3',
  },

  // Outcomes only
  profit: '#16A67A',
  profitInk: '#0B7A58',
  profitWash: '#E7F6F0',
  caution: '#E9A23B',
  cautionInk: '#8F5B0A',
  cautionWash: '#FDF3E1',
  loss: '#E25563',
  lossInk: '#B3283A',
  lossWash: '#FCECEE',
} as const;
