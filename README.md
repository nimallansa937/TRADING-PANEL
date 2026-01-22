# Trading Panel

A TradingView-style cryptocurrency trading dashboard built with React, TypeScript, and CCXT.

## Features

- **Real-time candlestick charts** using TradingView Lightweight Charts
- **Multiple exchanges** support via CCXT (Binance, Coinbase, Kraken, Bybit, OKX, KuCoin)
- **Live price updates** via WebSocket
- **Order book visualization** with bid/ask depth
- **Multiple timeframes** (1m, 5m, 15m, 30m, 1H, 4H, 1D, 1W)
- **Volume histogram** integrated with price chart
- **Professional dark theme** matching TradingView aesthetics

## Tech Stack

### Frontend
- React 18 + TypeScript
- TradingView Lightweight Charts
- Zustand (state management)
- Tailwind CSS
- Vite

### Backend
- FastAPI
- CCXT (Cryptocurrency exchange library)
- WebSocket for real-time streaming

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.9+

### Installation

1. **Start the Backend:**
   ```bash
   cd backend
   pip install -r requirements.txt
   python main.py
   ```
   The API will be available at `http://localhost:8000`

2. **Start the Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   The app will be available at `http://localhost:3000`

### Quick Start (Windows)
Double-click the batch files:
1. `start-backend.bat`
2. `start-frontend.bat`

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /exchanges` | List available exchanges |
| `GET /symbols/{exchange}` | Get trading pairs for an exchange |
| `GET /ohlcv/{exchange}/{symbol}` | Fetch historical OHLCV data |
| `GET /ticker/{exchange}/{symbol}` | Get current ticker data |
| `GET /orderbook/{exchange}/{symbol}` | Get order book data |
| `WS /ws/{exchange}/{symbol}` | Real-time data streaming |

## Project Structure

```
trade panell/
├── backend/
│   ├── main.py              # FastAPI server with CCXT
│   └── requirements.txt     # Python dependencies
│
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   │   ├── CandlestickChart.tsx
│   │   │   ├── Toolbar.tsx
│   │   │   ├── TickerInfo.tsx
│   │   │   └── OrderBook.tsx
│   │   ├── hooks/           # Custom React hooks
│   │   ├── services/        # API services
│   │   ├── stores/          # Zustand stores
│   │   └── types/           # TypeScript types
│   └── package.json
│
├── start-backend.bat
├── start-frontend.bat
└── README.md
```

## Configuration

### Supported Exchanges
- Binance
- Coinbase
- Kraken
- Bybit
- OKX
- KuCoin

### Timeframes
- 1 minute
- 5 minutes
- 15 minutes
- 30 minutes
- 1 hour
- 4 hours
- 1 day
- 1 week

## License

MIT
