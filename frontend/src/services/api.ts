import type { Exchange, Symbol, CandleData, TickerData, OrderBook } from '../types/trading';

const API_BASE = 'http://localhost:8000';

export async function fetchExchanges(): Promise<Exchange[]> {
  const response = await fetch(`${API_BASE}/exchanges`);
  const data = await response.json();
  return data.exchanges;
}

export async function fetchSymbols(exchangeId: string): Promise<Symbol[]> {
  const response = await fetch(`${API_BASE}/symbols/${exchangeId}`);
  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return data.symbols;
}

export async function fetchOHLCV(
  exchangeId: string,
  symbol: string,
  timeframe: string,
  limit: number = 500
): Promise<CandleData[]> {
  const params = new URLSearchParams({
    symbol: symbol,
    timeframe: timeframe,
    limit: limit.toString()
  });
  const response = await fetch(`${API_BASE}/ohlcv/${exchangeId}?${params}`);
  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return data.candles;
}

export async function fetchTicker(
  exchangeId: string,
  symbol: string
): Promise<TickerData> {
  const params = new URLSearchParams({ symbol: symbol });
  const response = await fetch(`${API_BASE}/ticker/${exchangeId}?${params}`);
  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return data.ticker;
}

export async function fetchOrderBook(
  exchangeId: string,
  symbol: string,
  limit: number = 25
): Promise<OrderBook> {
  const params = new URLSearchParams({
    symbol: symbol,
    limit: limit.toString()
  });
  const response = await fetch(`${API_BASE}/orderbook/${exchangeId}?${params}`);
  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return {
    bids: data.bids,
    asks: data.asks,
    timestamp: data.timestamp,
  };
}
