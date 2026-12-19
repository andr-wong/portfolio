import { FONT_VARS } from './fonts';
import StartEngine from './StartEngine';
import Chrome from './sections/Chrome';
import Claim from './sections/Claim';
import DayJobs from './sections/DayJobs';
import Hero from './sections/Hero';
import Ledger from './sections/Ledger';
import Profile from './sections/Profile';
import Retired from './sections/Retired';
import Stack from './sections/Stack';
import TopNav from './sections/TopNav';
import './till.css';
import './mobile.css';

export default function TillPage() {
  return (
    <div className={`v7 ${FONT_VARS}`} data-by="app" data-acc="orange">
      <noscript><style>{'.v7 .rv{opacity:1;transform:none;filter:none}.v7 .paper{transform:none}'}</style></noscript>
      <TopNav />
      <main>
        <Hero />
        <Profile />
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
