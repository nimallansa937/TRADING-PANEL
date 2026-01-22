import { useEffect, useState } from 'react';
import { ChevronDown, Wifi, WifiOff, TrendingUp, TrendingDown } from 'lucide-react';
import { useTradingStore } from '../stores/tradingStore';
import { fetchExchanges, fetchSymbols, fetchOHLCV } from '../services/api';
import { TIMEFRAMES, type TimeFrame } from '../types/trading';

// Exchange logo URLs
const EXCHANGE_ICONS: Record<string, string> = {
  binance: 'https://cryptologos.cc/logos/binance-coin-bnb-logo.png',
  coinbase: 'https://cryptologos.cc/logos/usd-coin-usdc-logo.png',
  kraken: 'https://assets.kraken.com/marketing/web/icons/sym-kraken_colored.svg',
  bybit: 'https://cryptologos.cc/logos/bybit-bit-logo.png',
  okx: 'https://cryptologos.cc/logos/okb-okb-logo.png',
  kucoin: 'https://cryptologos.cc/logos/kucoin-token-kcs-logo.png',
};

// Get crypto icon URL from CryptoCompare
function getCryptoIconUrl(symbol: string): string {
  const base = symbol.split('/')[0].toUpperCase().replace(/[^A-Z0-9]/g, '');
  return `https://cryptocompare.com/media/37746251/${base.toLowerCase()}.png`;
}

// Fallback icon component
function CryptoIcon({ symbol, size = 20 }: { symbol: string; size?: number }) {
  const [error, setError] = useState(false);
  const base = symbol.split('/')[0];

  if (error) {
    return (
      <div
        className="flex items-center justify-center rounded-full bg-tv-bg-tertiary text-xs font-bold"
        style={{ width: size, height: size }}
      >
        {base.slice(0, 2)}
      </div>
    );
  }

  return (
    <img
      src={getCryptoIconUrl(symbol)}
      alt={base}
      width={size}
      height={size}
      className="rounded-full"
      onError={() => setError(true)}
    />
  );
}

// Exchange icon component
function ExchangeIcon({ exchangeId, size = 20 }: { exchangeId: string; size?: number }) {
  const [error, setError] = useState(false);

  if (error || !EXCHANGE_ICONS[exchangeId]) {
    return (
      <div
        className="flex items-center justify-center rounded-full bg-tv-accent text-xs font-bold text-white"
        style={{ width: size, height: size }}
      >
        {exchangeId.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={EXCHANGE_ICONS[exchangeId]}
      alt={exchangeId}
      width={size}
      height={size}
      className="rounded-full"
      onError={() => setError(true)}
    />
  );
}

export function Toolbar() {
  const {
    exchange,
    symbol,
    timeframe,
    ticker,
    exchanges,
    symbols,
    isConnected,
    setExchange,
    setSymbol,
    setTimeframe,
    setExchanges,
    setSymbols,
    setCandles,
    setLoading,
    setError,
  } = useTradingStore();

  const [showExchangeDropdown, setShowExchangeDropdown] = useState(false);
  const [showSymbolDropdown, setShowSymbolDropdown] = useState(false);
  const [symbolSearch, setSymbolSearch] = useState('');

  // Fetch exchanges on mount
  useEffect(() => {
    fetchExchanges()
      .then(setExchanges)
      .catch((e) => setError(e.message));
  }, [setExchanges, setError]);

  // Fetch symbols when exchange changes
  useEffect(() => {
    if (exchange) {
      setLoading(true);
      fetchSymbols(exchange)
        .then((syms) => {
          setSymbols(syms);
          // Set default symbol if current one doesn't exist
          if (!syms.find((s) => s.symbol === symbol)) {
            const defaultSymbol = syms.find((s) => s.symbol === 'BTC/USDT');
            if (defaultSymbol) {
              setSymbol(defaultSymbol.symbol);
            } else if (syms.length > 0) {
              setSymbol(syms[0].symbol);
            }
          }
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }
  }, [exchange, symbol, setSymbols, setSymbol, setLoading, setError]);

  // Fetch initial OHLCV data when symbol/timeframe changes
  useEffect(() => {
    if (exchange && symbol) {
      setLoading(true);
      fetchOHLCV(exchange, symbol, timeframe, 500)
        .then(setCandles)
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }
  }, [exchange, symbol, timeframe, setCandles, setLoading, setError]);

  const handleExchangeSelect = (exchangeId: string) => {
    setExchange(exchangeId);
    setShowExchangeDropdown(false);
  };

  const handleSymbolSelect = (sym: string) => {
    setSymbol(sym);
    setShowSymbolDropdown(false);
    setSymbolSearch('');
  };

  const handleTimeframeSelect = (tf: TimeFrame) => {
    setTimeframe(tf);
  };

  const filteredSymbols = symbols.filter((s) =>
    s.symbol.toLowerCase().includes(symbolSearch.toLowerCase())
  );

  const priceChange = ticker?.percentage ?? 0;
  const isPositive = priceChange >= 0;

  const formatPrice = (price: number | null) => {
    if (price === null) return '--';
    if (price >= 1000) return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (price >= 1) return price.toFixed(4);
    return price.toFixed(8);
  };

  const selectedExchange = exchanges.find((e) => e.id === exchange);

  return (
    <div className="flex items-center gap-4 px-4 h-12 bg-tv-bg-secondary border-b border-tv-bg-tertiary">
      {/* Exchange Selector */}
      <div className="relative">
        <button
          onClick={() => setShowExchangeDropdown(!showExchangeDropdown)}
          className="flex items-center gap-2 px-3 py-1.5 bg-tv-bg-tertiary hover:bg-opacity-80 rounded text-sm transition-colors"
        >
          <ExchangeIcon exchangeId={exchange} size={18} />
          <span>{selectedExchange?.name || 'Select Exchange'}</span>
          <ChevronDown size={14} />
        </button>

        {showExchangeDropdown && (
          <div className="absolute top-full left-0 mt-1 w-40 bg-tv-bg-secondary border border-tv-bg-tertiary rounded shadow-lg z-50">
            {exchanges.map((ex) => (
              <button
                key={ex.id}
                onClick={() => handleExchangeSelect(ex.id)}
                className={`w-full px-3 py-2 text-left text-sm hover:bg-tv-bg-tertiary transition-colors flex items-center gap-2 ${
                  ex.id === exchange ? 'text-tv-accent' : ''
                }`}
              >
                <ExchangeIcon exchangeId={ex.id} size={18} />
                {ex.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Symbol Selector */}
      <div className="relative">
        <button
          onClick={() => setShowSymbolDropdown(!showSymbolDropdown)}
          className="flex items-center gap-2 px-3 py-1.5 bg-tv-bg-tertiary hover:bg-opacity-80 rounded text-sm font-semibold transition-colors"
        >
          <CryptoIcon symbol={symbol} size={20} />
          <span>{symbol}</span>
          <ChevronDown size={14} />
        </button>

        {showSymbolDropdown && (
          <div className="absolute top-full left-0 mt-1 w-56 bg-tv-bg-secondary border border-tv-bg-tertiary rounded shadow-lg z-50">
            <div className="p-2 border-b border-tv-bg-tertiary">
              <input
                type="text"
                placeholder="Search symbols..."
                value={symbolSearch}
                onChange={(e) => setSymbolSearch(e.target.value)}
                autoFocus
                className="w-full px-2 py-1.5 bg-tv-bg-primary border border-tv-bg-tertiary rounded text-sm focus:outline-none focus:border-tv-accent"
              />
            </div>
            <div className="max-h-64 overflow-y-auto">
              {filteredSymbols.length === 0 ? (
                <div className="px-3 py-4 text-center text-sm text-tv-text-secondary">
                  {symbols.length === 0 ? 'Loading symbols...' : 'No symbols found'}
                </div>
              ) : (
                filteredSymbols.map((s) => (
                  <button
                    key={s.symbol}
                    onClick={() => handleSymbolSelect(s.symbol)}
                    className={`w-full px-3 py-2 text-left text-sm hover:bg-tv-bg-tertiary transition-colors flex items-center gap-2 ${
                      s.symbol === symbol ? 'text-tv-accent' : ''
                    }`}
                  >
                    <CryptoIcon symbol={s.symbol} size={18} />
                    <span>
                      <span className="font-medium">{s.base}</span>
                      <span className="text-tv-text-secondary">/{s.quote}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Price Display */}
      <div className="flex items-center gap-3 px-3">
        <span className="text-lg font-semibold">{formatPrice(ticker?.last ?? null)}</span>
        <div className={`flex items-center gap-1 text-sm ${isPositive ? 'text-tv-bullish' : 'text-tv-bearish'}`}>
          {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          <span>{isPositive ? '+' : ''}{priceChange.toFixed(2)}%</span>
        </div>
      </div>

      {/* Timeframe Selector */}
      <div className="flex items-center gap-1 ml-auto">
        {TIMEFRAMES.map((tf) => (
          <button
            key={tf.value}
            onClick={() => handleTimeframeSelect(tf.value)}
            className={`px-3 py-1 text-sm rounded transition-colors ${
              timeframe === tf.value
                ? 'bg-tv-accent text-white'
                : 'hover:bg-tv-bg-tertiary text-tv-text-secondary'
            }`}
          >
            {tf.label}
          </button>
        ))}
      </div>

      {/* Connection Status */}
      <div className="flex items-center gap-2 ml-4">
        {isConnected ? (
          <div className="flex items-center gap-1 text-tv-bullish">
            <Wifi size={14} />
            <span className="text-xs">Live</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 text-tv-bearish">
            <WifiOff size={14} />
            <span className="text-xs">Offline</span>
          </div>
        )}
      </div>
    </div>
  );
}
