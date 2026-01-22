import { useTradingStore } from '../stores/tradingStore';

export function TickerInfo() {
  const { ticker } = useTradingStore();

  const formatPrice = (price: number | null) => {
    if (price === null) return '--';
    if (price >= 1000) return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (price >= 1) return price.toFixed(4);
    return price.toFixed(8);
  };

  const formatVolume = (volume: number | null) => {
    if (volume === null) return '--';
    if (volume >= 1_000_000_000) return `${(volume / 1_000_000_000).toFixed(2)}B`;
    if (volume >= 1_000_000) return `${(volume / 1_000_000).toFixed(2)}M`;
    if (volume >= 1_000) return `${(volume / 1_000).toFixed(2)}K`;
    return volume.toFixed(2);
  };

  return (
    <div className="flex items-center gap-6 px-4 py-2 bg-tv-bg-secondary border-b border-tv-bg-tertiary text-xs">
      <div className="flex items-center gap-2">
        <span className="text-tv-text-secondary">24h High:</span>
        <span className="text-tv-bullish font-medium">{formatPrice(ticker?.high ?? null)}</span>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-tv-text-secondary">24h Low:</span>
        <span className="text-tv-bearish font-medium">{formatPrice(ticker?.low ?? null)}</span>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-tv-text-secondary">24h Vol:</span>
        <span className="font-medium">{formatVolume(ticker?.volume ?? null)}</span>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-tv-text-secondary">Bid:</span>
        <span className="text-tv-bullish font-medium">{formatPrice(ticker?.bid ?? null)}</span>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-tv-text-secondary">Ask:</span>
        <span className="text-tv-bearish font-medium">{formatPrice(ticker?.ask ?? null)}</span>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-tv-text-secondary">Spread:</span>
        <span className="font-medium">
          {ticker?.bid && ticker?.ask
            ? ((ticker.ask - ticker.bid) / ticker.bid * 100).toFixed(4) + '%'
            : '--'}
        </span>
      </div>
    </div>
  );
}
