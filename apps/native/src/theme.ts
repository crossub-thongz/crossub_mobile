/** Light shell from the inspection app demo. Top-level menus only. */
export const shell = {
  bg: '#f4f7f5',
  white: '#ffffff',
  surface: '#f8faf9',
  line: '#e4eae7',
  ink: '#17211e',
  muted: '#71807a',
  green: '#08a982',
  greenDark: '#087e63',
  greenSoft: '#e7f7f1',
  amber: '#a76514',
  amberSoft: '#fff5e6',
  blue: '#316fc4',
  blueSoft: '#edf4ff',
  red: '#c2484e',
  redSoft: '#fff0f0',
  track: '#f1f5f3',
  datebox: '#f0f5f2',
} as const;

/** Same light shell as Home, used by every signed-in screen. */
export const colors = {
  background: shell.white,
  card: shell.white,
  border: shell.line,
  text: shell.ink,
  muted: shell.muted,
  primary: shell.green,
  primaryFg: '#ffffff',
  destructive: shell.red,
  amber: shell.amber,
  amberBg: shell.amberSoft,
  amberBorder: '#f0d8b0',
  blue: shell.blue,
  red: shell.red,
  secondary: shell.track,
} as const;

/**
 * Admin inspection module swatches (Daniel Zhou): Entry blue, Final orange,
 * Routine teal, Open purple.
 */
export const inspectionTypeTone = {
  ingoing: { text: '#2563EB', bg: '#E8EEFC' },
  outgoing: { text: '#EA580C', bg: '#FDE8DC' },
  routine: { text: '#0891B2', bg: '#E6F6F9' },
  open: { text: '#7C3AED', bg: '#F3EBFD' },
  tribunal: { text: shell.red, bg: shell.redSoft },
} as const;

export const poolAccent = {
  routine: { text: '#34d399', tileBg: 'rgba(16,185,129,0.1)', tileBorder: 'rgba(16,185,129,0.5)' },
  open: { text: '#38bdf8', tileBg: 'rgba(14,165,233,0.1)', tileBorder: 'rgba(14,165,233,0.5)' },
  ingoing: { text: '#fb923c', tileBg: 'rgba(249,115,22,0.1)', tileBorder: 'rgba(249,115,22,0.5)' },
  outgoing: { text: '#fdba74', tileBg: 'rgba(251,146,60,0.1)', tileBorder: 'rgba(251,146,60,0.5)' },
  tribunal: { text: '#fb7185', tileBg: 'rgba(244,63,94,0.1)', tileBorder: 'rgba(244,63,94,0.5)' },
} as const;

export const typeAccent = {
  routine: { text: '#34d399', bar: '#34d399', badgeBg: '#10b981', tileBg: 'rgba(16,185,129,0.1)', tileBorder: 'rgba(16,185,129,0.5)' },
  open: { text: '#38bdf8', bar: '#38bdf8', badgeBg: '#0ea5e9', tileBg: 'rgba(14,165,233,0.1)', tileBorder: 'rgba(14,165,233,0.5)' },
  ingoing: { text: '#38bdf8', bar: '#38bdf8', badgeBg: '#0ea5e9', tileBg: 'rgba(249,115,22,0.1)', tileBorder: 'rgba(249,115,22,0.5)', pool: '#fb923c' },
  outgoing: { text: '#a78bfa', bar: '#a78bfa', badgeBg: '#8b5cf6', tileBg: 'rgba(251,146,60,0.1)', tileBorder: 'rgba(251,146,60,0.5)', pool: '#fdba74' },
  tribunal: { text: '#fb7185', bar: '#fb7185', badgeBg: '#f43f5e', tileBg: 'rgba(244,63,94,0.1)', tileBorder: 'rgba(244,63,94,0.5)' },
} as const;
