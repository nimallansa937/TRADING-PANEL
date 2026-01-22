export interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TickerData {
  last: number | null;
  bid: number | null;
  ask: number | null;
  volume: number | null;
  change: number | null;
  percentage: number | null;
  high: number | null;
  low: number | null;
}

export interface Exchange {
  id: string;
  name: string;
}

export interface Symbol {
  symbol: string;
  base: string;
  quote: string;
}

export interface OrderBookEntry {
  price: number;
  amount: number;
}

export interface OrderBook {
  bids: [number, number][];
  asks: [number, number][];
  timestamp: number;
}

export interface WebSocketMessage {
  type: 'ohlcv' | 'error';
  exchange: string;
  symbol: string;
  timeframe: string;
  candles?: CandleData[];
  ticker?: TickerData;
  timestamp: string;
  message?: string;
}

export type TimeFrame = '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d' | '1w';

export const TIMEFRAMES: { label: string; value: TimeFrame }[] = [
  { label: '1m', value: '1m' },
  { label: '5m', value: '5m' },
  { label: '15m', value: '15m' },
  { label: '30m', value: '30m' },
  { label: '1H', value: '1h' },
  { label: '4H', value: '4h' },
  { label: '1D', value: '1d' },
  { label: '1W', value: '1w' },
];

// ============ ORDER TYPES ============
export type OrderType = 'market' | 'limit' | 'stop' | 'stop_limit';
export type OrderSide = 'buy' | 'sell';
export type OrderStatus = 'pending' | 'open' | 'filled' | 'partially_filled' | 'cancelled' | 'rejected';

export interface Order {
  id: string;
  symbol: string;
  type: OrderType;
  side: OrderSide;
  price: number | null;        // null for market orders
  stopPrice: number | null;    // for stop and stop_limit orders
  amount: number;
  filled: number;
  remaining: number;
  status: OrderStatus;
  stopLoss: number | null;
  takeProfit: number | null;
  trailingStop: number | null; // percentage or fixed amount
  createdAt: number;
  updatedAt: number;
}

// ============ POSITION TYPES ============
export type PositionSide = 'long' | 'short';

export interface Position {
  id: string;
  symbol: string;
  side: PositionSide;
  entryPrice: number;
  currentPrice: number;
  amount: number;
  leverage: number;
  unrealizedPnl: number;
  unrealizedPnlPercent: number;
  stopLoss: number | null;
  takeProfit: number | null;
  trailingStop: number | null;
  liquidationPrice: number | null;
  margin: number;
  createdAt: number;
}

// ============ ALERT TYPES ============
export type AlertCondition = 'crosses_above' | 'crosses_below' | 'greater_than' | 'less_than';
export type AlertType = 'price' | 'indicator' | 'volume';

export interface Alert {
  id: string;
  symbol: string;
  type: AlertType;
  condition: AlertCondition;
  value: number;
  indicatorName?: string;
  message: string;
  isActive: boolean;
  isTriggered: boolean;
  createdAt: number;
  triggeredAt: number | null;
}

// ============ WATCHLIST TYPES ============
export interface WatchlistItem {
  symbol: string;
  exchange: string;
  lastPrice: number | null;
  change24h: number | null;
  volume24h: number | null;
  addedAt: number;
}

export interface Watchlist {
  id: string;
  name: string;
  items: WatchlistItem[];
}

// ============ INDICATOR TYPES ============
export type IndicatorType = 'overlay' | 'oscillator';

export interface IndicatorConfig {
  id: string;
  name: string;
  type: IndicatorType;
  params: Record<string, number | string | boolean>;
  visible: boolean;
  color: string;
}

export const AVAILABLE_INDICATORS: { name: string; type: IndicatorType; defaultParams: Record<string, number> }[] = [
  { name: 'SMA', type: 'overlay', defaultParams: { period: 20 } },
  { name: 'EMA', type: 'overlay', defaultParams: { period: 20 } },
  { name: 'Bollinger Bands', type: 'overlay', defaultParams: { period: 20, stdDev: 2 } },
  { name: 'VWAP', type: 'overlay', defaultParams: {} },
  { name: 'RSI', type: 'oscillator', defaultParams: { period: 14 } },
  { name: 'MACD', type: 'oscillator', defaultParams: { fast: 12, slow: 26, signal: 9 } },
  { name: 'Stochastic', type: 'oscillator', defaultParams: { k: 14, d: 3, smooth: 3 } },
  { name: 'ATR', type: 'oscillator', defaultParams: { period: 14 } },
  { name: 'Volume', type: 'oscillator', defaultParams: {} },
];
