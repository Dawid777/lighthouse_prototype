import { useEffect, useState } from 'react';

// A ?screen= preset is used up on first read, so moving around the page afterwards starts clean.
const used = new Set();
export function usePreset(key, preset) {
  const [p] = useState(() => { if (!preset || used.has(key)) return {}; used.add(key); return preset; });
  return p;
}

// Desktop from 1024 up (SR-276): tables and the Sidebar; below it the grouped lists and the TopBar.
export function useWide() {
  const q = '(min-width: 1024px)';
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => { const mq = window.matchMedia(q); const on = () => setM(mq.matches); mq.addEventListener('change', on); return () => mq.removeEventListener('change', on); }, []);
  return m;
}

// A media query as state (the table widths: Tables B2 draws a table from 768, SR-082 a GridList on a phone).
export function useMedia(q) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => { const mq = window.matchMedia(q); const on = () => setM(mq.matches); mq.addEventListener('change', on); return () => mq.removeEventListener('change', on); }, [q]);
  return m;
}
