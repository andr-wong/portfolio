import { Bricolage_Grotesque, JetBrains_Mono } from 'next/font/google';
import StartEngine from './StartEngine';
import Chrome from './sections/Chrome';
import Claim from './sections/Claim';
import DayJobs from './sections/DayJobs';
import Hero from './sections/Hero';
import Ledger from './sections/Ledger';
import Receipts from './sections/Receipts';
import Retired from './sections/Retired';
import Stack from './sections/Stack';
import TopNav from './sections/TopNav';
import './till.css';
import './mobile.css';

const display = Bricolage_Grotesque({ subsets: ['latin'], axes: ['opsz'], variable: '--font-display', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

export default function TillPage() {
  return (
    <div className={`v7 ${display.variable} ${mono.variable}`} data-by="app" data-acc="orange">
      <noscript><style>{'.v7 .rv{opacity:1;transform:none;filter:none}.v7 .paper{transform:none}'}</style></noscript>
      <TopNav />
      <main>
        <Hero />
        <Receipts />
        <Retired />
        <Stack />
        <DayJobs />
        <Ledger />
        <Claim />
      </main>
      <Chrome />
      <StartEngine />
    </div>
  );
}
