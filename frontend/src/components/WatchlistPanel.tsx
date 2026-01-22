import { useState, useEffect } from 'react';
import { Star, Plus, Trash2, Search, X } from 'lucide-react';
import { useOrderStore } from '../stores/orderStore';
import { useTradingStore } from '../stores/tradingStore';
import { fetchTicker } from '../services/api';

export function WatchlistPanel() {
  const { symbol, exchange, setSymbol } = useTradingStore();
  const {
    watchlists,
    activeWatchlistId,
    createWatchlist,
    deleteWatchlist,
    setActiveWatchlist,
    addToWatchlist,
    removeFromWatchlist,
    updateWatchlistPrices,
  } = useOrderStore();

  const [showAddSymbol, setShowAddSymbol] = useState(false);
  const [newSymbol, setNewSymbol] = useState('');
  const [showCreateWatchlist, setShowCreateWatchlist] = useState(false);
  const [newWatchlistName, setNewWatchlistName] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const activeWatchlist = watchlists.find((w) => w.id === activeWatchlistId);

  // Update prices periodically
  useEffect(() => {
    if (!activeWatchlist) return;

    const updatePrices = async () => {
      const updates = await Promise.all(
        activeWatchlist.items.map(async (item) => {
          try {
            const ticker = await fetchTicker(item.exchange, item.symbol);
            return {
              symbol: item.symbol,
              lastPrice: ticker.last || 0,
              change24h: ticker.percentage || 0,
              volume24h: ticker.volume || 0,
            };
          } catch {
            return {
              symbol: item.symbol,
              lastPrice: item.lastPrice || 0,
              change24h: item.change24h || 0,
              volume24h: item.volume24h || 0,
            };
          }
        })
      );

      updateWatchlistPrices(updates);
    };

    updatePrices();
    const interval = setInterval(updatePrices, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }, [activeWatchlist?.items.length, activeWatchlistId]);

  const handleAddSymbol = () => {
    if (!newSymbol.trim() || !activeWatchlistId) return;

    const symbolUpper = newSymbol.toUpperCase().trim();
    // Format symbol if needed (add /USDT if not present)
    const formattedSymbol = symbolUpper.includes('/') ? symbolUpper : `${symbolUpper}/USDT`;

    addToWatchlist(activeWatchlistId, {
      symbol: formattedSymbol,
      exchange,
      lastPrice: null,
      change24h: null,
      volume24h: null,
    });

    setNewSymbol('');
    setShowAddSymbol(false);
  };

  const handleCreateWatchlist = () => {
    if (!newWatchlistName.trim()) return;

    const newList = createWatchlist(newWatchlistName.trim());
    setActiveWatchlist(newList.id);
    setNewWatchlistName('');
    setShowCreateWatchlist(false);
  };

  const handleSymbolClick = (clickedSymbol: string) => {
    setSymbol(clickedSymbol);
  };

  const formatPrice = (price: number | null) => {
    if (price === null) return '--';
    if (price >= 1000) return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (price >= 1) return price.toFixed(4);
    return price.toFixed(8);
  };

  // formatVolume can be used for volume column display if added later
  // const formatVolume = (volume: number | null) => {
  //   if (volume === null) return '--';
  //   if (volume >= 1000000000) return `${(volume / 1000000000).toFixed(2)}B`;
  //   if (volume >= 1000000) return `${(volume / 1000000).toFixed(2)}M`;
  //   if (volume >= 1000) return `${(volume / 1000).toFixed(2)}K`;
  //   return volume.toFixed(2);
  // };

  const filteredItems = activeWatchlist?.items.filter((item) =>
    item.symbol.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="flex flex-col h-full bg-tv-bg-secondary">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-tv-bg-tertiary">
        <div className="flex items-center gap-2">
          <Star size={14} className="text-yellow-500" />
          <span className="text-sm font-medium text-white">Watchlist</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowAddSymbol(!showAddSymbol)}
            className="p-1 hover:bg-tv-bg-tertiary rounded transition-colors"
            title="Add Symbol"
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {/* Watchlist Selector */}
      <div className="px-3 py-2 border-b border-tv-bg-tertiary">
        <div className="flex items-center gap-2">
          <select
            value={activeWatchlistId || ''}
            onChange={(e) => setActiveWatchlist(e.target.value)}
            className="flex-1 px-2 py-1 bg-tv-bg-primary border border-tv-bg-tertiary rounded text-xs focus:outline-none focus:border-tv-accent"
          >
            {watchlists.map((list) => (
              <option key={list.id} value={list.id}>
                {list.name} ({list.items.length})
              </option>
            ))}
          </select>
          <button
            onClick={() => setShowCreateWatchlist(!showCreateWatchlist)}
            className="p-1 hover:bg-tv-bg-tertiary rounded text-tv-accent"
            title="Create New Watchlist"
          >
            <Plus size={12} />
          </button>
          {watchlists.length > 1 && activeWatchlistId && (
            <button
              onClick={() => deleteWatchlist(activeWatchlistId)}
              className="p-1 hover:bg-tv-bearish/20 rounded text-tv-bearish"
              title="Delete Watchlist"
            >
              <Trash2 size={12} />
            </button>
          )}
        </div>

        {/* Create Watchlist Form */}
        {showCreateWatchlist && (
          <div className="flex items-center gap-2 mt-2">
            <input
              type="text"
              value={newWatchlistName}
              onChange={(e) => setNewWatchlistName(e.target.value)}
              placeholder="Watchlist name..."
              className="flex-1 px-2 py-1 bg-tv-bg-primary border border-tv-bg-tertiary rounded text-xs focus:outline-none focus:border-tv-accent"
              onKeyDown={(e) => e.key === 'Enter' && handleCreateWatchlist()}
            />
            <button
              onClick={handleCreateWatchlist}
              className="px-2 py-1 bg-tv-accent text-white text-xs rounded hover:bg-tv-accent/80"
            >
              Create
            </button>
            <button
              onClick={() => setShowCreateWatchlist(false)}
              className="p-1 hover:bg-tv-bg-tertiary rounded"
            >
              <X size={12} />
            </button>
          </div>
        )}
      </div>

      {/* Add Symbol Form */}
      {showAddSymbol && (
        <div className="px-3 py-2 border-b border-tv-bg-tertiary bg-tv-bg-primary/50">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newSymbol}
              onChange={(e) => setNewSymbol(e.target.value)}
              placeholder="Enter symbol (e.g., BTC or BTC/USDT)"
              className="flex-1 px-2 py-1.5 bg-tv-bg-primary border border-tv-bg-tertiary rounded text-xs focus:outline-none focus:border-tv-accent"
              onKeyDown={(e) => e.key === 'Enter' && handleAddSymbol()}
              autoFocus
            />
            <button
              onClick={handleAddSymbol}
              className="px-3 py-1.5 bg-tv-accent text-white text-xs rounded hover:bg-tv-accent/80"
            >
              Add
            </button>
            <button
              onClick={() => setShowAddSymbol(false)}
              className="p-1 hover:bg-tv-bg-tertiary rounded"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="px-3 py-2 border-b border-tv-bg-tertiary">
        <div className="relative">
          <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-tv-text-secondary" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search..."
            className="w-full pl-7 pr-2 py-1 bg-tv-bg-primary border border-tv-bg-tertiary rounded text-xs focus:outline-none focus:border-tv-accent"
          />
        </div>
      </div>

      {/* Column Headers */}
      <div className="flex items-center px-3 py-1.5 text-[10px] text-tv-text-secondary border-b border-tv-bg-tertiary bg-tv-bg-tertiary/30">
        <span className="flex-1">Symbol</span>
        <span className="w-20 text-right">Price</span>
        <span className="w-16 text-right">24h %</span>
        <span className="w-6"></span>
      </div>

      {/* Watchlist Items */}
      <div className="flex-1 overflow-y-auto">
        {!activeWatchlist || filteredItems.length === 0 ? (
          <div className="p-4 text-center text-sm text-tv-text-secondary">
            {!activeWatchlist ? 'No watchlist selected' : searchTerm ? 'No matching symbols' : 'Watchlist is empty'}
          </div>
        ) : (
          <div className="divide-y divide-tv-bg-tertiary/50">
            {filteredItems.map((item) => {
              const isActive = item.symbol === symbol;
              const changeColor = !item.change24h ? 'text-tv-text-secondary' :
                item.change24h >= 0 ? 'text-tv-bullish' : 'text-tv-bearish';

              return (
                <div
                  key={item.symbol}
                  className={`flex items-center px-3 py-2 cursor-pointer transition-colors ${
                    isActive ? 'bg-tv-accent/10' : 'hover:bg-tv-bg-tertiary/30'
                  }`}
                  onClick={() => handleSymbolClick(item.symbol)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <Star
                        size={10}
                        className={isActive ? 'text-yellow-500 fill-yellow-500' : 'text-yellow-500/50'}
                      />
                      <span className={`text-xs font-medium truncate ${isActive ? 'text-tv-accent' : ''}`}>
                        {item.symbol.split('/')[0]}
                      </span>
                      <span className="text-[10px] text-tv-text-secondary">
                        /{item.symbol.split('/')[1]}
                      </span>
                    </div>
                  </div>
                  <span className="w-20 text-right text-xs font-mono">
                    {formatPrice(item.lastPrice)}
                  </span>
                  <span className={`w-16 text-right text-xs font-mono ${changeColor}`}>
                    {item.change24h !== null ? `${item.change24h >= 0 ? '+' : ''}${item.change24h.toFixed(2)}%` : '--'}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (activeWatchlistId) {
                        removeFromWatchlist(activeWatchlistId, item.symbol);
                      }
                    }}
                    className="w-6 p-1 hover:bg-tv-bearish/20 rounded text-tv-text-secondary hover:text-tv-bearish opacity-0 group-hover:opacity-100"
                    style={{ opacity: 1 }}
                    title="Remove from watchlist"
                  >
                    <X size={10} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Add Current Symbol */}
      {activeWatchlistId && !activeWatchlist?.items.find((i) => i.symbol === symbol) && (
        <div className="p-2 border-t border-tv-bg-tertiary">
          <button
            onClick={() => {
              addToWatchlist(activeWatchlistId, {
                symbol,
                exchange,
                lastPrice: null,
                change24h: null,
                volume24h: null,
              });
            }}
            className="w-full py-1.5 text-xs bg-tv-bg-tertiary hover:bg-tv-bg-primary rounded transition-colors flex items-center justify-center gap-1"
          >
            <Star size={12} className="text-yellow-500" />
            Add {symbol} to Watchlist
          </button>
        </div>
      )}
    </div>
  );
}
