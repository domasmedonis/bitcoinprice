# Bitcoin / USD

A real-time Bitcoin price dashboard built with React and Vite. It displays the current BTC/USD price, 24-hour change, market capitalization, trading volume, and price history from CoinGecko.

![Bitcoin price dashboard screenshot](./site-preview.png)

## Features

- Live Bitcoin price and 24-hour market statistics
- Interactive 1-day, 1-week, 1-month, and 3-month price history
- Automatic refresh every 60 seconds, with a manual refresh button
- Responsive layout for desktop and mobile

## Run locally

Requires Node.js and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173/`.

## Build

```bash
npm run build
```

Market data is provided by the public CoinGecko API. No API key is required.
