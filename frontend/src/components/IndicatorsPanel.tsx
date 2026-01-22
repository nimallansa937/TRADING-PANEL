import { useState } from 'react';
import { BarChart2, Plus, Settings, Trash2, Eye, EyeOff, X, Search } from 'lucide-react';
import { useOrderStore } from '../stores/orderStore';
import { AVAILABLE_INDICATORS, type IndicatorType } from '../types/trading';

// Color palette for indicators
const INDICATOR_COLORS = [
  '#2962FF', // Blue
  '#FF6D00', // Orange
  '#00C853', // Green
  '#D500F9', // Purple
  '#FFD600', // Yellow
  '#00BCD4', // Cyan
  '#FF1744', // Red
  '#76FF03', // Lime
];

export function IndicatorsPanel() {
  const {
    indicators,
    addIndicator,
    removeIndicator,
    updateIndicator,
    toggleIndicatorVisibility,
  } = useOrderStore();

  const [showAddPanel, setShowAddPanel] = useState(false);
  const [editingIndicator, setEditingIndicator] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTab, setSelectedTab] = useState<'all' | 'overlay' | 'oscillator'>('all');

  const filteredAvailable = AVAILABLE_INDICATORS.filter((ind) => {
    const matchesSearch = ind.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTab = selectedTab === 'all' || ind.type === selectedTab;
    return matchesSearch && matchesTab;
  });

  const handleAddIndicator = (indicatorName: string, type: IndicatorType, defaultParams: Record<string, number>) => {
    const colorIndex = indicators.length % INDICATOR_COLORS.length;

    addIndicator({
      name: indicatorName,
      type,
      params: defaultParams,
      visible: true,
      color: INDICATOR_COLORS[colorIndex],
    });

    setShowAddPanel(false);
    setSearchTerm('');
  };

  const handleParamChange = (indicatorId: string, paramName: string, value: number) => {
    const indicator = indicators.find((i) => i.id === indicatorId);
    if (!indicator) return;

    updateIndicator(indicatorId, {
      params: { ...indicator.params, [paramName]: value },
    });
  };

  const handleColorChange = (indicatorId: string, color: string) => {
    updateIndicator(indicatorId, { color });
  };

  return (
    <div className="flex flex-col h-full bg-tv-bg-secondary">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-tv-bg-tertiary">
        <div className="flex items-center gap-2">
          <BarChart2 size={14} className="text-tv-accent" />
          <span className="text-sm font-medium text-white">Indicators</span>
          {indicators.length > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] bg-tv-accent/20 text-tv-accent rounded">
              {indicators.length}
            </span>
          )}
        </div>
        <button
          onClick={() => setShowAddPanel(!showAddPanel)}
          className="p-1 hover:bg-tv-bg-tertiary rounded transition-colors"
        >
          {showAddPanel ? <X size={14} /> : <Plus size={14} />}
        </button>
      </div>

      {/* Add Indicator Panel */}
      {showAddPanel && (
        <div className="border-b border-tv-bg-tertiary">
          {/* Search */}
          <div className="px-3 py-2">
            <div className="relative">
              <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-tv-text-secondary" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search indicators..."
                className="w-full pl-7 pr-2 py-1.5 bg-tv-bg-primary border border-tv-bg-tertiary rounded text-xs focus:outline-none focus:border-tv-accent"
                autoFocus
              />
            </div>
          </div>

          {/* Type Tabs */}
          <div className="flex px-3 gap-1 pb-2">
            {(['all', 'overlay', 'oscillator'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setSelectedTab(tab)}
                className={`px-2 py-1 text-[10px] rounded transition-colors ${
                  selectedTab === tab
                    ? 'bg-tv-accent text-white'
                    : 'text-tv-text-secondary hover:bg-tv-bg-tertiary'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Available Indicators List */}
          <div className="max-h-48 overflow-y-auto">
            {filteredAvailable.length === 0 ? (
              <div className="p-3 text-center text-xs text-tv-text-secondary">
                No indicators found
              </div>
            ) : (
              <div className="divide-y divide-tv-bg-tertiary/50">
                {filteredAvailable.map((ind) => {
                  const isAdded = indicators.some((i) => i.name === ind.name);

                  return (
                    <button
                      key={ind.name}
                      onClick={() => handleAddIndicator(ind.name, ind.type, ind.defaultParams)}
                      disabled={isAdded}
                      className={`w-full px-3 py-2 text-left transition-colors ${
                        isAdded
                          ? 'opacity-50 cursor-not-allowed'
                          : 'hover:bg-tv-bg-tertiary/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-medium">{ind.name}</span>
                          <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded ${
                            ind.type === 'overlay'
                              ? 'bg-blue-500/20 text-blue-400'
                              : 'bg-purple-500/20 text-purple-400'
                          }`}>
                            {ind.type}
                          </span>
                        </div>
                        {isAdded && (
                          <span className="text-[10px] text-tv-accent">Added</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Active Indicators */}
      <div className="flex-1 overflow-y-auto">
        {indicators.length === 0 ? (
          <div className="p-4 text-center text-sm text-tv-text-secondary">
            <BarChart2 size={24} className="mx-auto mb-2 opacity-50" />
            No indicators added
            <br />
            <button
              onClick={() => setShowAddPanel(true)}
              className="text-tv-accent hover:underline mt-1"
            >
              Add an indicator
            </button>
          </div>
        ) : (
          <div className="divide-y divide-tv-bg-tertiary/50">
            {indicators.map((indicator) => (
              <div key={indicator.id} className="p-2">
                {/* Indicator Header */}
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full cursor-pointer"
                      style={{ backgroundColor: indicator.color }}
                      onClick={() => {
                        const currentIndex = INDICATOR_COLORS.indexOf(indicator.color);
                        const nextIndex = (currentIndex + 1) % INDICATOR_COLORS.length;
                        handleColorChange(indicator.id, INDICATOR_COLORS[nextIndex]);
                      }}
                      title="Click to change color"
                    />
                    <span className={`text-xs font-medium ${!indicator.visible ? 'opacity-50' : ''}`}>
                      {indicator.name}
                    </span>
                    <span className={`text-[10px] px-1 py-0.5 rounded ${
                      indicator.type === 'overlay'
                        ? 'bg-blue-500/20 text-blue-400'
                        : 'bg-purple-500/20 text-purple-400'
                    }`}>
                      {indicator.type}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleIndicatorVisibility(indicator.id)}
                      className="p-1 hover:bg-tv-bg-tertiary rounded"
                      title={indicator.visible ? 'Hide' : 'Show'}
                    >
                      {indicator.visible ? (
                        <Eye size={12} className="text-tv-accent" />
                      ) : (
                        <EyeOff size={12} className="text-tv-text-secondary" />
                      )}
                    </button>
                    <button
                      onClick={() => setEditingIndicator(
                        editingIndicator === indicator.id ? null : indicator.id
                      )}
                      className={`p-1 hover:bg-tv-bg-tertiary rounded ${
                        editingIndicator === indicator.id ? 'bg-tv-bg-tertiary' : ''
                      }`}
                      title="Settings"
                    >
                      <Settings size={12} />
                    </button>
                    <button
                      onClick={() => removeIndicator(indicator.id)}
                      className="p-1 hover:bg-tv-bearish/20 rounded text-tv-bearish"
                      title="Remove"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                {/* Indicator Settings (expanded) */}
                {editingIndicator === indicator.id && Object.keys(indicator.params).length > 0 && (
                  <div className="mt-2 p-2 bg-tv-bg-primary rounded border border-tv-bg-tertiary">
                    <div className="space-y-2">
                      {Object.entries(indicator.params).map(([paramName, paramValue]) => (
                        <div key={paramName} className="flex items-center justify-between">
                          <label className="text-[10px] text-tv-text-secondary capitalize">
                            {paramName.replace(/([A-Z])/g, ' $1').trim()}
                          </label>
                          <input
                            type="number"
                            value={paramValue as number}
                            onChange={(e) => handleParamChange(
                              indicator.id,
                              paramName,
                              parseFloat(e.target.value) || 0
                            )}
                            className="w-16 px-2 py-1 bg-tv-bg-secondary border border-tv-bg-tertiary rounded text-[10px] text-right focus:outline-none focus:border-tv-accent"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Color Picker */}
                    <div className="mt-2 pt-2 border-t border-tv-bg-tertiary">
                      <label className="text-[10px] text-tv-text-secondary block mb-1">Color</label>
                      <div className="flex gap-1 flex-wrap">
                        {INDICATOR_COLORS.map((color) => (
                          <button
                            key={color}
                            onClick={() => handleColorChange(indicator.id, color)}
                            className={`w-5 h-5 rounded ${
                              indicator.color === color ? 'ring-2 ring-white ring-offset-1 ring-offset-tv-bg-primary' : ''
                            }`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Current Parameters Display */}
                {editingIndicator !== indicator.id && Object.keys(indicator.params).length > 0 && (
                  <div className="text-[10px] text-tv-text-secondary">
                    {Object.entries(indicator.params).map(([key, value]) => (
                      <span key={key} className="mr-2">
                        {key}: {value}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Add Popular Indicators */}
      {indicators.length === 0 && !showAddPanel && (
        <div className="p-2 border-t border-tv-bg-tertiary">
          <div className="text-[10px] text-tv-text-secondary mb-2">Popular</div>
          <div className="flex flex-wrap gap-1">
            {['SMA', 'EMA', 'RSI', 'MACD'].map((name) => {
              const ind = AVAILABLE_INDICATORS.find((i) => i.name === name);
              if (!ind) return null;

              return (
                <button
                  key={name}
                  onClick={() => handleAddIndicator(ind.name, ind.type, ind.defaultParams)}
                  className="px-2 py-1 text-[10px] bg-tv-bg-tertiary hover:bg-tv-bg-primary rounded transition-colors"
                >
                  + {name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
