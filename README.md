This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Travel map (`/travel`)

The travel pages are a photo map built on Mapbox GL JS. Without a token, with reduced motion on, or without WebGL they show a plain list of albums and photos instead; the browser console says why with a `[travel] map off: …` line.

- **Token.** Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_MAPBOX_TOKEN` to a Mapbox *public* token (`pk.…`), URL-restricted in the Mapbox dashboard to the site's domains plus `http://localhost:3000`. It is inlined at build time, so restart `bun dev` or rebuild after changing it. Never commit a real token.
- **Data.** `bun run travel:build` regenerates `content/travel/travel.json` from the sample fixture in `scripts/travel/fixtures/sample.ts`. The file is validated when the site builds, so a malformed one fails the build.
- **Phase 1.** The pages hold sample data only, are `noindex`, and nothing on the site links to them yet.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
