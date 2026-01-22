import { useState } from 'react';
import { Bell, BellOff, Plus, Trash2, X } from 'lucide-react';
import { useOrderStore } from '../stores/orderStore';
import { useTradingStore } from '../stores/tradingStore';
import type { AlertCondition, AlertType } from '../types/trading';

const ALERT_CONDITIONS: { label: string; value: AlertCondition }[] = [
  { label: 'Crosses Above', value: 'crosses_above' },
  { label: 'Crosses Below', value: 'crosses_below' },
  { label: 'Greater Than', value: 'greater_than' },
  { label: 'Less Than', value: 'less_than' },
];

const ALERT_TYPES: { label: string; value: AlertType }[] = [
  { label: 'Price', value: 'price' },
  { label: 'Volume', value: 'volume' },
];

export function AlertsPanel() {
  const { symbol, ticker } = useTradingStore();
  const { alerts, createAlert, deleteAlert, toggleAlert } = useOrderStore();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [alertType, setAlertType] = useState<AlertType>('price');
  const [alertCondition, setAlertCondition] = useState<AlertCondition>('crosses_above');
  const [alertValue, setAlertValue] = useState<number>(ticker?.last || 0);
  const [alertMessage, setAlertMessage] = useState('');

  // Filter alerts for current symbol
  const symbolAlerts = alerts.filter((a) => a.symbol === symbol);
  const activeAlerts = symbolAlerts.filter((a) => a.isActive && !a.isTriggered);
  const triggeredAlerts = symbolAlerts.filter((a) => a.isTriggered);

  const handleCreateAlert = () => {
    if (alertValue <= 0) return;

    const message = alertMessage || `${symbol} ${alertCondition.replace('_', ' ')} ${alertValue}`;
    createAlert(symbol, alertType, alertCondition, alertValue, message);

    // Reset form
    setShowCreateForm(false);
    setAlertValue(ticker?.last || 0);
    setAlertMessage('');
  };

  const formatPrice = (price: number) => {
    if (price >= 1000) return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (price >= 1) return price.toFixed(4);
    return price.toFixed(8);
  };

  return (
    <div className="flex flex-col h-full bg-tv-bg-secondary">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-tv-bg-tertiary">
        <div className="flex items-center gap-2">
          <Bell size={14} className="text-tv-accent" />
          <span className="text-sm font-medium text-white">Alerts</span>
          {activeAlerts.length > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] bg-tv-accent/20 text-tv-accent rounded">
              {activeAlerts.length}
            </span>
          )}
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="p-1 hover:bg-tv-bg-tertiary rounded transition-colors"
        >
          {showCreateForm ? <X size={14} /> : <Plus size={14} />}
        </button>
      </div>

      {/* Create Alert Form */}
      {showCreateForm && (
        <div className="p-3 border-b border-tv-bg-tertiary space-y-3 bg-tv-bg-primary/50">
          <div className="text-xs text-tv-text-secondary mb-2">Create Alert for {symbol}</div>

          {/* Alert Type */}
          <div className="flex gap-1">
            {ALERT_TYPES.map((type) => (
              <button
                key={type.value}
                onClick={() => setAlertType(type.value)}
                className={`flex-1 py-1.5 text-xs rounded transition-colors ${
                  alertType === type.value
                    ? 'bg-tv-accent text-white'
                    : 'bg-tv-bg-tertiary text-tv-text-secondary hover:bg-tv-bg-primary'
                }`}
              >
                {type.label}
              </button>
            ))}
          </div>

          {/* Condition */}
          <div className="space-y-1">
            <label className="text-xs text-tv-text-secondary">Condition</label>
            <select
              value={alertCondition}
              onChange={(e) => setAlertCondition(e.target.value as AlertCondition)}
              className="w-full px-3 py-2 bg-tv-bg-primary border border-tv-bg-tertiary rounded text-sm focus:outline-none focus:border-tv-accent"
            >
              {ALERT_CONDITIONS.map((cond) => (
                <option key={cond.value} value={cond.value}>
                  {cond.label}
                </option>
              ))}
            </select>
          </div>

          {/* Value */}
          <div className="space-y-1">
            <label className="text-xs text-tv-text-secondary">
              {alertType === 'price' ? 'Price' : 'Volume'}
            </label>
            <div className="relative">
              <input
                type="number"
                value={alertValue || ''}
                onChange={(e) => setAlertValue(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                className="w-full px-3 py-2 bg-tv-bg-primary border border-tv-bg-tertiary rounded text-sm focus:outline-none focus:border-tv-accent"
              />
              {alertType === 'price' && (
                <button
                  onClick={() => setAlertValue(ticker?.last || 0)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-tv-accent hover:underline"
                >
                  Current
                </button>
              )}
            </div>
          </div>

          {/* Message */}
          <div className="space-y-1">
            <label className="text-xs text-tv-text-secondary">Message (optional)</label>
            <input
              type="text"
              value={alertMessage}
              onChange={(e) => setAlertMessage(e.target.value)}
              placeholder="Alert triggered!"
              className="w-full px-3 py-2 bg-tv-bg-primary border border-tv-bg-tertiary rounded text-sm focus:outline-none focus:border-tv-accent"
            />
          </div>

          {/* Create Button */}
          <button
            onClick={handleCreateAlert}
            disabled={alertValue <= 0}
            className="w-full py-2 bg-tv-accent hover:bg-tv-accent/80 disabled:bg-tv-accent/30 text-white text-sm font-medium rounded transition-colors disabled:cursor-not-allowed"
          >
            Create Alert
          </button>
        </div>
      )}

      {/* Alerts List */}
      <div className="flex-1 overflow-y-auto">
        {symbolAlerts.length === 0 ? (
          <div className="p-4 text-center text-sm text-tv-text-secondary">
            No alerts for {symbol}
          </div>
        ) : (
          <div className="divide-y divide-tv-bg-tertiary">
            {/* Active Alerts */}
            {activeAlerts.length > 0 && (
              <div>
                <div className="px-3 py-1.5 text-[10px] text-tv-text-secondary bg-tv-bg-tertiary/50 font-medium">
                  ACTIVE ({activeAlerts.length})
                </div>
                {activeAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-center justify-between px-3 py-2 hover:bg-tv-bg-tertiary/30"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Bell size={12} className="text-tv-accent flex-shrink-0" />
                        <span className="text-xs font-medium truncate">
                          {alert.condition.replace('_', ' ')} {formatPrice(alert.value)}
                        </span>
                      </div>
                      <div className="text-[10px] text-tv-text-secondary truncate mt-0.5">
                        {alert.message}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 ml-2">
                      <button
                        onClick={() => toggleAlert(alert.id)}
                        className="p-1 hover:bg-tv-bg-tertiary rounded"
                        title="Disable Alert"
                      >
                        <BellOff size={12} className="text-tv-text-secondary" />
                      </button>
                      <button
                        onClick={() => deleteAlert(alert.id)}
                        className="p-1 hover:bg-tv-bearish/20 rounded text-tv-bearish"
                        title="Delete Alert"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Triggered Alerts */}
            {triggeredAlerts.length > 0 && (
              <div>
                <div className="px-3 py-1.5 text-[10px] text-tv-text-secondary bg-tv-bg-tertiary/50 font-medium">
                  TRIGGERED ({triggeredAlerts.length})
                </div>
                {triggeredAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-center justify-between px-3 py-2 hover:bg-tv-bg-tertiary/30 opacity-60"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Bell size={12} className="text-tv-bullish flex-shrink-0" />
                        <span className="text-xs font-medium truncate line-through">
                          {alert.condition.replace('_', ' ')} {formatPrice(alert.value)}
                        </span>
                      </div>
                      <div className="text-[10px] text-tv-text-secondary truncate mt-0.5">
                        Triggered {alert.triggeredAt ? new Date(alert.triggeredAt).toLocaleTimeString() : ''}
                      </div>
                    </div>
                    <button
                      onClick={() => deleteAlert(alert.id)}
                      className="p-1 hover:bg-tv-bearish/20 rounded text-tv-bearish ml-2"
                      title="Delete Alert"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Inactive Alerts */}
            {symbolAlerts.filter((a) => !a.isActive && !a.isTriggered).length > 0 && (
              <div>
                <div className="px-3 py-1.5 text-[10px] text-tv-text-secondary bg-tv-bg-tertiary/50 font-medium">
                  INACTIVE
                </div>
                {symbolAlerts
                  .filter((a) => !a.isActive && !a.isTriggered)
                  .map((alert) => (
                    <div
                      key={alert.id}
                      className="flex items-center justify-between px-3 py-2 hover:bg-tv-bg-tertiary/30 opacity-40"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <BellOff size={12} className="text-tv-text-secondary flex-shrink-0" />
                          <span className="text-xs font-medium truncate">
                            {alert.condition.replace('_', ' ')} {formatPrice(alert.value)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 ml-2">
                        <button
                          onClick={() => toggleAlert(alert.id)}
                          className="p-1 hover:bg-tv-bg-tertiary rounded"
                          title="Enable Alert"
                        >
                          <Bell size={12} className="text-tv-accent" />
                        </button>
                        <button
                          onClick={() => deleteAlert(alert.id)}
                          className="p-1 hover:bg-tv-bearish/20 rounded text-tv-bearish"
                          title="Delete Alert"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Quick Alert Buttons */}
      {ticker?.last && (
        <div className="p-2 border-t border-tv-bg-tertiary">
          <div className="text-[10px] text-tv-text-secondary mb-1">Quick Alerts</div>
          <div className="flex gap-1">
            <button
              onClick={() => {
                const price = ticker.last! * 1.01;
                createAlert(symbol, 'price', 'crosses_above', price, `${symbol} above ${formatPrice(price)}`);
              }}
              className="flex-1 py-1 text-[10px] bg-tv-bullish/20 hover:bg-tv-bullish/30 text-tv-bullish rounded"
            >
              +1%
            </button>
            <button
              onClick={() => {
                const price = ticker.last! * 1.05;
                createAlert(symbol, 'price', 'crosses_above', price, `${symbol} above ${formatPrice(price)}`);
              }}
              className="flex-1 py-1 text-[10px] bg-tv-bullish/20 hover:bg-tv-bullish/30 text-tv-bullish rounded"
            >
              +5%
            </button>
            <button
              onClick={() => {
                const price = ticker.last! * 0.99;
                createAlert(symbol, 'price', 'crosses_below', price, `${symbol} below ${formatPrice(price)}`);
              }}
              className="flex-1 py-1 text-[10px] bg-tv-bearish/20 hover:bg-tv-bearish/30 text-tv-bearish rounded"
            >
              -1%
            </button>
            <button
              onClick={() => {
                const price = ticker.last! * 0.95;
                createAlert(symbol, 'price', 'crosses_below', price, `${symbol} below ${formatPrice(price)}`);
              }}
              className="flex-1 py-1 text-[10px] bg-tv-bearish/20 hover:bg-tv-bearish/30 text-tv-bearish rounded"
            >
              -5%
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
