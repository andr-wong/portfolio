'use client';

import { useState, type FormEvent } from 'react';
import { vars } from './vars';

const FREQUENCIES = ['daily', 'weekly', 'every month-end'] as const;
const MAX_JOB_LENGTH = 1800; // the API caps the whole message at 2000
const FALLBACK = 'That did not send. Try again, or find me on LinkedIn.';

type Status = 'idle' | 'sending' | 'sent' | 'error';

export default function ClaimForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const field = (name: string) => String(data.get(name) ?? '').trim();
    setStatus('sending');
    setError('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: field('name'),
          email: field('email'),
          message: `Done by hand: ${field('job')}\nHow often: ${field('often')}`,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? FALLBACK);
        setStatus('error');
        return;
      }
      setStatus('sent');
    } catch (cause) {
      console.error('Claim form failed to send', cause);
      setError(FALLBACK);
      setStatus('error');
    }
  }

  return (
    <form className="form rv" style={vars({ '--d': '2' })} onSubmit={submit}>
      <h3 className="form-title">NEW CLAIM <span>{status === 'sent' ? 'LODGED' : 'DRAFT'}</span></h3>
      {status === 'sent' ? (
        <p className="sent" role="status">Got it. I&apos;ll get back to you soon.</p>
      ) : (
        <>
          <div className="field"><label htmlFor="cl-name">FROM</label><input id="cl-name" name="name" autoComplete="name" maxLength={200} required placeholder="your name" /></div>
          <div className="field"><label htmlFor="cl-email">REPLY TO</label><input id="cl-email" name="email" type="email" autoComplete="email" maxLength={320} required placeholder="you@work.com" /></div>
          <div className="field"><label htmlFor="cl-job">THE JOB YOUR TEAM STILL DOES BY HAND</label><textarea id="cl-job" name="job" rows={2} maxLength={MAX_JOB_LENGTH} required placeholder="matching invoices to POs" /></div>
          <fieldset className="field">
            <legend>HOW OFTEN</legend>
            <div className="boxes">
              {FREQUENCIES.map((f) => (
                <label key={f}><input type="radio" name="often" value={f} defaultChecked={f === 'weekly'} /><span>{f}</span></label>
              ))}
            </div>
          </fieldset>
          {status === 'error' && <p className="form-error" role="alert">{error}</p>}
          <button className="btn send" type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Send to Andrew ›'}</button>
        </>
      )}
    </form>
  );
}
