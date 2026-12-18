# UK Market Localization Engine

A web tool for Pakistani fashion brands that want to sell to UK customers. You give it a website URL. It reads the site's public pages, asks Claude to score them on nine trust dimensions, and shows what is missing along with replacement copy the brand can adapt.

**Site:** https://service-one-green.vercel.app

> **Status (checked 18 December 2026):** the page loads, but live analysis does not work. The API returned a 500 error in testing. The model set in the code, `claude-sonnet-4-5`, was retired on 30 November 2026, which is the likely cause. When the API fails, the page shows a built-in **sample report** under the brand's name. Its scores and findings are not real.

## How it works

1. The form sends a website URL, plus an optional Instagram handle and brand name, to `/api/analyse`.
2. The function fetches the homepage and up to five other pages. Links found in the site's navigation come first, then a list of common paths such as `/pages/shipping` and `/policies/refund-policy`. Each fetch times out after 3 seconds.
3. Cheerio strips the HTML to text: up to 3,000 characters from the homepage and 2,000 from each other page.
4. One Claude request asks for scores, problems and rewritten copy as JSON. If the reply is not clean JSON, the code tries the outermost `{...}` block instead.
5. The page shows the overall score, a verdict and a card per dimension. The report can be saved as a PDF.

## Scoring dimensions

Each is scored from 1 to 10:

1. Tone and communication style
2. Pricing and currency clarity (GBP)
3. Delivery information
4. Social proof and reviews
5. Returns and refund policy, checked against a 14-day return requirement
6. Payment trust signals
7. After-sale support
8. Value narrative
9. Overall brand image

## Stack

Plain HTML, CSS and JavaScript; a Node.js serverless function on Vercel; Cheerio and node-fetch; the Anthropic SDK; html2pdf.js from a CDN.

## Setup

There is no standalone server in the repo. Run it with the [Vercel CLI](https://vercel.com/docs/cli), which needs a Vercel account:

```bash
git clone https://github.com/aca22akn/Localization-Engine.git
cd Localization-Engine
npm install
echo "ANTHROPIC_API_KEY=your-key-here" > .env
npx vercel dev
```

Set `CLAUDE_MODEL` in `api/analyse.js` to a current model first. Opening `index.html` directly only shows the sample report.

## Limitations

- Scores and the returns check are one model's judgement, not a measurement or legal advice.
- It reads static HTML only, so content rendered by JavaScript is missed.
- The Instagram handle is passed to the model as text. No Instagram content is fetched.
- The loading steps run on a timer and do not track real progress.
- There are no automated tests.

## Contributors

[mov1c](https://github.com/mov1c) and [aca22akn](https://github.com/aca22akn)
