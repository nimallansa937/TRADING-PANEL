import { useEffect, useRef } from 'react';
import { useTradingStore } from '../stores/tradingStore';
import { fetchOHLCV, fetchTicker } from '../services/api';
import { initSignalWebSocket } from '../stores/signalLayerStore';

// Use polling instead of WebSocket for more reliable updates
// Polling interval: 3 seconds
export function useWebSocket() {
  const intervalRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  const exchange = useTradingStore((state) => state.exchange);
  const symbol = useTradingStore((state) => state.symbol);
  const timeframe = useTradingStore((state) => state.timeframe);
  const setCandles = useTradingStore((state) => state.setCandles);
  const setTicker = useTradingStore((state) => state.setTicker);
  const setConnected = useTradingStore((state) => state.setConnected);
  const setError = useTradingStore((state) => state.setError);
  const setLoading = useTradingStore((state) => state.setLoading);

  useEffect(() => {
    isMountedRef.current = true;

    // Initialize Signal Layer WebSocket connection
    initSignalWebSocket();

    const fetchData = async () => {
      if (!isMountedRef.current) return;

      try {
        // Fetch OHLCV data
        const candles = await fetchOHLCV(exchange, symbol, timeframe, 200);
        if (isMountedRef.current) {
          setCandles(candles);
          setConnected(true);
          setError(null);
        }

        // Fetch ticker data
        const ticker = await fetchTicker(exchange, symbol);
        if (isMountedRef.current) {
          setTicker(ticker);
        }
      } catch (e) {
        if (isMountedRef.current) {
          setError(e instanceof Error ? e.message : 'Failed to fetch data');
          setConnected(false);
        }
      }
    };

    // Initial fetch
    setLoading(true);
    fetchData().finally(() => {
      if (isMountedRef.current) {
        setLoading(false);
      }
    });

    // Set up polling interval (every 3 seconds)
    intervalRef.current = window.setInterval(fetchData, 3000);

    return () => {
      isMountedRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [exchange, symbol, timeframe, setCandles, setTicker, setConnected, setError, setLoading]);
}
