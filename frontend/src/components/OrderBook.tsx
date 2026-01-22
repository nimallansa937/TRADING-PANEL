import { useEffect, useState } from 'react';
import { useTradingStore } from '../stores/tradingStore';
import { useOrderStore } from '../stores/orderStore';
import { fetchOrderBook } from '../services/api';
import type { OrderBook as OrderBookType } from '../types/trading';

interface OrderBookProps {
  onPriceClick?: (price: number, side: 'buy' | 'sell') => void;
}

export function OrderBook({ onPriceClick }: OrderBookProps) {
  const { exchange, symbol } = useTradingStore();
  const { setOrderPrice, setSelectedSide, setSelectedOrderType } = useOrderStore();
  const [orderbook, setOrderbook] = useState<OrderBookType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hoveredPrice, setHoveredPrice] = useState<number | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadOrderbook = async () => {
      try {
        const data = await fetchOrderBook(exchange, symbol, 15);
        if (isMounted) {
          setOrderbook(data);
          setIsLoading(false);
        }
      } catch (e) {
        console.error('Failed to fetch orderbook:', e);
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadOrderbook();

    // Refresh every 2 seconds
    const interval = setInterval(loadOrderbook, 2000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [exchange, symbol]);

  const formatPrice = (price: number) => {
    if (price >= 1000) return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (price >= 1) return price.toFixed(4);
    return price.toFixed(8);
  };

  const formatAmount = (amount: number) => {
    if (amount >= 1000) return amount.toFixed(2);
    if (amount >= 1) return amount.toFixed(4);
    return amount.toFixed(6);
  };

  // DOM Order Placement - click on ask to buy, click on bid to sell
  const handlePriceClick = (price: number, isAsk: boolean) => {
    // Set the price in the order form
    setOrderPrice(price);
    // Set order type to limit
    setSelectedOrderType('limit');
    // Clicking on ask = buy at that price, clicking on bid = sell at that price
    setSelectedSide(isAsk ? 'buy' : 'sell');

    // Call external handler if provided
    if (onPriceClick) {
      onPriceClick(price, isAsk ? 'buy' : 'sell');
    }
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-tv-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!orderbook) {
    return (
      <div className="h-full flex items-center justify-center text-tv-text-secondary text-sm">
        No orderbook data
      </div>
    );
  }

  // Calculate max volume for visualization
  const maxBidAmount = Math.max(...orderbook.bids.map(([, amount]) => amount));
  const maxAskAmount = Math.max(...orderbook.asks.map(([, amount]) => amount));
  const maxAmount = Math.max(maxBidAmount, maxAskAmount);

  // Calculate spread
  const spread = orderbook.asks[0] && orderbook.bids[0]
    ? orderbook.asks[0][0] - orderbook.bids[0][0]
    : 0;
  const spreadPercent = orderbook.bids[0]
    ? (spread / orderbook.bids[0][0]) * 100
    : 0;

  return (
    <div className="h-full flex flex-col text-xs">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-tv-bg-tertiary text-tv-text-secondary">
        <span>Price</span>
        <span>Amount</span>
        <span>Total</span>
      </div>

      {/* DOM Info */}
      <div className="px-3 py-1 text-[10px] text-tv-text-secondary bg-tv-bg-tertiary/30 border-b border-tv-bg-tertiary">
        Click price to set limit order
      </div>

      {/* Asks (reversed so lowest ask is at bottom) */}
      <div className="flex-1 overflow-y-auto">
        <div className="flex flex-col-reverse">
          {orderbook.asks.slice(0, 15).map(([price, amount], i) => {
            const total = orderbook.asks
              .slice(0, i + 1)
              .reduce((sum, [, a]) => sum + a, 0);
            const width = (amount / maxAmount) * 100;
            const isHovered = hoveredPrice === price;

            return (
              <div
                key={`ask-${i}`}
                className={`relative flex items-center justify-between px-3 py-1 cursor-pointer transition-colors ${
                  isHovered ? 'bg-tv-bearish/30' : 'hover:bg-tv-bg-tertiary/50'
                }`}
                onClick={() => handlePriceClick(price, true)}
                onMouseEnter={() => setHoveredPrice(price)}
                onMouseLeave={() => setHoveredPrice(null)}
              >
                <div
                  className="absolute right-0 top-0 h-full bg-tv-bearish/20"
                  style={{ width: `${width}%` }}
                />
                <span className="relative text-tv-bearish font-mono">{formatPrice(price)}</span>
                <span className="relative font-mono">{formatAmount(amount)}</span>
                <span className="relative text-tv-text-secondary font-mono">{formatAmount(total)}</span>
                {isHovered && (
                  <span className="absolute left-1 text-[9px] text-tv-bullish font-bold">BUY</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Spread */}
      <div className="flex items-center justify-between px-3 py-2 border-y border-tv-bg-tertiary bg-tv-bg-primary">
        <div className="flex items-center gap-2">
          <span className="text-tv-text-secondary">Spread:</span>
          <span className="font-mono">{formatPrice(spread)}</span>
        </div>
        <span className="text-tv-text-secondary">({spreadPercent.toFixed(3)}%)</span>
      </div>

      {/* Bids */}
      <div className="flex-1 overflow-y-auto">
        {orderbook.bids.slice(0, 15).map(([price, amount], i) => {
          const total = orderbook.bids
            .slice(0, i + 1)
            .reduce((sum, [, a]) => sum + a, 0);
          const width = (amount / maxAmount) * 100;
          const isHovered = hoveredPrice === price;

          return (
            <div
              key={`bid-${i}`}
              className={`relative flex items-center justify-between px-3 py-1 cursor-pointer transition-colors ${
                isHovered ? 'bg-tv-bullish/30' : 'hover:bg-tv-bg-tertiary/50'
              }`}
              onClick={() => handlePriceClick(price, false)}
              onMouseEnter={() => setHoveredPrice(price)}
              onMouseLeave={() => setHoveredPrice(null)}
            >
              <div
                className="absolute right-0 top-0 h-full bg-tv-bullish/20"
                style={{ width: `${width}%` }}
              />
              <span className="relative text-tv-bullish font-mono">{formatPrice(price)}</span>
              <span className="relative font-mono">{formatAmount(amount)}</span>
              <span className="relative text-tv-text-secondary font-mono">{formatAmount(total)}</span>
              {isHovered && (
                <span className="absolute left-1 text-[9px] text-tv-bearish font-bold">SELL</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Quick Market Order Buttons */}
      <div className="flex gap-1 p-2 border-t border-tv-bg-tertiary">
        <button
          onClick={() => {
            setSelectedOrderType('market');
            setSelectedSide('buy');
          }}
          className="flex-1 py-1.5 bg-tv-bullish/20 hover:bg-tv-bullish/30 text-tv-bullish text-[10px] font-medium rounded transition-colors"
        >
          Market Buy
        </button>
        <button
          onClick={() => {
            setSelectedOrderType('market');
            setSelectedSide('sell');
          }}
          className="flex-1 py-1.5 bg-tv-bearish/20 hover:bg-tv-bearish/30 text-tv-bearish text-[10px] font-medium rounded transition-colors"
        >
          Market Sell
        </button>
      </div>
    </div>
  );
}
