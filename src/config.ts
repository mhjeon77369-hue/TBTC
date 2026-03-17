import { ethers } from 'ethers';

// BNB Chain RPC 端点
export const BNB_RPC_ENDPOINTS = [
  'https://bsc-dataseed1.binance.org:8545',
  'https://bsc-dataseed2.binance.org:8545',
  'https://bsc-dataseed3.binance.org:8545',
];

// TheGraph API 端点
export const AAVE_V3_SUBGRAPH = 'https://api.thegraph.com/subgraphs/name/aave/protocol-v3-bsc';
export const VENUS_SUBGRAPH = 'https://api.thegraph.com/subgraphs/name/venusprotocol/venus-subgraph-bsc';

// Chainlink 价格预言机地址
export const CHAINLINK_FEEDS = {
  'BNB': '0x0567F2323251f0Aab15c8dFb1967E4e8A7D42aeE',
  'USDT': '0x14e6D67F824C3a7b4329d3228807f8654294e4bd',
  'USDC': '0x51597f405303C3Be4d88a09058dacC0566076C3e',
  'ETH': '0x9ef59B10bfE52175539Fc41E525eA1575761411F',
  'BTC': '0x264990fbd0A4343B403f8c6362FA2B872350da7D',
  'TBTC': '0x264990fbd0A4343B403f8c6362FA2B872350da7D', // 使用 BTC 价格作为参考
};

// Aave V3 借贷协议地址
export const AAVE_V3_POOL = '0x6d80113e533a2C0b0f97af00418Cd465dEd26e0B';
export const AAVE_V3_POOL_ABI = [
  'function getUserAccountData(address user) external view returns (uint256 totalCollateralBase, uint256 totalDebtBase, uint256 availableBorrowsBase, uint256 currentLiquidationThreshold, uint256 ltv, uint256 healthFactor)',
];

// Venus 借贷协议地址
export const VENUS_COMPTROLLER = '0xfD36E2c2a6789Db23113685031d7F0860a1FAc5f';
export const VENUS_COMPTROLLER_ABI = [
  'function getAccountLiquidity(address account) external view returns (uint256 error, uint256 liquidity, uint256 shortfall)',
];

// Chainlink AggregatorV3 ABI
export const CHAINLINK_ABI = [
  'function latestRoundData() external view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
  'function decimals() external view returns (uint8)',
];

// 借贷协议配置
export const LENDING_PROTOCOLS = {
  aave: {
    name: 'Aave V3',
    poolAddress: AAVE_V3_POOL,
    liquidationThreshold: 0.85,
    subgraph: AAVE_V3_SUBGRAPH,
  },
  venus: {
    name: 'Venus',
    comptrollerAddress: VENUS_COMPTROLLER,
    liquidationThreshold: 0.80,
    subgraph: VENUS_SUBGRAPH,
  },
};

// 平台代币配置
export const PLATFORM_TOKEN = {
  symbol: 'TBTC',
  address: '0x9ddd58655Bc7407bB9CCDe6d027bD31474d874F6',
  decimals: 18,
  name: 'TBTC',
  description: 'LiquidationShield Platform Token',
};

// 风险等级定义
export const RISK_LEVELS = {
  SAFE: { level: 'safe', color: '#10b981', threshold: 0.7 },
  WARNING: { level: 'warning', color: '#f59e0b', threshold: 0.85 },
  DANGER: { level: 'danger', color: '#ef4444', threshold: 1.0 },
};

// 环境变量
export const CONFIG = {
  PORT: process.env.PORT || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://localhost/liquidation_shield',
  TREASURY_ADDRESS: process.env.TREASURY_ADDRESS || '0x03BB28A1f6b2E1CEE1E841b5f114235ECACd1FFa',
  FEE_PERCENTAGE: parseFloat(process.env.FEE_PERCENTAGE || '0.01'), // 1%
};
