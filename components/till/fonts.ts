import { Bricolage_Grotesque, JetBrains_Mono } from 'next/font/google';

// The homepage's two typefaces, shared so other pages in the same design load the same files.
const display = Bricolage_Grotesque({ subsets: ['latin'], axes: ['opsz'], variable: '--font-display', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

export const FONT_VARS = `${display.variable} ${mono.variable}`;
