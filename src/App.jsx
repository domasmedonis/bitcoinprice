import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, Bitcoin, Clock3, RefreshCw } from 'lucide-react';

const ranges = [
  { label: '1D', days: 1 },
  { label: '1W', days: 7 },
  { label: '1M', days: 30 },
  { label: '3M', days: 90 },
];

const money = (value, digits = 2) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);

const compactMoney = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 2,
  }).format(value);

function PriceTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="chart-tooltip">
      <span>{new Date(label).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })}</span>
      <strong>{money(payload[0].value)}</strong>
    </div>
  );
}

export default function App() {
  const [range, setRange] = useState(ranges[0]);
  const [market, setMarket] = useState(null);
  const [history, setHistory] = useState([]);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    let firstRequest = true;

    async function loadMarket() {
      if (firstRequest) setLoading(true);
      else setRefreshing(true);

      try {
        const [priceResponse, chartResponse] = await Promise.all([
          fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true&include_market_cap=true&include_24hr_vol=true'),
          fetch(`https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=usd&days=${range.days}`),
        ]);

        if (!priceResponse.ok || !chartResponse.ok) {
          throw new Error('Market data is temporarily unavailable. Please try again shortly.');
        }

        const [priceData, chartData] = await Promise.all([
          priceResponse.json(),
          chartResponse.json(),
        ]);
        const bitcoin = priceData.bitcoin;

        if (!bitcoin?.usd || !Array.isArray(chartData.prices)) {
          throw new Error('The market data response was incomplete. Please refresh to try again.');
        }

        if (mounted) {
          setMarket({
            price: bitcoin.usd,
            change: bitcoin.usd_24h_change ?? 0,
            cap: bitcoin.usd_market_cap ?? 0,
            volume: bitcoin.usd_24h_vol ?? 0,
          });
          setHistory(chartData.prices.map(([time, value]) => ({ time, value })));
          setUpdatedAt(new Date());
          setError('');
        }
      } catch (requestError) {
        if (mounted) setError(requestError.message || 'Could not load market data. Check your connection and retry.');
      } finally {
        if (mounted) {
          setLoading(false);
          setRefreshing(false);
        }
        firstRequest = false;
      }
    }

    loadMarket();
    const intervalId = window.setInterval(loadMarket, 60_000);

    return () => {
      mounted = false;
      window.clearInterval(intervalId);
    };
  }, [range]);

  const positive = (market?.change ?? 0) >= 0;
  const firstPrice = history[0]?.value ?? 0;
  const lastPrice = history.at(-1)?.value ?? 0;
  const chartPositive = lastPrice >= firstPrice;
  const chartColor = chartPositive ? '#b7ef72' : '#f07868';

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Fieldnotes home">
          <span className="brand-mark"><span /></span>
          <span>fieldnotes<span className="brand-period">.</span></span>
        </a>
        <div className="topbar-right">
          <span className="live-indicator"><span className="live-dot" /> 24/7 MARKET</span>
          <span className="topbar-divider" />
          <span className="topbar-date">{new Date().toLocaleDateString('en-US', {
            weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
          })}</span>
        </div>
      </header>

      <section className="intro" id="top">
        <div className="eyebrow"><span className="eyebrow-line" /> DIGITAL ASSETS <span className="eyebrow-slash">/</span> MARKET WATCH</div>
        <h1>Bitcoin <span>in focus.</span></h1>
        <p className="intro-copy">A clear-eyed look at the world's most followed digital asset.</p>
      </section>

      <section className="market-layout" aria-label="Bitcoin market data">
        <div className="price-panel">
          <div className="asset-heading">
            <div className="asset-icon"><Bitcoin size={24} strokeWidth={1.8} /></div>
            <div>
              <div className="asset-name">Bitcoin <span className="asset-ticker">BTC</span></div>
              <div className="asset-pair">Bitcoin / U.S. Dollar</div>
            </div>
            <div className="asset-rank">#01</div>
          </div>

          <div className="price-block" aria-live="polite">
            <div className="price-label">CURRENT PRICE <span>USD</span></div>
            {loading && !market ? (
              <div className="price-skeleton" aria-label="Loading current price" />
            ) : (
              <div className="price-value">{market ? money(market.price) : '—'}</div>
            )}
            <div className={`price-change ${positive ? 'is-positive' : 'is-negative'}`}>
              {positive ? <ArrowUpRight size={17} /> : <ArrowDownRight size={17} />}
              <span>{Math.abs(market?.change ?? 0).toFixed(2)}%</span>
              <span className="change-caption">past 24 hours</span>
            </div>
          </div>

          {error && (
            <div className="error-message" role="alert">
              <span>{error}</span>
              <button className="retry-button" onClick={() => setRange({ ...range })}>Retry</button>
            </div>
          )}

          <div className="market-stats">
            <div className="stat-item">
              <span className="stat-label">MARKET CAP</span>
              <strong>{market ? compactMoney(market.cap) : '—'}</strong>
            </div>
            <div className="stat-item">
              <span className="stat-label">24H VOLUME</span>
              <strong>{market ? compactMoney(market.volume) : '—'}</strong>
            </div>
          </div>
        </div>

        <section className="chart-panel" aria-label={`Bitcoin price chart, ${range.label}`}>
          <div className="chart-header">
            <div>
              <div className="section-label">PRICE HISTORY</div>
              <div className={`chart-range-value ${chartPositive ? 'is-positive-text' : 'is-negative-text'}`}>
                {history.length ? `${chartPositive ? '+' : ''}${((lastPrice / firstPrice - 1) * 100).toFixed(2)}%` : '—'}
                <span> this {range.label === '1D' ? 'day' : range.label === '1W' ? 'week' : range.label === '1M' ? 'month' : 'quarter'}</span>
              </div>
            </div>
            <div className="range-tabs" role="group" aria-label="Chart time range">
              {ranges.map((item) => (
                <button
                  className={range.label === item.label ? 'range-tab is-active' : 'range-tab'}
                  key={item.label}
                  onClick={() => setRange(item)}
                  aria-pressed={range.label === item.label}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="chart-wrap">
            {history.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history} margin={{ top: 16, right: 4, bottom: 0, left: 4 }}>
                  <defs>
                    <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chartColor} stopOpacity={0.19} />
                      <stop offset="100%" stopColor={chartColor} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#292d28" strokeDasharray="3 5" />
                  <XAxis
                    dataKey="time"
                    tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', {
                      month: 'short', day: 'numeric',
                    })}
                    tick={{ fill: '#858a80', fontSize: 11, fontFamily: 'DM Mono' }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={44}
                    dy={9}
                  />
                  <YAxis
                    orientation="right"
                    domain={['auto', 'auto']}
                    tickFormatter={(value) => compactMoney(value)}
                    tick={{ fill: '#858a80', fontSize: 10, fontFamily: 'DM Mono' }}
                    axisLine={false}
                    tickLine={false}
                    width={63}
                    tickCount={5}
                  />
                  <Tooltip content={<PriceTooltip />} cursor={{ stroke: '#777d72', strokeDasharray: '3 4' }} />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke={chartColor}
                    strokeWidth={2}
                    fill="url(#priceFill)"
                    activeDot={{ r: 4, fill: chartColor, stroke: '#101210', strokeWidth: 2 }}
                    animationDuration={500}
                    isAnimationActive
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="chart-loading">{loading ? 'Loading market history…' : 'Price history will appear here.'}</div>
            )}
          </div>

          <div className="chart-footer">
            <span className="chart-source">SOURCE <strong>COINGECKO</strong></span>
            <span className="updated-at"><Clock3 size={13} /> {updatedAt ? `UPDATED ${updatedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}` : 'WAITING FOR DATA'}</span>
            <button
              className={`refresh-button ${refreshing ? 'is-refreshing' : ''}`}
              onClick={() => setRange({ ...range })}
              disabled={refreshing}
              aria-label="Refresh market data"
              title="Refresh market data"
            >
              <RefreshCw size={14} />
            </button>
          </div>
        </section>
      </section>

      <footer className="page-footer">
        <span>Market data is for informational purposes only.</span>
        <span>Prices refresh automatically every 60 seconds.</span>
      </footer>
    </main>
  );
}
