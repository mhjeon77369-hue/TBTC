import { ethers } from 'ethers';
import axios from 'axios';
import { BNB_RPC_ENDPOINTS, CHAINLINK_FEEDS, CHAINLINK_ABI } from './config';
import { UserPosition, BorrowedReserve, Collateral } from './types';

// 创建 provider
const provider = new ethers.JsonRpcProvider(BNB_RPC_ENDPOINTS[0]);

// 价格缓存（避免重复调用）
const priceCache: Map<string, { price: number; timestamp: number }> = new Map();
const CACHE_DURATION = 60 * 1000; // 1 分钟

/**
 * 从 Chainlink 获取代币价格
 */
export async function getPriceFromChainlink(symbol: string): Promise<number> {
  // 检查缓存
  const cached = priceCache.get(symbol);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.price;
  }

  const feedAddress = CHAINLINK_FEEDS[symbol as keyof typeof CHAINLINK_FEEDS];
  if (!feedAddress) {
    console.warn(`No Chainlink feed for ${symbol}, using fallback price`);
    return getFallbackPrice(symbol);
  }

  try {
    const contract = new ethers.Contract(feedAddress, CHAINLINK_ABI, provider);
    const [roundData, decimals] = await Promise.all([
      contract.latestRoundData(),
      contract.decimals(),
    ]);

    const price = Number(roundData.answer) / Math.pow(10, decimals);
    priceCache.set(symbol, { price, timestamp: Date.now() });
    return price;
  } catch (error) {
    console.error(`Error fetching price for ${symbol}:`, error);
    return getFallbackPrice(symbol);
  }
}

/**
 * 备用价格（如果 Chainlink 失败）
 */
function getFallbackPrice(symbol: string): number {
  // 这里可以集成 CoinGecko API 作为备用
  const fallbackPrices: Record<string, number> = {
    'BNB': 600,
    'USDT': 1,
    'USDC': 1,
    'ETH': 3000,
    'BTC': 45000,
  };
  return fallbackPrices[symbol] || 1;
}

/**
 * 计算用���头寸的 USD 价值
 */
export async function calculatePositionValues(position: UserPosition): Promise<UserPosition> {
  // 计算借款 USD 价值
  for (const borrowed of position.borrowedReserves) {
    const price = await getPriceFromChainlink(borrowed.symbol);
    const amount = Number(borrowed.amount) / Math.pow(10, borrowed.decimals);
    borrowed.amountUSD = amount * price;
  }

  // 计算抵押品 USD 价值
  for (const collateral of position.collaterals) {
    const price = await getPriceFromChainlink(collateral.symbol);
    const amount = Number(collateral.amount) / Math.pow(10, collateral.decimals);
    collateral.amountUSD = amount * price;
  }

  return position;
}

/**
 * 计算总借款和总抵押品
 */
export function calculateTotals(position: UserPosition): { borrowedUSD: number; collateralUSD: number } {
  const borrowedUSD = position.borrowedReserves.reduce((sum, b) => sum + b.amountUSD, 0);
  const collateralUSD = position.collaterals.reduce((sum, c) => sum + c.amountUSD, 0);
  return { borrowedUSD, collateralUSD };
}

/**
 * 清空价格缓存
 */
export function clearPriceCache(): void {
  priceCache.clear();
}

/**
 * 获取缓存统计
 */
export function getCacheStats(): { size: number; entries: string[] } {
  return {
    size: priceCache.size,
    entries: Array.from(priceCache.keys()),
  };
}
