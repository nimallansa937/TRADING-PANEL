import { create } from 'zustand';
import type { CandleData, TickerData, Exchange, Symbol, TimeFrame } from '../types/trading';

interface TradingState {
  // Market selection
  exchange: string;
  symbol: string;
  timeframe: TimeFrame;

  // Data
  candles: CandleData[];
  ticker: TickerData | null;
  exchanges: Exchange[];
  symbols: Symbol[];

  // UI State
  isLoading: boolean;
  isConnected: boolean;
  error: string | null;

  // Actions
  setExchange: (exchange: string) => void;
  setSymbol: (symbol: string) => void;
  setTimeframe: (timeframe: TimeFrame) => void;
  setCandles: (candles: CandleData[]) => void;
  updateCandle: (candle: CandleData) => void;
  setTicker: (ticker: TickerData) => void;
  setExchanges: (exchanges: Exchange[]) => void;
  setSymbols: (symbols: Symbol[]) => void;
  setLoading: (isLoading: boolean) => void;
  setConnected: (isConnected: boolean) => void;
  setError: (error: string | null) => void;
}

export const useTradingStore = create<TradingState>((set) => ({
  // Initial state
  exchange: 'binance',
  symbol: 'BTC/USDT',
  timeframe: '1m',
  candles: [],
  ticker: null,
  exchanges: [],
  symbols: [],
  isLoading: true,
  isConnected: false,
  error: null,

  // Actions
  setExchange: (exchange) => set({ exchange, symbols: [], candles: [] }),
  setSymbol: (symbol) => set({ symbol, candles: [] }),
  setTimeframe: (timeframe) => set({ timeframe, candles: [] }),

  setCandles: (candles) => set({ candles }),

  updateCandle: (candle) => set((state) => {
    const candles = [...state.candles];
    const lastIndex = candles.length - 1;

    if (lastIndex >= 0 && candles[lastIndex].time === candle.time) {
      candles[lastIndex] = candle;
    } else {
      candles.push(candle);
      // Keep sliding window of 2000 candles
      if (candles.length > 2000) {
        candles.shift();
      }
    }

    return { candles };
  }),

  setTicker: (ticker) => set({ ticker }),
  setExchanges: (exchanges) => set({ exchanges }),
  setSymbols: (symbols) => set({ symbols }),
  setLoading: (isLoading) => set({ isLoading }),
  setConnected: (isConnected) => set({ isConnected }),
  setError: (error) => set({ error }),
}));
