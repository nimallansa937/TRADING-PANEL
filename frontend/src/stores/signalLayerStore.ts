/**
 * Signal Layer Store - Zustand store for HIMARI signal layers
 * Connects to Layer 1, L1v2, L2v2, Layer 3, and Hinance Engine
 */

import { create } from 'zustand';

// Layer 1 Signal Output (60D feature vector)
export interface Layer1Signal {
    symbol: string;
    timestamp: number;
    momentum: number;
    mean_reversion: number;
    volatility: number;
    garch_volatility: number;
    regime: 'BULL' | 'BEAR' | 'RANGE';
    regime_confidence: number;
    hurst: number;
    hurst_regime: string;
    p_bullish: number;
    knn_confidence: number;
    ensemble_signal: number;
    ds_decision: string;
    ds_confidence: number;
    ds_uncertainty: number;
    should_trade: boolean;
    volume_delta: number;
    rvol_zscore: number;
    obi: number;
    kalman_price: number;
    smoothed_price: number;
    z_score: number;
    srm_score: number;
    srm_action: string;
    composite_signal: number;
    latency_ms: number;
}

// Layer 2 Tactical Decision
export interface Layer2Decision {
    action: 'STRONG_BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG_SELL';
    confidence: number;
    tier: 'T1' | 'T2' | 'T3' | 'T4';
    reason: string;
    latency_ms: number;
    composite_score: number;
    regime_label: string;
    cascade_risk: number;
    sentiment_trend: number;
}

// Layer 3 Position Sizing
export interface Layer3Output {
    symbol: string;
    position_size: number;
    position_size_usd: number;
    risk_adjusted_size: number;
    volatility_target: number;
    regime_adjustment: number;
    circuit_breaker_status: string;
    max_position: number;
    kelly_fraction: number;
    confidence: number;
    latency_ms: number;
}

// Backtest Results
export interface BacktestMetrics {
    sharpe_ratio: number;
    sortino_ratio: number;
    max_drawdown: number;
    total_return: number;
    win_rate: number;
    profit_factor: number;
    total_trades: number;
    avg_trade_pnl: number;
    avg_holding_period: string;
    calmar_ratio: number;
    tier_distribution: {
        T1: number;
        T2: number;
        T3: number;
        T4: number;
    };
    monthly_returns: number[];
    equity_curve: { time: number; value: number }[];
    drawdown_curve: { time: number; value: number }[];
    trade_markers: BacktestTrade[];
}

export interface BacktestTrade {
    id: string;
    entry_time: number;
    exit_time: number;
    entry_price: number;
    exit_price: number;
    side: 'buy' | 'sell';
    pnl: number;
    pnl_pct: number;
    tier: string;
    regime: string;
    signal_confidence: number;
}

// Backtest Configuration
export interface BacktestConfig {
    symbol: string;
    start_date: string;
    end_date: string;
    initial_capital: number;
    leverage: number;
    fee_rate: number;
    slippage_model: 'fixed' | 'dynamic';
    enable_layer1: boolean;
    enable_layer2: boolean;
    enable_layer3: boolean;
}

interface SignalLayerState {
    // Signal Layer Data
    layer1: Layer1Signal | null;
    layer2: Layer2Decision | null;
    layer3: Layer3Output | null;

    // Historical signals for chart
    layer1History: Layer1Signal[];
    layer2History: Layer2Decision[];

    // Backtest
    backtestRunning: boolean;
    backtestProgress: number;
    backtestMetrics: BacktestMetrics | null;
    backtestConfig: BacktestConfig;

    // Connection status
    layer1Connected: boolean;
    layer2Connected: boolean;
    layer3Connected: boolean;

    // Error handling
    error: string | null;

    // Actions
    setLayer1Signal: (signal: Layer1Signal) => void;
    setLayer2Decision: (decision: Layer2Decision) => void;
    setLayer3Output: (output: Layer3Output) => void;
    addToLayer1History: (signal: Layer1Signal) => void;
    addToLayer2History: (decision: Layer2Decision) => void;
    setConnectionStatus: (layer: 'layer1' | 'layer2' | 'layer3', connected: boolean) => void;
    startBacktest: (config: BacktestConfig) => Promise<void>;
    stopBacktest: () => void;
    setBacktestMetrics: (metrics: BacktestMetrics) => void;
    setError: (error: string | null) => void;
    clearHistory: () => void;
}

// API Base URLs
const API_BASE = 'http://localhost:8001';
const SIGNAL_WS_URL = 'ws://localhost:8001/ws/signals';

export const useSignalLayerStore = create<SignalLayerState>((set, get) => ({
    // Initial State
    layer1: null,
    layer2: null,
    layer3: null,
    layer1History: [],
    layer2History: [],
    backtestRunning: false,
    backtestProgress: 0,
    backtestMetrics: null,
    backtestConfig: {
        symbol: 'BTCUSDT',
        start_date: '2024-01-01',
        end_date: '2024-12-31',
        initial_capital: 100000,
        leverage: 1,
        fee_rate: 0.001,
        slippage_model: 'dynamic',
        enable_layer1: true,
        enable_layer2: true,
        enable_layer3: true,
    },
    layer1Connected: false,
    layer2Connected: false,
    layer3Connected: false,
    error: null,

    // Actions
    setLayer1Signal: (signal) => {
        set({ layer1: signal });
        get().addToLayer1History(signal);
    },

    setLayer2Decision: (decision) => {
        set({ layer2: decision });
        get().addToLayer2History(decision);
    },

    setLayer3Output: (output) => set({ layer3: output }),

    addToLayer1History: (signal) => set((state) => ({
        layer1History: [...state.layer1History.slice(-499), signal]
    })),

    addToLayer2History: (decision) => set((state) => ({
        layer2History: [...state.layer2History.slice(-499), decision]
    })),

    setConnectionStatus: (layer, connected) => set({
        [`${layer}Connected`]: connected
    } as Partial<SignalLayerState>),

    startBacktest: async (config) => {
        set({
            backtestRunning: true,
            backtestProgress: 0,
            backtestMetrics: null,
            backtestConfig: config,
            error: null
        });

        try {
            const response = await fetch(`${API_BASE}/api/backtest/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(config),
            });

            if (!response.ok) {
                throw new Error(`Backtest failed: ${response.statusText}`);
            }

            const result = await response.json();

            const pollInterval = setInterval(async () => {
                try {
                    const progressResponse = await fetch(`${API_BASE}/api/backtest/progress/${result.backtest_id}`);
                    const progressData = await progressResponse.json();

                    set({ backtestProgress: progressData.progress });

                    if (progressData.status === 'completed') {
                        clearInterval(pollInterval);
                        set({
                            backtestRunning: false,
                            backtestMetrics: progressData.metrics
                        });
                    } else if (progressData.status === 'failed') {
                        clearInterval(pollInterval);
                        set({
                            backtestRunning: false,
                            error: progressData.error
                        });
                    }
                } catch (e) {
                    console.error('Polling error:', e);
                }
            }, 1000);

        } catch (error) {
            set({
                backtestRunning: false,
                error: error instanceof Error ? error.message : 'Backtest failed'
            });
        }
    },

    stopBacktest: () => set({
        backtestRunning: false,
        backtestProgress: 0
    }),

    setBacktestMetrics: (metrics) => set({ backtestMetrics: metrics }),

    setError: (error) => set({ error }),

    clearHistory: () => set({
        layer1History: [],
        layer2History: []
    }),
}));

// WebSocket connection for real-time signal updates
let signalWs: WebSocket | null = null;

export function initSignalWebSocket() {
    const store = useSignalLayerStore.getState();

    if (signalWs?.readyState === WebSocket.OPEN) {
        return;
    }

    try {
        signalWs = new WebSocket(SIGNAL_WS_URL);

        signalWs.onopen = () => {
            console.log('Signal WebSocket connected');
            store.setConnectionStatus('layer1', true);
            store.setConnectionStatus('layer2', true);
            store.setConnectionStatus('layer3', true);
        };

        signalWs.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);

                switch (data.type) {
                    case 'layer1':
                        store.setLayer1Signal(data.payload);
                        break;
                    case 'layer2':
                        store.setLayer2Decision(data.payload);
                        break;
                    case 'layer3':
                        store.setLayer3Output(data.payload);
                        break;
                    case 'backtest_progress':
                        useSignalLayerStore.setState({
                            backtestProgress: data.payload.progress
                        });
                        break;
                    case 'backtest_complete':
                        useSignalLayerStore.setState({
                            backtestRunning: false,
                            backtestMetrics: data.payload.metrics
                        });
                        break;
                }
            } catch (e) {
                console.error('Failed to parse signal message:', e);
            }
        };

        signalWs.onclose = () => {
            console.log('Signal WebSocket disconnected');
            store.setConnectionStatus('layer1', false);
            store.setConnectionStatus('layer2', false);
            store.setConnectionStatus('layer3', false);
            setTimeout(initSignalWebSocket, 5000);
        };

        signalWs.onerror = (error) => {
            console.error('Signal WebSocket error:', error);
            store.setError('Signal connection error');
        };

    } catch (error) {
        console.error('Failed to connect to signal WebSocket:', error);
    }
}
