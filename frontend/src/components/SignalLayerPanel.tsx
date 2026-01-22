/**
 * Signal Layer Panel - Visual frontend for HIMARI signal layers
 * Displays L1, L2, L3 signals and Hinance engine status
 */

import { useEffect, useState } from 'react';
import { useSignalLayerStore, initSignalWebSocket } from '../stores/signalLayerStore';

// Signal strength indicator
function SignalStrength({ value, label }: { value: number; label: string }) {
    const color = value > 0.6 ? 'bg-green-500' :
        value > 0.3 ? 'bg-yellow-500' :
            value > 0 ? 'bg-orange-500' : 'bg-red-500';

    const width = Math.abs(value) * 100;

    return (
        <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400 w-20 truncate">{label}</span>
            <div className="flex-1 h-2 bg-gray-700 rounded overflow-hidden">
                <div
                    className={`h-full ${color} transition-all duration-300`}
                    style={{ width: `${Math.min(width, 100)}%` }}
                />
            </div>
            <span className="text-xs font-mono w-12 text-right text-gray-300">{(value * 100).toFixed(1)}%</span>
        </div>
    );
}

// Regime badge
function RegimeBadge({ regime, confidence }: { regime: string; confidence: number }) {
    const colors: Record<string, string> = {
        BULL: 'bg-green-500/20 text-green-400 border-green-500/50',
        BEAR: 'bg-red-500/20 text-red-400 border-red-500/50',
        RANGE: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
        TRENDING_UP: 'bg-green-500/20 text-green-400 border-green-500/50',
        TRENDING_DOWN: 'bg-red-500/20 text-red-400 border-red-500/50',
        RANGING: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
        HIGH_VOLATILITY: 'bg-orange-500/20 text-orange-400 border-orange-500/50',
        CRISIS: 'bg-red-600/30 text-red-400 border-red-600/70',
    };

    return (
        <span className={`px-2 py-0.5 rounded border text-xs font-medium ${colors[regime] || 'bg-gray-700 text-gray-400'}`}>
            {regime} ({(confidence * 100).toFixed(0)}%)
        </span>
    );
}

// Action badge
function ActionBadge({ action, tier }: { action: string; tier: string }) {
    const actionColors: Record<string, string> = {
        STRONG_BUY: 'bg-green-500 text-white',
        BUY: 'bg-green-500/60 text-white',
        HOLD: 'bg-gray-600 text-gray-300',
        SELL: 'bg-red-500/60 text-white',
        STRONG_SELL: 'bg-red-500 text-white',
    };

    const tierColors: Record<string, string> = {
        T1: 'text-green-400',
        T2: 'text-yellow-400',
        T3: 'text-orange-400',
        T4: 'text-red-400',
    };

    return (
        <div className="flex items-center gap-2">
            <span className={`px-2 py-1 rounded text-xs font-bold ${actionColors[action] || 'bg-gray-600'}`}>
                {action}
            </span>
            <span className={`text-xs font-mono ${tierColors[tier] || ''}`}>
                {tier}
            </span>
        </div>
    );
}

// Connection dot
function ConnectionDot({ connected, label }: { connected: boolean; label: string }) {
    return (
        <div className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
            <span className="text-xs text-gray-400">{label}</span>
        </div>
    );
}

// Layer 1 Panel
function Layer1Panel() {
    const { layer1, layer1Connected } = useSignalLayerStore();

    if (!layer1) {
        return (
            <div className="p-3 bg-gray-800/50 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <span className="text-blue-400">🧠</span>
                        <span className="font-semibold text-sm text-white">Layer 1 - Signal</span>
                    </div>
                    <ConnectionDot connected={layer1Connected} label={layer1Connected ? 'Live' : 'Offline'} />
                </div>
                <div className="text-center py-4 text-gray-500 text-sm">
                    Waiting for signal data...
                </div>
            </div>
        );
    }

    return (
        <div className="p-3 bg-gray-800/50 rounded-lg">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <span className="text-blue-400">🧠</span>
                    <span className="font-semibold text-sm text-white">Layer 1 - Signal</span>
                </div>
                <ConnectionDot connected={layer1Connected} label={`${layer1.latency_ms?.toFixed(0) || 0}ms`} />
            </div>

            <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-gray-400">Regime</span>
                <RegimeBadge regime={layer1.regime} confidence={layer1.regime_confidence} />
            </div>

            <div className="space-y-1.5 mb-3">
                <SignalStrength value={layer1.momentum} label="Momentum" />
                <SignalStrength value={layer1.mean_reversion} label="Mean Rev" />
                <SignalStrength value={layer1.ensemble_signal} label="Ensemble" />
                <SignalStrength value={layer1.ds_confidence} label="D-S Conf" />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-gray-700/50 p-2 rounded">
                    <div className="text-gray-500 mb-1">P(Bullish)</div>
                    <div className="font-mono text-green-400">{(layer1.p_bullish * 100).toFixed(1)}%</div>
                </div>
                <div className="bg-gray-700/50 p-2 rounded">
                    <div className="text-gray-500 mb-1">Hurst</div>
                    <div className="font-mono text-gray-300">{layer1.hurst.toFixed(3)}</div>
                </div>
            </div>

            {layer1.srm_score > 0.3 && (
                <div className="mt-2 p-2 bg-red-500/20 border border-red-500/50 rounded flex items-center gap-2">
                    <span className="text-red-400">⚠️</span>
                    <span className="text-xs text-red-400">
                        SRM Risk: {(layer1.srm_score * 100).toFixed(0)}% - {layer1.srm_action}
                    </span>
                </div>
            )}
        </div>
    );
}

// Layer 2 Panel
function Layer2Panel() {
    const { layer2, layer2Connected } = useSignalLayerStore();

    if (!layer2) {
        return (
            <div className="p-3 bg-gray-800/50 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <span className="text-purple-400">📊</span>
                        <span className="font-semibold text-sm text-white">Layer 2 - Tactical</span>
                    </div>
                    <ConnectionDot connected={layer2Connected} label={layer2Connected ? 'Live' : 'Offline'} />
                </div>
                <div className="text-center py-4 text-gray-500 text-sm">
                    Waiting for tactical decision...
                </div>
            </div>
        );
    }

    return (
        <div className="p-3 bg-gray-800/50 rounded-lg">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <span className="text-purple-400">📊</span>
                    <span className="font-semibold text-sm text-white">Layer 2 - Tactical</span>
                </div>
                <ConnectionDot connected={layer2Connected} label={`${layer2.latency_ms?.toFixed(0) || 0}ms`} />
            </div>

            <div className="flex items-center justify-between mb-3">
                <ActionBadge action={layer2.action} tier={layer2.tier} />
                <span className="text-xs font-mono text-gray-400">
                    Conf: {(layer2.confidence * 100).toFixed(1)}%
                </span>
            </div>

            <div className="space-y-1.5 mb-3">
                <SignalStrength value={layer2.composite_score} label="Composite" />
                <SignalStrength value={1 - layer2.cascade_risk} label="Safety" />
                <SignalStrength value={(layer2.sentiment_trend + 1) / 2} label="Sentiment" />
            </div>

            <div className="text-xs text-gray-400 bg-gray-700/50 p-2 rounded">
                {layer2.reason}
            </div>

            {layer2.cascade_risk > 0.4 && (
                <div className="mt-2 p-2 bg-orange-500/20 border border-orange-500/50 rounded flex items-center gap-2">
                    <span className="text-orange-400">⚠️</span>
                    <span className="text-xs text-orange-400">
                        Cascade Risk: {(layer2.cascade_risk * 100).toFixed(0)}%
                    </span>
                </div>
            )}
        </div>
    );
}

// Layer 3 Panel
function Layer3Panel() {
    const { layer3, layer3Connected } = useSignalLayerStore();

    if (!layer3) {
        return (
            <div className="p-3 bg-gray-800/50 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <span className="text-green-400">🎯</span>
                        <span className="font-semibold text-sm text-white">Layer 3 - Position</span>
                    </div>
                    <ConnectionDot connected={layer3Connected} label={layer3Connected ? 'Live' : 'Offline'} />
                </div>
                <div className="text-center py-4 text-gray-500 text-sm">
                    Waiting for position sizing...
                </div>
            </div>
        );
    }

    return (
        <div className="p-3 bg-gray-800/50 rounded-lg">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <span className="text-green-400">🎯</span>
                    <span className="font-semibold text-sm text-white">Layer 3 - Position</span>
                </div>
                <ConnectionDot connected={layer3Connected} label={`${layer3.latency_ms?.toFixed(0) || 0}ms`} />
            </div>

            <div className="bg-gray-700/50 p-3 rounded mb-3">
                <div className="text-xs text-gray-500 mb-1">Recommended Position</div>
                <div className="text-xl font-bold text-white">
                    {layer3.position_size.toFixed(6)}
                </div>
                <div className="text-sm text-gray-400">
                    ${layer3.position_size_usd.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                <div className="bg-gray-700/50 p-2 rounded">
                    <div className="text-gray-500 mb-1">Vol Target</div>
                    <div className="font-mono text-gray-300">{(layer3.volatility_target * 100).toFixed(1)}%</div>
                </div>
                <div className="bg-gray-700/50 p-2 rounded">
                    <div className="text-gray-500 mb-1">Kelly</div>
                    <div className="font-mono text-gray-300">{(layer3.kelly_fraction * 100).toFixed(1)}%</div>
                </div>
            </div>

            <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">Circuit Breaker</span>
                <span className={`flex items-center gap-1 text-xs ${layer3.circuit_breaker_status === 'OK' ? 'text-green-400' : 'text-red-400'
                    }`}>
                    {layer3.circuit_breaker_status === 'OK' ? '✓' : '✗'}
                    {layer3.circuit_breaker_status}
                </span>
            </div>
        </div>
    );
}

// Main Signal Layer Panel Component
export function SignalLayerPanel() {
    const [collapsed, setCollapsed] = useState(false);

    useEffect(() => {
        initSignalWebSocket();
    }, []);

    if (collapsed) {
        return (
            <div
                onClick={() => setCollapsed(false)}
                className="fixed right-4 top-20 z-40 p-2 bg-gray-800 border border-gray-700 rounded-lg cursor-pointer hover:bg-gray-700 transition-colors"
            >
                <span className="text-blue-400">📡</span>
            </div>
        );
    }

    return (
        <div className="w-72 h-full flex flex-col bg-tv-bg-primary border-l border-tv-bg-tertiary">
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2 border-b border-tv-bg-tertiary">
                <div className="flex items-center gap-2">
                    <span className="text-blue-400">📡</span>
                    <span className="font-semibold text-white">HIMARI Signals</span>
                </div>
                <button
                    onClick={() => setCollapsed(true)}
                    className="p-1 hover:bg-gray-700 rounded transition-colors text-gray-400 hover:text-white"
                >
                    ✕
                </button>
            </div>

            {/* Panels */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
                <Layer1Panel />
                <Layer2Panel />
                <Layer3Panel />
            </div>
        </div>
    );
}

export default SignalLayerPanel;
