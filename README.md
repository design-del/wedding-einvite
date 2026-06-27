# InsightLens

A clean, original **influencer analytics dashboard** — a re-imagined interface inspired by the
kind of free creator-analysis tools you find on platforms like HypeAuditor, rebuilt with its own
design language (modern light UI, violet/mint accent, no build step).

> Demo concept only. All numbers are generated client-side for illustration — InsightLens is **not**
> affiliated with any analytics provider and pulls no real data from any social network.

## Features

- 🔎 **Analyze any handle** across Instagram / YouTube / TikTok (deterministic demo data per username)
- 🎯 **Audience Quality Score** animated gauge
- 📊 **Key metrics** — engagement rate (vs niche benchmark), avg likes, avg comments, est. reach
- 🛡️ **Audience authenticity** breakdown (real / influencers / mass followers / suspicious)
- 👥 **Demographics** — gender split & age distribution
- 🌍 **Geography** — top countries & cities
- 📈 **Follower growth** chart (12 months)
- 🖼️ **Recent content** grid
- 🕸️ **Benchmark radar** — creator vs niche average
- 📱 Fully responsive with a collapsible sidebar

## Tech

Plain **HTML + CSS + JavaScript** — no framework, no build step.
[Chart.js](https://www.chartjs.org/) (via CDN) powers the charts; avatars via DiceBear.

## Run locally

It's a static site — just open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

(Charts and avatar images load from a CDN, so an internet connection is needed.)

## Project structure

```
index.html             # markup + layout
assets/css/style.css   # design system & components
assets/js/data.js      # deterministic demo-data generator
assets/js/app.js       # UI controller, charts, interactions
```

## Try it

Use the sample chips in the search bar — `emma.rivera`, `techwithkai`, `foodie.nora` — or type
any username to generate a fresh report.
