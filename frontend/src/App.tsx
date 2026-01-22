import { useState, useEffect } from 'react';
import { Toolbar } from './components/Toolbar';
import { TickerInfo } from './components/TickerInfo';
import { CandlestickChart } from './components/CandlestickChart';
import { OrderBook } from './components/OrderBook';
import { SignalLayerPanel } from './components/SignalLayerPanel';
import { BacktestPanel } from './components/BacktestPanel';
import { TradingPanel } from './components/TradingPanel';
import { PositionsPanel } from './components/PositionsPanel';
import { AlertsPanel } from './components/AlertsPanel';
import { WatchlistPanel } from './components/WatchlistPanel';
import { IndicatorsPanel } from './components/IndicatorsPanel';
import { useWebSocket } from './hooks/useWebSocket';
import { useTradingStore } from './stores/tradingStore';
import { useOrderStore } from './stores/orderStore';
import {
  LayoutGrid,
  Bell,
  Star,
  BarChart2,
  TrendingUp,
  Settings,
} from 'lucide-react';

type RightPanelTab = 'trading' | 'orderbook' | 'alerts' | 'watchlist' | 'indicators';

function App() {
  const { error, symbol, exchange, ticker } = useTradingStore();
  const { alerts, checkAlerts, positions, openOrders } = useOrderStore();
  const [showSignals, setShowSignals] = useState(true);
  const [rightPanelTab, setRightPanelTab] = useState<RightPanelTab>('trading');
  const [showPositionsPanel, setShowPositionsPanel] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Connect to WebSocket for real-time updates
  useWebSocket();

  // Update time every second
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Check alerts when price updates
  useEffect(() => {
    if (ticker?.last) {
      const triggered = checkAlerts(symbol, ticker.last);
      if (triggered.length > 0) {
        // In a real app, you'd show a notification here
        console.log('Alerts triggered:', triggered);
      }
    }
  }, [ticker?.last, symbol]);

  const activeAlerts = alerts.filter((a) => a.isActive && !a.isTriggered && a.symbol === symbol);

  const RIGHT_PANEL_TABS: { id: RightPanelTab; icon: typeof LayoutGrid; label: string; badge?: number }[] = [
    { id: 'trading', icon: TrendingUp, label: 'Trade' },
    { id: 'orderbook', icon: LayoutGrid, label: 'Book' },
    { id: 'alerts', icon: Bell, label: 'Alerts', badge: activeAlerts.length },
    { id: 'watchlist', icon: Star, label: 'Watch' },
    { id: 'indicators', icon: BarChart2, label: 'Indicators' },
  ];

  return (
    <div className="h-screen flex flex-col bg-tv-bg-primary">
      {/* Top Toolbar */}
      <Toolbar />

      {/* Ticker Info Bar */}
      <TickerInfo />

      {/* Main Content - Chart + Panels */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Watchlist Sidebar (collapsible) */}
        {rightPanelTab === 'watchlist' && (
          <div className="w-56 border-r border-tv-bg-tertiary">
            <WatchlistPanel />
          </div>
        )}

        {/* Center: Chart + Positions */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Error Banner */}
          {error && (
            <div className="px-4 py-2 bg-tv-bearish/20 border-b border-tv-bearish/30 text-tv-bearish text-sm">
              {error}
            </div>
          )}

          {/* Chart */}
          <div className="flex-1 relative">
            <CandlestickChart />
          </div>

          {/* Positions/Orders Panel (bottom) */}
          {showPositionsPanel && <PositionsPanel />}
        </div>

        {/* Right Panel: Tabs + Content */}
        <div className="w-72 flex border-l border-tv-bg-tertiary bg-tv-bg-secondary">
          {/* Tab Sidebar */}
          <div className="w-10 flex flex-col items-center py-2 border-r border-tv-bg-tertiary bg-tv-bg-primary">
            {RIGHT_PANEL_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = rightPanelTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => setRightPanelTab(tab.id)}
                  className={`relative w-8 h-8 flex items-center justify-center rounded mb-1 transition-colors ${
                    isActive
                      ? 'bg-tv-accent text-white'
                      : 'text-tv-text-secondary hover:bg-tv-bg-tertiary hover:text-white'
                  }`}
                  title={tab.label}
                >
                  <Icon size={16} />
                  {tab.badge && tab.badge > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-tv-bearish text-white text-[9px] rounded-full flex items-center justify-center">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="flex-1" />

            {/* Settings */}
            <button
              className="w-8 h-8 flex items-center justify-center rounded text-tv-text-secondary hover:bg-tv-bg-tertiary hover:text-white transition-colors"
              title="Settings"
            >
              <Settings size={16} />
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {rightPanelTab === 'trading' && <TradingPanel />}
            {rightPanelTab === 'orderbook' && (
              <div className="flex flex-col h-full">
                <div className="flex-1 overflow-hidden">
                  <OrderBook />
                </div>
                <div className="border-t border-tv-bg-tertiary p-2">
                  <BacktestPanel />
                </div>
              </div>
            )}
            {rightPanelTab === 'alerts' && <AlertsPanel />}
            {rightPanelTab === 'watchlist' && <WatchlistPanel />}
            {rightPanelTab === 'indicators' && <IndicatorsPanel />}
          </div>
        </div>

        {/* Far Right: Signal Layer Panel */}
        {showSignals && <SignalLayerPanel />}
      </div>

      {/* Bottom Status Bar */}
      <div className="flex items-center justify-between px-4 py-1.5 bg-tv-bg-secondary border-t border-tv-bg-tertiary text-xs text-tv-text-secondary">
        <div className="flex items-center gap-4">
          <span>Exchange: {exchange.toUpperCase()}</span>
          <span>Symbol: {symbol}</span>
          {positions.length > 0 && (
            <span className="text-tv-accent">
              {positions.length} Position{positions.length > 1 ? 's' : ''}
            </span>
          )}
          {openOrders.length > 0 && (
            <span className="text-yellow-400">
              {openOrders.length} Open Order{openOrders.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowPositionsPanel(!showPositionsPanel)}
            className={`px-2 py-0.5 rounded transition-colors ${
              showPositionsPanel ? 'bg-purple-500/20 text-purple-400' : 'hover:bg-gray-700'
            }`}
          >
            {showPositionsPanel ? 'Positions' : 'Positions'}
          </button>
          <button
            onClick={() => setShowSignals(!showSignals)}
            className={`px-2 py-0.5 rounded transition-colors ${
              showSignals ? 'bg-blue-500/20 text-blue-400' : 'hover:bg-gray-700'
            }`}
          >
            {showSignals ? 'Signals' : 'Signals'}
          </button>
          <span>Powered by CCXT + HIMARI</span>
          <span>{currentTime.toLocaleTimeString()}</span>
        </div>
      </div>
    </div>
  );
}

export default App;
