import { useState } from 'react';
import { X, Edit2, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';
import { useOrderStore } from '../stores/orderStore';

type TabType = 'positions' | 'orders' | 'history';

export function PositionsPanel() {
  const {
    positions,
    openOrders,
    orderHistory,
    closePosition,
    reversePosition,
    cancelOrder,
  } = useOrderStore();

  const [activeTab, setActiveTab] = useState<TabType>('positions');
  const [expanded, setExpanded] = useState(true);

  // These would be used in a full implementation for edit modals
  const [_editingPosition, setEditingPosition] = useState<string | null>(null);
  const [_editingOrder, setEditingOrder] = useState<string | null>(null);

  // Calculate total PnL
  const totalPnl = positions.reduce((sum, p) => sum + p.unrealizedPnl, 0);

  const formatPrice = (price: number | null) => {
    if (price === null) return '--';
    if (price >= 1000) return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (price >= 1) return price.toFixed(4);
    return price.toFixed(8);
  };

  const formatPnl = (pnl: number) => {
    const formatted = Math.abs(pnl).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return pnl >= 0 ? `+$${formatted}` : `-$${formatted}`;
  };

  return (
    <div className="bg-tv-bg-secondary border-t border-tv-bg-tertiary">
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-2 cursor-pointer hover:bg-tv-bg-tertiary/50"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-white">Trading</span>
          {positions.length > 0 && (
            <span className={`text-xs ${totalPnl >= 0 ? 'text-tv-bullish' : 'text-tv-bearish'}`}>
              Total PnL: {formatPnl(totalPnl)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-tv-text-secondary">
            {positions.length} Pos | {openOrders.length} Orders
          </span>
          {expanded ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </div>
      </div>

      {expanded && (
        <>
          {/* Tabs */}
          <div className="flex border-b border-tv-bg-tertiary">
            {(['positions', 'orders', 'history'] as TabType[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-xs font-medium transition-colors ${
                  activeTab === tab
                    ? 'text-tv-accent border-b-2 border-tv-accent'
                    : 'text-tv-text-secondary hover:text-white'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === 'positions' && positions.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 bg-tv-accent/20 rounded text-tv-accent">
                    {positions.length}
                  </span>
                )}
                {tab === 'orders' && openOrders.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 bg-tv-accent/20 rounded text-tv-accent">
                    {openOrders.length}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="max-h-48 overflow-y-auto">
            {/* Positions Tab */}
            {activeTab === 'positions' && (
              <div>
                {positions.length === 0 ? (
                  <div className="p-4 text-center text-sm text-tv-text-secondary">
                    No open positions
                  </div>
                ) : (
                  <table className="w-full text-xs">
                    <thead className="bg-tv-bg-tertiary/50">
                      <tr className="text-tv-text-secondary">
                        <th className="px-3 py-2 text-left">Symbol</th>
                        <th className="px-3 py-2 text-left">Side</th>
                        <th className="px-3 py-2 text-right">Size</th>
                        <th className="px-3 py-2 text-right">Entry</th>
                        <th className="px-3 py-2 text-right">Current</th>
                        <th className="px-3 py-2 text-right">PnL</th>
                        <th className="px-3 py-2 text-right">TP/SL</th>
                        <th className="px-3 py-2 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {positions.map((position) => (
                        <tr key={position.id} className="border-b border-tv-bg-tertiary hover:bg-tv-bg-tertiary/30">
                          <td className="px-3 py-2 font-medium">{position.symbol}</td>
                          <td className="px-3 py-2">
                            <span className={position.side === 'long' ? 'text-tv-bullish' : 'text-tv-bearish'}>
                              {position.side.toUpperCase()}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right">{position.amount.toFixed(4)}</td>
                          <td className="px-3 py-2 text-right">{formatPrice(position.entryPrice)}</td>
                          <td className="px-3 py-2 text-right">{formatPrice(position.currentPrice)}</td>
                          <td className={`px-3 py-2 text-right ${position.unrealizedPnl >= 0 ? 'text-tv-bullish' : 'text-tv-bearish'}`}>
                            {formatPnl(position.unrealizedPnl)}
                            <br />
                            <span className="text-[10px]">({position.unrealizedPnlPercent.toFixed(2)}%)</span>
                          </td>
                          <td className="px-3 py-2 text-right text-tv-text-secondary">
                            {position.takeProfit && <span className="text-tv-bullish">TP: {formatPrice(position.takeProfit)}</span>}
                            {position.takeProfit && position.stopLoss && <br />}
                            {position.stopLoss && <span className="text-tv-bearish">SL: {formatPrice(position.stopLoss)}</span>}
                            {!position.takeProfit && !position.stopLoss && '--'}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => setEditingPosition(position.id)}
                                className="p-1 hover:bg-tv-bg-tertiary rounded"
                                title="Modify Position"
                              >
                                <Edit2 size={12} />
                              </button>
                              <button
                                onClick={() => reversePosition(position.id)}
                                className="p-1 hover:bg-tv-bg-tertiary rounded"
                                title="Reverse Position"
                              >
                                <RefreshCw size={12} />
                              </button>
                              <button
                                onClick={() => closePosition(position.id)}
                                className="p-1 hover:bg-tv-bearish/20 rounded text-tv-bearish"
                                title="Close Position"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* Orders Tab */}
            {activeTab === 'orders' && (
              <div>
                {openOrders.length === 0 ? (
                  <div className="p-4 text-center text-sm text-tv-text-secondary">
                    No open orders
                  </div>
                ) : (
                  <table className="w-full text-xs">
                    <thead className="bg-tv-bg-tertiary/50">
                      <tr className="text-tv-text-secondary">
                        <th className="px-3 py-2 text-left">Symbol</th>
                        <th className="px-3 py-2 text-left">Type</th>
                        <th className="px-3 py-2 text-left">Side</th>
                        <th className="px-3 py-2 text-right">Price</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                        <th className="px-3 py-2 text-right">Filled</th>
                        <th className="px-3 py-2 text-center">Status</th>
                        <th className="px-3 py-2 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {openOrders.map((order) => (
                        <tr key={order.id} className="border-b border-tv-bg-tertiary hover:bg-tv-bg-tertiary/30">
                          <td className="px-3 py-2 font-medium">{order.symbol}</td>
                          <td className="px-3 py-2 capitalize">{order.type.replace('_', ' ')}</td>
                          <td className="px-3 py-2">
                            <span className={order.side === 'buy' ? 'text-tv-bullish' : 'text-tv-bearish'}>
                              {order.side.toUpperCase()}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right">
                            {formatPrice(order.price)}
                            {order.stopPrice && (
                              <span className="text-tv-text-secondary block text-[10px]">
                                Stop: {formatPrice(order.stopPrice)}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right">{order.amount.toFixed(4)}</td>
                          <td className="px-3 py-2 text-right">{order.filled.toFixed(4)}</td>
                          <td className="px-3 py-2 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] ${
                              order.status === 'open' ? 'bg-blue-500/20 text-blue-400' :
                              order.status === 'partially_filled' ? 'bg-yellow-500/20 text-yellow-400' :
                              'bg-gray-500/20 text-gray-400'
                            }`}>
                              {order.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => setEditingOrder(order.id)}
                                className="p-1 hover:bg-tv-bg-tertiary rounded"
                                title="Edit Order"
                              >
                                <Edit2 size={12} />
                              </button>
                              <button
                                onClick={() => cancelOrder(order.id)}
                                className="p-1 hover:bg-tv-bearish/20 rounded text-tv-bearish"
                                title="Cancel Order"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* History Tab */}
            {activeTab === 'history' && (
              <div>
                {orderHistory.length === 0 ? (
                  <div className="p-4 text-center text-sm text-tv-text-secondary">
                    No order history
                  </div>
                ) : (
                  <table className="w-full text-xs">
                    <thead className="bg-tv-bg-tertiary/50">
                      <tr className="text-tv-text-secondary">
                        <th className="px-3 py-2 text-left">Time</th>
                        <th className="px-3 py-2 text-left">Symbol</th>
                        <th className="px-3 py-2 text-left">Type</th>
                        <th className="px-3 py-2 text-left">Side</th>
                        <th className="px-3 py-2 text-right">Price</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                        <th className="px-3 py-2 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orderHistory.slice(-20).reverse().map((order) => (
                        <tr key={order.id} className="border-b border-tv-bg-tertiary hover:bg-tv-bg-tertiary/30">
                          <td className="px-3 py-2 text-tv-text-secondary">
                            {new Date(order.createdAt).toLocaleTimeString()}
                          </td>
                          <td className="px-3 py-2 font-medium">{order.symbol}</td>
                          <td className="px-3 py-2 capitalize">{order.type.replace('_', ' ')}</td>
                          <td className="px-3 py-2">
                            <span className={order.side === 'buy' ? 'text-tv-bullish' : 'text-tv-bearish'}>
                              {order.side.toUpperCase()}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right">{formatPrice(order.price)}</td>
                          <td className="px-3 py-2 text-right">{order.amount.toFixed(4)}</td>
                          <td className="px-3 py-2 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] ${
                              order.status === 'filled' ? 'bg-tv-bullish/20 text-tv-bullish' :
                              order.status === 'cancelled' ? 'bg-gray-500/20 text-gray-400' :
                              order.status === 'rejected' ? 'bg-tv-bearish/20 text-tv-bearish' :
                              'bg-gray-500/20 text-gray-400'
                            }`}>
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
