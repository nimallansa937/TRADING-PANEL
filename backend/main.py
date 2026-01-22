"""
Trading Panel Backend - FastAPI + CCXT
Real-time crypto data aggregation and WebSocket relay
"""
import asyncio
import json
from datetime import datetime
from typing import Dict
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware
import ccxt.async_support as ccxt

# CCXT exchange instances
exchanges: Dict[str, ccxt.Exchange] = {}

# Timeframe mappings for exchanges that don't support certain timeframes
# Key: (exchange_id, requested_timeframe) -> fallback_timeframe
TIMEFRAME_FALLBACKS: Dict[str, Dict[str, str]] = {
    'coinbase': {
        '1w': '1d',  # Coinbase doesn't support 1w, use 1d
        '1M': '1d',  # Coinbase doesn't support 1M, use 1d
    },
    'kraken': {
        '1M': '1w',  # Kraken doesn't support 1M
    }
}

def get_supported_timeframe(exchange_id: str, timeframe: str) -> str:
    """Get a supported timeframe for the exchange, with fallback if needed"""
    if exchange_id in TIMEFRAME_FALLBACKS:
        return TIMEFRAME_FALLBACKS[exchange_id].get(timeframe, timeframe)
    return timeframe

async def get_exchange(exchange_id: str) -> ccxt.Exchange:
    """Get or create CCXT exchange instance"""
    if exchange_id not in exchanges:
        exchange_class = getattr(ccxt, exchange_id)
        exchanges[exchange_id] = exchange_class({
            'enableRateLimit': True,
            'options': {'defaultType': 'spot'}
        })
    return exchanges[exchange_id]

async def close_exchanges():
    """Close all exchange connections"""
    for exchange in exchanges.values():
        await exchange.close()
    exchanges.clear()

@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await close_exchanges()

app = FastAPI(
    title="Trading Panel API",
    description="Real-time crypto trading data via CCXT",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "Trading Panel API", "status": "running"}

@app.get("/exchanges")
async def list_exchanges():
    """List available exchanges"""
    return {
        "exchanges": [
            {"id": "binance", "name": "Binance"},
            {"id": "coinbase", "name": "Coinbase"},
            {"id": "kraken", "name": "Kraken"},
            {"id": "bybit", "name": "Bybit"},
            {"id": "okx", "name": "OKX"},
            {"id": "kucoin", "name": "KuCoin"}
        ]
    }

@app.get("/symbols/{exchange_id}")
async def get_symbols(exchange_id: str):
    """Get available symbols for an exchange"""
    try:
        exchange = await get_exchange(exchange_id)
        await exchange.load_markets()

        symbols = []
        for symbol, market in exchange.markets.items():
            if market.get('quote') == 'USDT' and market.get('active'):
                symbols.append({
                    'symbol': symbol,
                    'base': market.get('base'),
                    'quote': market.get('quote')
                })

        symbols.sort(key=lambda x: x['symbol'])
        return {"exchange": exchange_id, "symbols": symbols}

    except Exception as e:
        return {"error": str(e)}

@app.get("/ohlcv/{exchange_id}")
async def get_ohlcv(
    exchange_id: str,
    symbol: str = Query(..., description="Trading pair symbol e.g. BTC/USDT"),
    timeframe: str = Query(default="1m"),
    limit: int = Query(default=500, le=1000)
):
    """Get historical OHLCV data"""
    try:
        exchange = await get_exchange(exchange_id)
        # Use supported timeframe for this exchange
        actual_timeframe = get_supported_timeframe(exchange_id, timeframe)
        ohlcv = await exchange.fetch_ohlcv(symbol, actual_timeframe, limit=limit)

        candles = []
        for candle in ohlcv:
            candles.append({
                'time': candle[0] // 1000,
                'open': candle[1],
                'high': candle[2],
                'low': candle[3],
                'close': candle[4],
                'volume': candle[5]
            })

        return {
            "exchange": exchange_id,
            "symbol": symbol,
            "timeframe": actual_timeframe,
            "requested_timeframe": timeframe,
            "candles": candles
        }

    except Exception as e:
        return {"error": str(e)}

@app.get("/ticker/{exchange_id}")
async def get_ticker(
    exchange_id: str,
    symbol: str = Query(..., description="Trading pair symbol e.g. BTC/USDT")
):
    """Get current ticker data"""
    try:
        exchange = await get_exchange(exchange_id)
        ticker = await exchange.fetch_ticker(symbol)

        return {
            "exchange": exchange_id,
            "symbol": symbol,
            "ticker": {
                'last': ticker.get('last'),
                'bid': ticker.get('bid'),
                'ask': ticker.get('ask'),
                'volume': ticker.get('baseVolume'),
                'quoteVolume': ticker.get('quoteVolume'),
                'change': ticker.get('change'),
                'percentage': ticker.get('percentage'),
                'high': ticker.get('high'),
                'low': ticker.get('low'),
                'vwap': ticker.get('vwap'),
                'timestamp': ticker.get('timestamp')
            }
        }

    except Exception as e:
        return {"error": str(e)}

@app.get("/orderbook/{exchange_id}")
async def get_orderbook(
    exchange_id: str,
    symbol: str = Query(..., description="Trading pair symbol e.g. BTC/USDT"),
    limit: int = Query(default=25)
):
    """Get order book data"""
    try:
        exchange = await get_exchange(exchange_id)
        orderbook = await exchange.fetch_order_book(symbol, limit)

        return {
            "exchange": exchange_id,
            "symbol": symbol,
            "bids": orderbook.get('bids', [])[:limit],
            "asks": orderbook.get('asks', [])[:limit],
            "timestamp": orderbook.get('timestamp')
        }

    except Exception as e:
        return {"error": str(e)}

@app.websocket("/ws/{exchange_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    exchange_id: str,
    symbol: str = Query(..., description="Trading pair symbol e.g. BTC/USDT"),
    timeframe: str = Query(default="1m")
):
    """WebSocket endpoint for real-time data streaming"""
    await websocket.accept()

    try:
        exchange = await get_exchange(exchange_id)

        while True:
            try:
                # Fetch OHLCV data
                ohlcv = await exchange.fetch_ohlcv(symbol, timeframe, limit=100)

                candles = []
                for candle in ohlcv:
                    candles.append({
                        'time': candle[0] // 1000,
                        'open': candle[1],
                        'high': candle[2],
                        'low': candle[3],
                        'close': candle[4],
                        'volume': candle[5]
                    })

                # Fetch ticker
                ticker = await exchange.fetch_ticker(symbol)

                data = {
                    'type': 'ohlcv',
                    'exchange': exchange_id,
                    'symbol': symbol,
                    'timeframe': timeframe,
                    'candles': candles,
                    'ticker': {
                        'last': ticker.get('last'),
                        'bid': ticker.get('bid'),
                        'ask': ticker.get('ask'),
                        'volume': ticker.get('baseVolume'),
                        'percentage': ticker.get('percentage'),
                        'high': ticker.get('high'),
                        'low': ticker.get('low')
                    },
                    'timestamp': datetime.utcnow().isoformat()
                }

                await websocket.send_json(data)

            except Exception as e:
                error_data = {
                    'type': 'error',
                    'message': str(e),
                    'timestamp': datetime.utcnow().isoformat()
                }
                try:
                    await websocket.send_json(error_data)
                except:
                    break

            # Wait before next update
            await asyncio.sleep(2)

    except WebSocketDisconnect:
        pass
    except Exception as e:
        print(f"WebSocket error: {e}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
