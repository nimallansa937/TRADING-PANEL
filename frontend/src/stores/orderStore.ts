import { create } from 'zustand';
import type {
  Order,
  OrderType,
  OrderSide,
  Position,
  Alert,
  AlertCondition,
  AlertType,
  Watchlist,
  WatchlistItem,
  IndicatorConfig
} from '../types/trading';

// Generate unique ID
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

interface OrderState {
  // Orders
  orders: Order[];
  openOrders: Order[];
  orderHistory: Order[];

  // Positions
  positions: Position[];

  // Alerts
  alerts: Alert[];

  // Watchlists
  watchlists: Watchlist[];
  activeWatchlistId: string | null;

  // Indicators
  indicators: IndicatorConfig[];

  // Trading Panel State
  selectedOrderType: OrderType;
  selectedSide: OrderSide;
  orderAmount: number;
  orderPrice: number | null;
  stopPrice: number | null;
  stopLossPrice: number | null;
  takeProfitPrice: number | null;
  trailingStopPercent: number | null;

  // Quick Trade Buttons
  showQuickTrade: boolean;

  // Actions - Orders
  setSelectedOrderType: (type: OrderType) => void;
  setSelectedSide: (side: OrderSide) => void;
  setOrderAmount: (amount: number) => void;
  setOrderPrice: (price: number | null) => void;
  setStopPrice: (price: number | null) => void;
  setStopLossPrice: (price: number | null) => void;
  setTakeProfitPrice: (price: number | null) => void;
  setTrailingStopPercent: (percent: number | null) => void;

  placeOrder: (symbol: string) => Order;
  cancelOrder: (orderId: string) => void;
  editOrder: (orderId: string, updates: Partial<Order>) => void;

  // Actions - Positions
  closePosition: (positionId: string) => void;
  modifyPosition: (positionId: string, updates: Partial<Position>) => void;
  reversePosition: (positionId: string) => void;
  updatePositionPrices: (symbol: string, currentPrice: number) => void;

  // Actions - Alerts
  createAlert: (symbol: string, type: AlertType, condition: AlertCondition, value: number, message: string, indicatorName?: string) => Alert;
  deleteAlert: (alertId: string) => void;
  toggleAlert: (alertId: string) => void;
  checkAlerts: (symbol: string, price: number) => Alert[];

  // Actions - Watchlist
  createWatchlist: (name: string) => Watchlist;
  deleteWatchlist: (watchlistId: string) => void;
  setActiveWatchlist: (watchlistId: string) => void;
  addToWatchlist: (watchlistId: string, item: Omit<WatchlistItem, 'addedAt'>) => void;
  removeFromWatchlist: (watchlistId: string, symbol: string) => void;
  updateWatchlistPrices: (updates: { symbol: string; lastPrice: number; change24h: number; volume24h: number }[]) => void;

  // Actions - Indicators
  addIndicator: (indicator: Omit<IndicatorConfig, 'id'>) => void;
  removeIndicator: (indicatorId: string) => void;
  updateIndicator: (indicatorId: string, updates: Partial<IndicatorConfig>) => void;
  toggleIndicatorVisibility: (indicatorId: string) => void;

  // Actions - Quick Trade
  toggleQuickTrade: () => void;
}

export const useOrderStore = create<OrderState>((set, get) => ({
  // Initial State
  orders: [],
  openOrders: [],
  orderHistory: [],
  positions: [],
  alerts: [],
  watchlists: [
    {
      id: 'default',
      name: 'My Watchlist',
      items: [
        { symbol: 'BTC/USDT', exchange: 'binance', lastPrice: null, change24h: null, volume24h: null, addedAt: Date.now() },
        { symbol: 'ETH/USDT', exchange: 'binance', lastPrice: null, change24h: null, volume24h: null, addedAt: Date.now() },
        { symbol: 'SOL/USDT', exchange: 'binance', lastPrice: null, change24h: null, volume24h: null, addedAt: Date.now() },
      ]
    }
  ],
  activeWatchlistId: 'default',
  indicators: [],

  selectedOrderType: 'limit',
  selectedSide: 'buy',
  orderAmount: 0,
  orderPrice: null,
  stopPrice: null,
  stopLossPrice: null,
  takeProfitPrice: null,
  trailingStopPercent: null,
  showQuickTrade: true,

  // Order Type & Side
  setSelectedOrderType: (type) => set({ selectedOrderType: type }),
  setSelectedSide: (side) => set({ selectedSide: side }),
  setOrderAmount: (amount) => set({ orderAmount: amount }),
  setOrderPrice: (price) => set({ orderPrice: price }),
  setStopPrice: (price) => set({ stopPrice: price }),
  setStopLossPrice: (price) => set({ stopLossPrice: price }),
  setTakeProfitPrice: (price) => set({ takeProfitPrice: price }),
  setTrailingStopPercent: (percent) => set({ trailingStopPercent: percent }),

  // Place Order
  placeOrder: (symbol) => {
    const state = get();
    const now = Date.now();

    const newOrder: Order = {
      id: generateId(),
      symbol,
      type: state.selectedOrderType,
      side: state.selectedSide,
      price: state.selectedOrderType === 'market' ? null : state.orderPrice,
      stopPrice: ['stop', 'stop_limit'].includes(state.selectedOrderType) ? state.stopPrice : null,
      amount: state.orderAmount,
      filled: 0,
      remaining: state.orderAmount,
      status: state.selectedOrderType === 'market' ? 'filled' : 'open',
      stopLoss: state.stopLossPrice,
      takeProfit: state.takeProfitPrice,
      trailingStop: state.trailingStopPercent,
      createdAt: now,
      updatedAt: now,
    };

    // If market order, simulate instant fill and create position
    if (state.selectedOrderType === 'market') {
      const position: Position = {
        id: generateId(),
        symbol,
        side: state.selectedSide === 'buy' ? 'long' : 'short',
        entryPrice: state.orderPrice || 0,
        currentPrice: state.orderPrice || 0,
        amount: state.orderAmount,
        leverage: 1,
        unrealizedPnl: 0,
        unrealizedPnlPercent: 0,
        stopLoss: state.stopLossPrice,
        takeProfit: state.takeProfitPrice,
        trailingStop: state.trailingStopPercent,
        liquidationPrice: null,
        margin: state.orderAmount * (state.orderPrice || 0),
        createdAt: now,
      };

      set((s) => ({
        orders: [...s.orders, newOrder],
        orderHistory: [...s.orderHistory, newOrder],
        positions: [...s.positions, position],
      }));
    } else {
      set((s) => ({
        orders: [...s.orders, newOrder],
        openOrders: [...s.openOrders, newOrder],
      }));
    }

    return newOrder;
  },

  // Cancel Order
  cancelOrder: (orderId) => {
    set((state) => {
      const order = state.orders.find((o) => o.id === orderId);
      if (!order) return state;

      const cancelledOrder = { ...order, status: 'cancelled' as const, updatedAt: Date.now() };

      return {
        orders: state.orders.map((o) => o.id === orderId ? cancelledOrder : o),
        openOrders: state.openOrders.filter((o) => o.id !== orderId),
        orderHistory: [...state.orderHistory, cancelledOrder],
      };
    });
  },

  // Edit Order
  editOrder: (orderId, updates) => {
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === orderId ? { ...o, ...updates, updatedAt: Date.now() } : o
      ),
      openOrders: state.openOrders.map((o) =>
        o.id === orderId ? { ...o, ...updates, updatedAt: Date.now() } : o
      ),
    }));
  },

  // Close Position
  closePosition: (positionId) => {
    set((state) => ({
      positions: state.positions.filter((p) => p.id !== positionId),
    }));
  },

  // Modify Position
  modifyPosition: (positionId, updates) => {
    set((state) => ({
      positions: state.positions.map((p) =>
        p.id === positionId ? { ...p, ...updates } : p
      ),
    }));
  },

  // Reverse Position
  reversePosition: (positionId) => {
    set((state) => ({
      positions: state.positions.map((p) => {
        if (p.id !== positionId) return p;
        return {
          ...p,
          side: p.side === 'long' ? 'short' : 'long',
          entryPrice: p.currentPrice,
          unrealizedPnl: 0,
          unrealizedPnlPercent: 0,
        };
      }),
    }));
  },

  // Update Position Prices
  updatePositionPrices: (symbol, currentPrice) => {
    set((state) => ({
      positions: state.positions.map((p) => {
        if (p.symbol !== symbol) return p;

        const pnlMultiplier = p.side === 'long' ? 1 : -1;
        const priceDiff = (currentPrice - p.entryPrice) * pnlMultiplier;
        const unrealizedPnl = priceDiff * p.amount;
        const unrealizedPnlPercent = (priceDiff / p.entryPrice) * 100;

        return {
          ...p,
          currentPrice,
          unrealizedPnl,
          unrealizedPnlPercent,
        };
      }),
    }));
  },

  // Create Alert
  createAlert: (symbol, type, condition, value, message, indicatorName) => {
    const alert: Alert = {
      id: generateId(),
      symbol,
      type,
      condition,
      value,
      indicatorName,
      message,
      isActive: true,
      isTriggered: false,
      createdAt: Date.now(),
      triggeredAt: null,
    };

    set((state) => ({
      alerts: [...state.alerts, alert],
    }));

    return alert;
  },

  // Delete Alert
  deleteAlert: (alertId) => {
    set((state) => ({
      alerts: state.alerts.filter((a) => a.id !== alertId),
    }));
  },

  // Toggle Alert
  toggleAlert: (alertId) => {
    set((state) => ({
      alerts: state.alerts.map((a) =>
        a.id === alertId ? { ...a, isActive: !a.isActive } : a
      ),
    }));
  },

  // Check Alerts
  checkAlerts: (symbol, price) => {
    const state = get();
    const triggeredAlerts: Alert[] = [];

    state.alerts.forEach((alert) => {
      if (!alert.isActive || alert.isTriggered || alert.symbol !== symbol) return;

      let shouldTrigger = false;

      switch (alert.condition) {
        case 'crosses_above':
        case 'greater_than':
          shouldTrigger = price > alert.value;
          break;
        case 'crosses_below':
        case 'less_than':
          shouldTrigger = price < alert.value;
          break;
      }

      if (shouldTrigger) {
        triggeredAlerts.push(alert);
      }
    });

    if (triggeredAlerts.length > 0) {
      set((state) => ({
        alerts: state.alerts.map((a) =>
          triggeredAlerts.find((t) => t.id === a.id)
            ? { ...a, isTriggered: true, triggeredAt: Date.now() }
            : a
        ),
      }));
    }

    return triggeredAlerts;
  },

  // Watchlist Actions
  createWatchlist: (name) => {
    const watchlist: Watchlist = {
      id: generateId(),
      name,
      items: [],
    };

    set((state) => ({
      watchlists: [...state.watchlists, watchlist],
    }));

    return watchlist;
  },

  deleteWatchlist: (watchlistId) => {
    set((state) => ({
      watchlists: state.watchlists.filter((w) => w.id !== watchlistId),
      activeWatchlistId: state.activeWatchlistId === watchlistId
        ? (state.watchlists[0]?.id || null)
        : state.activeWatchlistId,
    }));
  },

  setActiveWatchlist: (watchlistId) => {
    set({ activeWatchlistId: watchlistId });
  },

  addToWatchlist: (watchlistId, item) => {
    set((state) => ({
      watchlists: state.watchlists.map((w) => {
        if (w.id !== watchlistId) return w;
        if (w.items.find((i) => i.symbol === item.symbol)) return w;
        return {
          ...w,
          items: [...w.items, { ...item, addedAt: Date.now() }],
        };
      }),
    }));
  },

  removeFromWatchlist: (watchlistId, symbol) => {
    set((state) => ({
      watchlists: state.watchlists.map((w) => {
        if (w.id !== watchlistId) return w;
        return {
          ...w,
          items: w.items.filter((i) => i.symbol !== symbol),
        };
      }),
    }));
  },

  updateWatchlistPrices: (updates) => {
    set((state) => ({
      watchlists: state.watchlists.map((w) => ({
        ...w,
        items: w.items.map((item) => {
          const update = updates.find((u) => u.symbol === item.symbol);
          if (!update) return item;
          return {
            ...item,
            lastPrice: update.lastPrice,
            change24h: update.change24h,
            volume24h: update.volume24h,
          };
        }),
      })),
    }));
  },

  // Indicator Actions
  addIndicator: (indicator) => {
    const newIndicator: IndicatorConfig = {
      ...indicator,
      id: generateId(),
    };

    set((state) => ({
      indicators: [...state.indicators, newIndicator],
    }));
  },

  removeIndicator: (indicatorId) => {
    set((state) => ({
      indicators: state.indicators.filter((i) => i.id !== indicatorId),
    }));
  },

  updateIndicator: (indicatorId, updates) => {
    set((state) => ({
      indicators: state.indicators.map((i) =>
        i.id === indicatorId ? { ...i, ...updates } : i
      ),
    }));
  },

  toggleIndicatorVisibility: (indicatorId) => {
    set((state) => ({
      indicators: state.indicators.map((i) =>
        i.id === indicatorId ? { ...i, visible: !i.visible } : i
      ),
    }));
  },

  // Quick Trade
  toggleQuickTrade: () => {
    set((state) => ({ showQuickTrade: !state.showQuickTrade }));
  },
}));
