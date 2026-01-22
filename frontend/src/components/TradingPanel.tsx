import { useState } from 'react';
import { useOrderStore } from '../stores/orderStore';
import { useTradingStore } from '../stores/tradingStore';
import type { OrderType } from '../types/trading';

const ORDER_TYPES: { label: string; value: OrderType }[] = [
  { label: 'Market', value: 'market' },
  { label: 'Limit', value: 'limit' },
  { label: 'Stop', value: 'stop' },
  { label: 'Stop Limit', value: 'stop_limit' },
];

export function TradingPanel() {
  const { symbol, ticker } = useTradingStore();
  const {
    selectedOrderType,
    selectedSide,
    orderAmount,
    orderPrice,
    stopPrice,
    stopLossPrice,
    takeProfitPrice,
    trailingStopPercent,
    setSelectedOrderType,
    setSelectedSide,
    setOrderAmount,
    setOrderPrice,
    setStopPrice,
    setStopLossPrice,
    setTakeProfitPrice,
    setTrailingStopPercent,
    placeOrder,
    openOrders,
    positions,
  } = useOrderStore();

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [amountPercent, setAmountPercent] = useState<number | null>(null);

  // Simulate available balance
  const availableBalance = 10000;

  const handleAmountPercent = (percent: number) => {
    setAmountPercent(percent);
    const price = orderPrice || ticker?.last || 0;
    if (price > 0) {
      const amount = (availableBalance * (percent / 100)) / price;
      setOrderAmount(parseFloat(amount.toFixed(6)));
    }
  };

  const handlePlaceOrder = () => {
    if (orderAmount <= 0) return;
    if (selectedOrderType !== 'market' && !orderPrice) return;
    if (['stop', 'stop_limit'].includes(selectedOrderType) && !stopPrice) return;

    placeOrder(symbol);

    // Reset form
    setOrderAmount(0);
    setAmountPercent(null);
  };

  const estimatedCost = orderAmount * (orderPrice || ticker?.last || 0);

  return (
    <div className="flex flex-col h-full bg-tv-bg-secondary">
      {/* Header */}
      <div className="px-3 py-2 border-b border-tv-bg-tertiary">
        <h3 className="text-sm font-medium text-white">Place Order</h3>
        <p className="text-xs text-tv-text-secondary">{symbol}</p>
      </div>

      {/* Buy/Sell Toggle */}
      <div className="flex p-2 gap-1">
        <button
          onClick={() => setSelectedSide('buy')}
          className={`flex-1 py-2 rounded font-medium text-sm transition-colors ${
            selectedSide === 'buy'
              ? 'bg-tv-bullish text-white'
              : 'bg-tv-bg-tertiary text-tv-text-secondary hover:bg-tv-bullish/20'
          }`}
        >
          Buy / Long
        </button>
        <button
          onClick={() => setSelectedSide('sell')}
          className={`flex-1 py-2 rounded font-medium text-sm transition-colors ${
            selectedSide === 'sell'
              ? 'bg-tv-bearish text-white'
              : 'bg-tv-bg-tertiary text-tv-text-secondary hover:bg-tv-bearish/20'
          }`}
        >
          Sell / Short
        </button>
      </div>

      {/* Order Type Tabs */}
      <div className="flex px-2 gap-1 border-b border-tv-bg-tertiary pb-2">
        {ORDER_TYPES.map((type) => (
          <button
            key={type.value}
            onClick={() => setSelectedOrderType(type.value)}
            className={`px-2 py-1 text-xs rounded transition-colors ${
              selectedOrderType === type.value
                ? 'bg-tv-accent text-white'
                : 'text-tv-text-secondary hover:bg-tv-bg-tertiary'
            }`}
          >
            {type.label}
          </button>
        ))}
      </div>

      {/* Order Form */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Available Balance */}
        <div className="flex justify-between text-xs">
          <span className="text-tv-text-secondary">Available</span>
          <span>${availableBalance.toLocaleString()}</span>
        </div>

        {/* Price Input (for limit/stop_limit) */}
        {['limit', 'stop_limit'].includes(selectedOrderType) && (
          <div className="space-y-1">
            <label className="text-xs text-tv-text-secondary">Price</label>
            <div className="relative">
              <input
                type="number"
                value={orderPrice || ''}
                onChange={(e) => setOrderPrice(parseFloat(e.target.value) || null)}
                placeholder={ticker?.last?.toString() || '0.00'}
                className="w-full px-3 py-2 bg-tv-bg-primary border border-tv-bg-tertiary rounded text-sm focus:outline-none focus:border-tv-accent"
              />
              <button
                onClick={() => setOrderPrice(ticker?.last || 0)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-tv-accent hover:underline"
              >
                Last
              </button>
            </div>
          </div>
        )}

        {/* Stop Price Input (for stop/stop_limit) */}
        {['stop', 'stop_limit'].includes(selectedOrderType) && (
          <div className="space-y-1">
            <label className="text-xs text-tv-text-secondary">Stop Price</label>
            <input
              type="number"
              value={stopPrice || ''}
              onChange={(e) => setStopPrice(parseFloat(e.target.value) || null)}
              placeholder="0.00"
              className="w-full px-3 py-2 bg-tv-bg-primary border border-tv-bg-tertiary rounded text-sm focus:outline-none focus:border-tv-accent"
            />
          </div>
        )}

        {/* Amount Input */}
        <div className="space-y-1">
          <label className="text-xs text-tv-text-secondary">Amount</label>
          <input
            type="number"
            value={orderAmount || ''}
            onChange={(e) => {
              setOrderAmount(parseFloat(e.target.value) || 0);
              setAmountPercent(null);
            }}
            placeholder="0.00"
            className="w-full px-3 py-2 bg-tv-bg-primary border border-tv-bg-tertiary rounded text-sm focus:outline-none focus:border-tv-accent"
          />
        </div>

        {/* Amount Percentage Buttons */}
        <div className="flex gap-1">
          {[25, 50, 75, 100].map((percent) => (
            <button
              key={percent}
              onClick={() => handleAmountPercent(percent)}
              className={`flex-1 py-1 text-xs rounded transition-colors ${
                amountPercent === percent
                  ? 'bg-tv-accent text-white'
                  : 'bg-tv-bg-tertiary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              {percent}%
            </button>
          ))}
        </div>

        {/* Advanced Options Toggle */}
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="w-full text-xs text-tv-accent hover:underline text-left"
        >
          {showAdvanced ? '▼ Hide' : '▶ Show'} Risk Management (TP/SL)
        </button>

        {/* Advanced Options */}
        {showAdvanced && (
          <div className="space-y-3 p-2 bg-tv-bg-primary rounded border border-tv-bg-tertiary">
            {/* Take Profit */}
            <div className="space-y-1">
              <label className="text-xs text-tv-text-secondary">Take Profit</label>
              <input
                type="number"
                value={takeProfitPrice || ''}
                onChange={(e) => setTakeProfitPrice(parseFloat(e.target.value) || null)}
                placeholder="Optional"
                className="w-full px-3 py-2 bg-tv-bg-secondary border border-tv-bg-tertiary rounded text-sm focus:outline-none focus:border-tv-bullish"
              />
            </div>

            {/* Stop Loss */}
            <div className="space-y-1">
              <label className="text-xs text-tv-text-secondary">Stop Loss</label>
              <input
                type="number"
                value={stopLossPrice || ''}
                onChange={(e) => setStopLossPrice(parseFloat(e.target.value) || null)}
                placeholder="Optional"
                className="w-full px-3 py-2 bg-tv-bg-secondary border border-tv-bg-tertiary rounded text-sm focus:outline-none focus:border-tv-bearish"
              />
            </div>

            {/* Trailing Stop */}
            <div className="space-y-1">
              <label className="text-xs text-tv-text-secondary">Trailing Stop (%)</label>
              <input
                type="number"
                value={trailingStopPercent || ''}
                onChange={(e) => setTrailingStopPercent(parseFloat(e.target.value) || null)}
                placeholder="Optional"
                className="w-full px-3 py-2 bg-tv-bg-secondary border border-tv-bg-tertiary rounded text-sm focus:outline-none focus:border-tv-accent"
              />
            </div>
          </div>
        )}

        {/* Estimated Cost */}
        <div className="flex justify-between text-xs p-2 bg-tv-bg-primary rounded">
          <span className="text-tv-text-secondary">Est. Cost</span>
          <span>${estimatedCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
      </div>

      {/* Place Order Button */}
      <div className="p-3 border-t border-tv-bg-tertiary">
        <button
          onClick={handlePlaceOrder}
          disabled={orderAmount <= 0}
          className={`w-full py-3 rounded font-medium text-sm transition-colors ${
            selectedSide === 'buy'
              ? 'bg-tv-bullish hover:bg-tv-bullish/80 disabled:bg-tv-bullish/30'
              : 'bg-tv-bearish hover:bg-tv-bearish/80 disabled:bg-tv-bearish/30'
          } text-white disabled:cursor-not-allowed`}
        >
          {selectedSide === 'buy' ? 'Buy' : 'Sell'} {symbol.split('/')[0]}
        </button>
      </div>

      {/* Open Orders Summary */}
      {openOrders.length > 0 && (
        <div className="px-3 py-2 border-t border-tv-bg-tertiary text-xs">
          <span className="text-tv-text-secondary">Open Orders: </span>
          <span className="text-tv-accent">{openOrders.length}</span>
        </div>
      )}

      {/* Positions Summary */}
      {positions.length > 0 && (
        <div className="px-3 py-2 border-t border-tv-bg-tertiary text-xs">
          <span className="text-tv-text-secondary">Positions: </span>
          <span className="text-tv-accent">{positions.length}</span>
        </div>
      )}
    </div>
  );
}
