/**
 * Backtest Chart Overlay - Renders backtest results and signals on the trading chart
 */

import { useEffect, useRef, useCallback } from 'react';
import type { IChartApi, ISeriesApi, Time } from 'lightweight-charts';
import { useSignalLayerStore } from '../stores/signalLayerStore';
import type { BacktestTrade } from '../stores/signalLayerStore';

interface BacktestChartOverlayProps {
    chart: IChartApi | null;
    candleSeries: ISeriesApi<"Candlestick"> | null;
}

export function useBacktestChartOverlay({ chart, candleSeries }: BacktestChartOverlayProps) {
    const { backtestMetrics, layer1, layer2 } = useSignalLayerStore();

    const equitySeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
    const drawdownSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
    const signalMarkersRef = useRef<ReturnType<ISeriesApi<"Candlestick">['createPriceLine']>[]>([]);
    const tradeMarkersRef = useRef<Map<string, ReturnType<ISeriesApi<"Candlestick">['createPriceLine']>>>(new Map());

    // Create equity curve overlay
    const createEquityOverlay = useCallback(() => {
        if (!chart || !backtestMetrics?.equity_curve?.length) return;

        // Remove existing series
        if (equitySeriesRef.current) {
            try {
                chart.removeSeries(equitySeriesRef.current);
            } catch (e) {
                // Series may already be removed
            }
        }

        // Create new line series for equity curve (v4 API)
        const equitySeries = chart.addLineSeries({
            color: '#2962FF',
            lineWidth: 2,
            priceScaleId: 'equity',
            visible: true,
        });

        // Configure separate price scale
        equitySeries.priceScale().applyOptions({
            scaleMargins: { top: 0.85, bottom: 0 },
            visible: false,
        });

        // Set equity data
        const equityData = backtestMetrics.equity_curve.map(point => ({
            time: point.time as Time,
            value: point.value,
        }));

        equitySeries.setData(equityData);
        equitySeriesRef.current = equitySeries;

    }, [chart, backtestMetrics]);

    // Create drawdown overlay
    const createDrawdownOverlay = useCallback(() => {
        if (!chart || !backtestMetrics?.drawdown_curve?.length) return;

        // Remove existing series
        if (drawdownSeriesRef.current) {
            try {
                chart.removeSeries(drawdownSeriesRef.current);
            } catch (e) {
                // Series may already be removed
            }
        }

        // Create histogram for drawdown (v4 API)
        const drawdownSeries = chart.addHistogramSeries({
            color: '#F23645',
            priceScaleId: 'drawdown',
        });

        drawdownSeries.priceScale().applyOptions({
            scaleMargins: { top: 0.9, bottom: 0 },
            visible: false,
        });

        const drawdownData = backtestMetrics.drawdown_curve.map(point => ({
            time: point.time as Time,
            value: Math.abs(point.value),
            color: point.value < -10 ? '#F23645' :
                   point.value < -5 ? '#FF9800' :
                   'rgba(242, 54, 69, 0.3)',
        }));

        drawdownSeries.setData(drawdownData);
        drawdownSeriesRef.current = drawdownSeries;

    }, [chart, backtestMetrics]);

    // Add trade markers to chart
    const addTradeMarkers = useCallback(() => {
        if (!candleSeries || !backtestMetrics?.trade_markers?.length) return;

        // Clear existing markers
        tradeMarkersRef.current.forEach(line => {
            try {
                candleSeries.removePriceLine(line);
            } catch (e) {
                // Line may already be removed
            }
        });
        tradeMarkersRef.current.clear();

        // Add markers for each trade
        backtestMetrics.trade_markers.forEach((trade: BacktestTrade) => {
            const isBuy = trade.side === 'buy';
            const isProfitable = trade.pnl >= 0;

            // Entry marker
            const entryLine = candleSeries.createPriceLine({
                price: trade.entry_price,
                color: isBuy ? '#089981' : '#F23645',
                lineWidth: 1,
                lineStyle: 2, // Dashed
                axisLabelVisible: false,
                title: '',
            });
            tradeMarkersRef.current.set(`entry-${trade.id}`, entryLine);

            // Exit marker
            const exitLine = candleSeries.createPriceLine({
                price: trade.exit_price,
                color: isProfitable ? '#089981' : '#F23645',
                lineWidth: 1,
                lineStyle: 1, // Dotted
                axisLabelVisible: false,
                title: `${isProfitable ? '+' : ''}${trade.pnl_pct.toFixed(1)}%`,
            });
            tradeMarkersRef.current.set(`exit-${trade.id}`, exitLine);
        });

    }, [candleSeries, backtestMetrics]);

    // Add real-time signal markers
    const addSignalMarkers = useCallback(() => {
        if (!candleSeries) return;

        // Clear existing signal markers
        signalMarkersRef.current.forEach(line => {
            try {
                candleSeries.removePriceLine(line);
            } catch (e) {
                // Line may already be removed
            }
        });
        signalMarkersRef.current = [];

        // Add Layer 2 action indicator
        if (layer2 && layer2.action !== 'HOLD') {
            const actionColors: Record<string, string> = {
                STRONG_BUY: '#089981',
                BUY: '#26a69a',
                SELL: '#ef5350',
                STRONG_SELL: '#F23645',
            };

            // Add a subtle price line for current signal
            if (layer1?.kalman_price) {
                const signalLine = candleSeries.createPriceLine({
                    price: layer1.kalman_price,
                    color: actionColors[layer2.action] || '#758696',
                    lineWidth: 1,
                    lineStyle: 3, // Large dashed
                    axisLabelVisible: true,
                    title: `${layer2.action} (${(layer2.confidence * 100).toFixed(0)}%)`,
                });
                signalMarkersRef.current.push(signalLine);
            }
        }

    }, [candleSeries, layer1, layer2]);

    // Effect to update overlays when backtest results change
    useEffect(() => {
        if (backtestMetrics) {
            createEquityOverlay();
            createDrawdownOverlay();
            addTradeMarkers();
        }
    }, [backtestMetrics, createEquityOverlay, createDrawdownOverlay, addTradeMarkers]);

    // Effect to update signal markers
    useEffect(() => {
        addSignalMarkers();
    }, [layer1, layer2, addSignalMarkers]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            // Remove all overlays
            if (chart) {
                if (equitySeriesRef.current) {
                    try {
                        chart.removeSeries(equitySeriesRef.current);
                    } catch (e) { }
                }
                if (drawdownSeriesRef.current) {
                    try {
                        chart.removeSeries(drawdownSeriesRef.current);
                    } catch (e) { }
                }
            }

            // Remove all markers
            if (candleSeries) {
                signalMarkersRef.current.forEach(line => {
                    try {
                        candleSeries.removePriceLine(line);
                    } catch (e) { }
                });
                tradeMarkersRef.current.forEach(line => {
                    try {
                        candleSeries.removePriceLine(line);
                    } catch (e) { }
                });
            }
        };
    }, [chart, candleSeries]);

    return {
        hasEquityOverlay: !!equitySeriesRef.current,
        hasDrawdownOverlay: !!drawdownSeriesRef.current,
        tradeMarkerCount: tradeMarkersRef.current.size,
    };
}

// Backtest metrics overlay component (positioned on chart)
export function BacktestMetricsOverlay() {
    const { backtestMetrics, backtestRunning, backtestProgress } = useSignalLayerStore();

    if (!backtestMetrics && !backtestRunning) return null;

    return (
        <div className="absolute top-2 left-2 z-10 pointer-events-none">
            {backtestRunning ? (
                <div className="bg-tv-bg-primary/90 backdrop-blur-sm border border-tv-bg-tertiary rounded-lg p-3 pointer-events-auto">
                    <div className="flex items-center gap-2 text-sm">
                        <div className="w-4 h-4 border-2 border-tv-accent border-t-transparent rounded-full animate-spin" />
                        <span className="text-white">Backtesting... {backtestProgress.toFixed(0)}%</span>
                    </div>
                    <div className="mt-2 h-1.5 bg-tv-bg-tertiary rounded overflow-hidden">
                        <div
                            className="h-full bg-tv-accent transition-all"
                            style={{ width: `${backtestProgress}%` }}
                        />
                    </div>
                </div>
            ) : backtestMetrics ? (
                <div className="bg-tv-bg-primary/90 backdrop-blur-sm border border-tv-bg-tertiary rounded-lg p-3 pointer-events-auto">
                    <div className="grid grid-cols-4 gap-3 text-xs">
                        <div>
                            <div className="text-tv-text-secondary">Sharpe</div>
                            <div className={`font-mono font-bold ${
                                backtestMetrics.sharpe_ratio > 1 ? 'text-tv-bullish' :
                                backtestMetrics.sharpe_ratio < 0 ? 'text-tv-bearish' : 'text-white'
                            }`}>
                                {backtestMetrics.sharpe_ratio.toFixed(2)}
                            </div>
                        </div>
                        <div>
                            <div className="text-tv-text-secondary">Return</div>
                            <div className={`font-mono font-bold ${
                                backtestMetrics.total_return > 0 ? 'text-tv-bullish' : 'text-tv-bearish'
                            }`}>
                                {backtestMetrics.total_return > 0 ? '+' : ''}{backtestMetrics.total_return.toFixed(1)}%
                            </div>
                        </div>
                        <div>
                            <div className="text-tv-text-secondary">Max DD</div>
                            <div className="font-mono font-bold text-tv-bearish">
                                {backtestMetrics.max_drawdown.toFixed(1)}%
                            </div>
                        </div>
                        <div>
                            <div className="text-tv-text-secondary">Win Rate</div>
                            <div className="font-mono font-bold text-white">
                                {(backtestMetrics.win_rate * 100).toFixed(1)}%
                            </div>
                        </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-tv-bg-tertiary flex items-center justify-between text-xs">
                        <span className="text-tv-text-secondary">
                            {backtestMetrics.total_trades} trades
                        </span>
                        <div className="flex gap-2">
                            <span className="text-green-400">T1: {backtestMetrics.tier_distribution.T1}</span>
                            <span className="text-yellow-400">T2: {backtestMetrics.tier_distribution.T2}</span>
                            <span className="text-orange-400">T3: {backtestMetrics.tier_distribution.T3}</span>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}

export default BacktestMetricsOverlay;
