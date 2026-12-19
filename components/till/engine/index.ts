import { startFooter, startInk, startMenu, startModes, startPausing, startReveals, startScrollProgress } from './chrome';
import { startSheet } from './hero';
import { startPaper } from './paper';
import { startPrinter } from './print';
import { startBadges, startLocalTime, startTyping } from './profile';
import { startChecklist, startMap, startPiano, startRouter, startScan, startVision } from './projects';
import { createStage, type Stage } from './stage';
import { startStack } from './stack';
import { startTerminal } from './terminal';
import { startTilt } from './tilt';

export const SCENES: ((stage: Stage) => void)[] = [
  startSheet, startLocalTime, startTyping, startBadges, startTilt,
  startMap, startChecklist, startPiano, startRouter, startVision, startScan, startStack, startScrollProgress, startInk, startFooter,
];

// Starts everything and returns the function that stops it all.
export function startEngine(root: HTMLElement): () => void {
  const stage = createStage(root);
  startReveals(stage); // first, so content is visible even if a scene fails
  const stopPaper = startPaper(stage);
  startPrinter(stage);
  const closeMenu = startMenu(stage);
  startPausing(stage);
  startTerminal(stage, startModes(stage));
  for (const start of SCENES) {
    try { start(stage); } catch (error) { console.error('Homepage scene failed to start', error); }
  }
  return () => { stopPaper(); closeMenu(); stage.dispose(); };
}
