/**
 * Backtest Panel - Run and visualize backtests on Hinance engine
 */

import { useState, useCallback } from 'react';
import { useSignalLayerStore } from '../stores/signalLayerStore';
import type { BacktestConfig, BacktestTrade } from '../stores/signalLayerStore';

// Metric Card
function MetricCard({ label, value, suffix = '', trend }: {
    label: string;
    value: string | number;
    suffix?: string;
    trend?: 'up' | 'down' | 'neutral';
}) {
    const trendColor = trend === 'up' ? 'text-green-400' :
        trend === 'down' ? 'text-red-400' : 'text-white';

    return (
        <div className="p-2 rounded bg-gray-700/50">
            <div className="text-xs text-gray-500 mb-1">{label}</div>
            <div className={`text-lg font-bold ${trendColor}`}>
                {typeof value === 'number' ? value.toFixed(2) : value}{suffix}
            </div>
        </div>
    );
}

// Tier Distribution Bar
function TierDistribution({ distribution }: { distribution: { T1: number; T2: number; T3: number; T4: number } }) {
    const total = distribution.T1 + distribution.T2 + distribution.T3 + distribution.T4;
    if (total === 0) return null;

    const pcts = {
        T1: (distribution.T1 / total) * 100,
        T2: (distribution.T2 / total) * 100,
        T3: (distribution.T3 / total) * 100,
        T4: (distribution.T4 / total) * 100,
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Tier Distribution</span>
                <span>{total} trades</span>
            </div>
            <div className="flex h-3 rounded overflow-hidden">
                <div className="bg-green-500" style={{ width: `${pcts.T1}%` }} />
                <div className="bg-yellow-500" style={{ width: `${pcts.T2}%` }} />
                <div className="bg-orange-500" style={{ width: `${pcts.T3}%` }} />
                <div className="bg-red-500" style={{ width: `${pcts.T4}%` }} />
            </div>
            <div className="flex justify-between text-xs">
                <span className="text-green-400">T1: {pcts.T1.toFixed(0)}%</span>
                <span className="text-yellow-400">T2: {pcts.T2.toFixed(0)}%</span>
                <span className="text-orange-400">T3: {pcts.T3.toFixed(0)}%</span>
                <span className="text-red-400">T4: {pcts.T4.toFixed(0)}%</span>
            </div>
        </div>
    );
}

// Mini Equity Curve
function MiniEquityCurve({ data }: { data: { time: number; value: number }[] }) {
    if (!data || data.length < 2) return null;

    const min = Math.min(...data.map(d => d.value));
    const max = Math.max(...data.map(d => d.value));
    const range = max - min || 1;

    const points = data.map((d, i) => {
        const x = (i / (data.length - 1)) * 100;
        const y = 100 - ((d.value - min) / range) * 100;
        return `${x},${y}`;
    }).join(' ');

    const isPositive = data[data.length - 1].value >= data[0].value;

    return (
        <div className="h-16 bg-gray-700/50 rounded p-2">
            <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <polyline
                    points={points}
                    fill="none"
                    stroke={isPositive ? '#22c55e' : '#ef4444'}
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>
        </div>
    );
}

// Trade List
function TradeList({ trades }: { trades: BacktestTrade[] }) {
    const recentTrades = trades.slice(-10).reverse();

    return (
        <div className="space-y-1 max-h-40 overflow-y-auto">
            {recentTrades.map((trade) => (
                <div
                    key={trade.id}
                    className="flex items-center justify-between p-2 bg-gray-700/50 rounded text-xs"
                >
                    <div className="flex items-center gap-2">
                        <span className={trade.side === 'buy' ? 'text-green-400' : 'text-red-400'}>
                            {trade.side === 'buy' ? '▲' : '▼'}
                        </span>
                        <span className="font-mono text-gray-300">${trade.entry_price.toFixed(2)}</span>
                        <span className="text-gray-500">→</span>
                        <span className="font-mono text-gray-300">${trade.exit_price.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className={`font-mono ${trade.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {trade.pnl >= 0 ? '+' : ''}{trade.pnl_pct.toFixed(2)}%
                        </span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] ${trade.tier === 'T1' ? 'bg-green-500/20 text-green-400' :
                                trade.tier === 'T2' ? 'bg-yellow-500/20 text-yellow-400' :
                                    'bg-orange-500/20 text-orange-400'
                            }`}>
                            {trade.tier}
                        </span>
                    </div>
                </div>
            ))}
        </div>
    );
}

// Main Backtest Panel
export function BacktestPanel() {
    const {
        backtestRunning,
        backtestProgress,
        backtestMetrics,
        backtestConfig,
        startBacktest,
        stopBacktest,
    } = useSignalLayerStore();

    const [showConfig, setShowConfig] = useState(true);
    const [localConfig, setLocalConfig] = useState<BacktestConfig>(backtestConfig);

    const handleStart = useCallback(() => {
        startBacktest(localConfig);
        setShowConfig(false);
    }, [localConfig, startBacktest]);

    return (
        <div className="bg-gray-800/50 rounded-lg overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2 border-b border-gray-700">
                <div className="flex items-center gap-2">
                    <span className="text-blue-400">📈</span>
                    <span className="font-semibold text-sm text-white">Backtest</span>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setShowConfig(!showConfig)}
                        className={`p-1.5 rounded transition-colors ${showConfig ? 'bg-blue-500/20 text-blue-400' : 'hover:bg-gray-700 text-gray-400'
                            }`}
                    >
                        ⚙️
                    </button>
                    {backtestRunning && (
                        <button
                            onClick={stopBacktest}
                            className="p-1.5 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30"
                        >
                            ⏸
                        </button>
                    )}
                </div>
            </div>

            <div className="p-3">
                {/* Progress Bar */}
                {backtestRunning && (
                    <div className="mb-3">
                        <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-gray-400">Progress</span>
                            <span className="font-mono text-white">{backtestProgress.toFixed(0)}%</span>
                        </div>
                        <div className="h-2 bg-gray-700 rounded overflow-hidden">
                            <div
                                className="h-full bg-blue-500 transition-all duration-300"
                                style={{ width: `${backtestProgress}%` }}
                            />
                        </div>
                    </div>
                )}

                {/* Config Form */}
                {showConfig && (
                    <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-2">
                            <div>
                                <label className="block text-xs text-gray-500 mb-1">Symbol</label>
                                <select
                                    value={localConfig.symbol}
                                    onChange={(e) => setLocalConfig({ ...localConfig, symbol: e.target.value })}
                                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1.5 text-sm text-white"
                                    disabled={backtestRunning}
                                >
                                    <option value="BTCUSDT">BTCUSDT</option>
                                    <option value="ETHUSDT">ETHUSDT</option>
                                    <option value="SOLUSDT">SOLUSDT</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs text-gray-500 mb-1">Start</label>
                                <input
                                    type="date"
                                    value={localConfig.start_date}
                                    onChange={(e) => setLocalConfig({ ...localConfig, start_date: e.target.value })}
                                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1.5 text-sm text-white"
                                    disabled={backtestRunning}
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-gray-500 mb-1">End</label>
                                <input
                                    type="date"
                                    value={localConfig.end_date}
                                    onChange={(e) => setLocalConfig({ ...localConfig, end_date: e.target.value })}
                                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1.5 text-sm text-white"
                                    disabled={backtestRunning}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="block text-xs text-gray-500 mb-1">Capital</label>
                                <input
                                    type="number"
                                    value={localConfig.initial_capital}
                                    onChange={(e) => setLocalConfig({ ...localConfig, initial_capital: parseFloat(e.target.value) || 0 })}
                                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1.5 text-sm text-white"
                                    disabled={backtestRunning}
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-gray-500 mb-1">Leverage</label>
                                <input
                                    type="number"
                                    value={localConfig.leverage}
                                    onChange={(e) => setLocalConfig({ ...localConfig, leverage: parseFloat(e.target.value) || 1 })}
                                    min={1}
                                    max={20}
                                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1.5 text-sm text-white"
                                    disabled={backtestRunning}
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-4 text-xs text-gray-300">
                            <label className="flex items-center gap-1.5">
                                <input
                                    type="checkbox"
                                    checked={localConfig.enable_layer1}
                                    onChange={(e) => setLocalConfig({ ...localConfig, enable_layer1: e.target.checked })}
                                    className="rounded"
                                    disabled={backtestRunning}
                                />
                                L1
                            </label>
                            <label className="flex items-center gap-1.5">
                                <input
                                    type="checkbox"
                                    checked={localConfig.enable_layer2}
                                    onChange={(e) => setLocalConfig({ ...localConfig, enable_layer2: e.target.checked })}
                                    className="rounded"
                                    disabled={backtestRunning}
                                />
                                L2
                            </label>
                            <label className="flex items-center gap-1.5">
                                <input
                                    type="checkbox"
                                    checked={localConfig.enable_layer3}
                                    onChange={(e) => setLocalConfig({ ...localConfig, enable_layer3: e.target.checked })}
                                    className="rounded"
                                    disabled={backtestRunning}
                                />
                                L3
                            </label>
                        </div>

                        <button
                            onClick={handleStart}
                            disabled={backtestRunning}
                            className={`w-full py-2 rounded font-medium flex items-center justify-center gap-2 transition-colors ${backtestRunning
                                    ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                                    : 'bg-blue-500 hover:bg-blue-600 text-white'
                                }`}
                        >
                            {backtestRunning ? (
                                <>⏳ Running...</>
                            ) : (
                                <>▶ Run Backtest</>
                            )}
                        </button>
                    </div>
                )}

                {/* Results */}
                {backtestMetrics && !showConfig && (
                    <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-2">
                            <MetricCard
                                label="Sharpe"
                                value={backtestMetrics.sharpe_ratio}
                                trend={backtestMetrics.sharpe_ratio > 1 ? 'up' : backtestMetrics.sharpe_ratio < 0 ? 'down' : 'neutral'}
                            />
                            <MetricCard
                                label="Return"
                                value={backtestMetrics.total_return}
                                suffix="%"
                                trend={backtestMetrics.total_return > 0 ? 'up' : 'down'}
                            />
                            <MetricCard
                                label="Max DD"
                                value={backtestMetrics.max_drawdown}
                                suffix="%"
                                trend="down"
                            />
                        </div>

                        <div className="grid grid-cols-4 gap-2 text-xs">
                            <div className="bg-gray-700/50 p-2 rounded">
                                <div className="text-gray-500">Win Rate</div>
                                <div className="font-mono text-white">{(backtestMetrics.win_rate * 100).toFixed(1)}%</div>
                            </div>
                            <div className="bg-gray-700/50 p-2 rounded">
                                <div className="text-gray-500">Sortino</div>
                                <div className="font-mono text-white">{backtestMetrics.sortino_ratio.toFixed(2)}</div>
                            </div>
                            <div className="bg-gray-700/50 p-2 rounded">
                                <div className="text-gray-500">PF</div>
                                <div className="font-mono text-white">{backtestMetrics.profit_factor.toFixed(2)}</div>
                            </div>
                            <div className="bg-gray-700/50 p-2 rounded">
                                <div className="text-gray-500">Trades</div>
                                <div className="font-mono text-white">{backtestMetrics.total_trades}</div>
                            </div>
                        </div>

                        <div>
                            <div className="text-xs text-gray-500 mb-1">Equity Curve</div>
                            <MiniEquityCurve data={backtestMetrics.equity_curve} />
                        </div>

                        <TierDistribution distribution={backtestMetrics.tier_distribution} />

                        {backtestMetrics.trade_markers.length > 0 && (
                            <div>
                                <div className="text-xs text-gray-500 mb-2">Recent Trades</div>
                                <TradeList trades={backtestMetrics.trade_markers} />
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default BacktestPanel;
