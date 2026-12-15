'use client';

import { useEffect } from 'react';
import { startEngine } from './engine';

const DARK = '#121110';

// Renders nothing: the sections are static server HTML, and this brings them to life.
export default function StartEngine() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.v7');
    if (!root) return;
    const theme = document.querySelector('meta[name="theme-color"]');
    const before = theme?.getAttribute('content');
    theme?.setAttribute('content', DARK);
    const stop = startEngine(root);
    return () => { stop(); if (before) theme?.setAttribute('content', before); };
  }, []);
  return null;
}
