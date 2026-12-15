import type { Stage } from './stage';

// The receipt feeds out line by line, then gets stamped.
export function startPrinter({ $, on, wait, after, reduce }: Stage) {
  const paper = $('#paper'), feed = $('#feed'), stamp = $('#stamp'), till = $('#till');
  const d = new Date();
  $('#date').textContent = [d.getDate(), d.getMonth() + 1, d.getFullYear()].map((n) => String(n).padStart(2, '0')).join('/');
  let run = 0;

  async function print() {
    const me = ++run;
    stamp.classList.remove('on');
    const height = paper.offsetHeight;
    feed.style.height = `${height}px`;
    if (reduce) {
      paper.style.setProperty('--fed', `${height}px`);
      stamp.classList.add('on');
      return;
    }
    paper.style.transition = 'none';
    paper.style.setProperty('--fed', '0px');
    await wait(500);
    for (let fed = 0; fed < height;) {
      if (me !== run) return;
      fed = Math.min(height, fed + 22 + Math.random() * 8);
      paper.style.transition = 'transform .09s steps(3)';
      paper.style.setProperty('--fed', `${fed}px`);
      await wait(55 + Math.random() * 45);
    }
    await wait(350);
    if (me !== run) return;
    stamp.classList.add('on');
    after(430, () => { till.classList.add('shake'); after(320, () => till.classList.remove('shake')); });
  }

  void document.fonts.ready.then(print);
  on($('#reprint'), 'click', () => void print());
}
