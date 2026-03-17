import { ethers } from 'ethers';
import axios from 'axios';

// BNB Chain RPC
const BNB_RPC = 'https://bsc-dataseed1.binance.org:8545';
const provider = new ethers.JsonRpcProvider(BNB_RPC);

// TheGraph API 端点
const AAVE_SUBGRAPH = 'https://api.thegraph.com/subgraphs/name/aave/protocol-v3-bsc';
const VENUS_SUBGRAPH = 'https://api.thegraph.com/subgraphs/name/venusprotocol/venus-subgraph-bsc';

// Chainlink 价格预言机地址
const CHAINLINK_PRICE_FEED: Record<string, string> = {
  'BNB/USD': '0x0567F2323251f0Aab15c8dFb1967E4e8A7D42aeE',
  'USDT/USD': '0x14e6D67F824C3a7b4329d3228807f8654294e4bd',
};

// Chainlink AggregatorV3 ABI
const CHAINLINK_ABI = [
  'function latestRoundData() external view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
];

/**
 * 从 TheGraph 获取用户借贷头寸
 */
export async function fetchUserPositions(userAddress: string, protocol: 'aave' | 'venus') {
  const subgraph = protocol === 'aave' ? AAVE_SUBGRAPH : VENUS_SUBGRAPH;

  const query = `
    query {
      users(where: { id: "${userAddress.toLowerCase()}" }) {
        id
        borrowedReserves {
          currentVariableDebt
          reserve {
            symbol
            decimals
            id
          }
        }
        collaterals {
          reserve {
            symbol
            decimals
            id
          }
          underlyingBalance
        }
      }
    }
  `;

  try {
    const response = await axios.post(subgraph, { query });
    return response.data.data.users[0] || null;
  } catch (error) {
    console.error(`Error fetching positions from ${protocol}:`, error);
    return null;
  }
}

/**
 * 从 Chainlink 获取实时价格
 */
export async function getPriceFromChainlink(tokenSymbol: string): Promise<number> {
  const feedAddress = CHAINLINK_PRICE_FEED[`${tokenSymbol}/USD`];
  if (!feedAddress) {
    throw new Error(`No price feed for ${tokenSymbol}`);
  }

  const contract = new ethers.Contract(feedAddress, CHAINLINK_ABI, provider);
  const roundData = await contract.latestRoundData();

  // Chainlink 返回的价格带有 8 位小数
  const price = Number(roundData.answer) / 1e8;
  return price;
}

/**
 * 计算用户的清算风险
 */
export interface LiquidationRisk {
  userAddress: string;
  borrowedUSD: number;
  collateralUSD: number;
  ltv: number; // Loan-to-Value %
  riskRatio: number; // 风险比率 %
  isSafe: boolean;
  liquidationPrice: number;
  riskLevel: 'safe' | 'warning' | 'danger';
}

export async function calculateLiquidationRisk(
  userAddress: string,
  positions: any,
  liquidationThreshold: number = 0.85
): Promise<LiquidationRisk> {
  let borrowedUSD = 0;
  let collateralUSD = 0;

  // 计算借款总额（USD）
  for (const borrowed of positions.borrowedReserves || []) {
    const price = await getPriceFromChainlink(borrowed.reserve.symbol);
    const amount = Number(borrowed.currentVariableDebt) / Math.pow(10, borrowed.reserve.decimals);
    borrowedUSD += amount * price;
  }

  // 计算抵押品总额（USD）
  for (const collateral of positions.collaterals || []) {
    const price = await getPriceFromChainlink(collateral.reserve.symbol);
    const amount = Number(collateral.underlyingBalance) / Math.pow(10, collateral.reserve.decimals);
    collateralUSD += amount * price;
  }

  const ltv = collateralUSD > 0 ? (borrowedUSD / collateralUSD) * 100 : 0;
  const riskRatio = (ltv / (liquidationThreshold * 100)) * 100;

  let riskLevel: 'safe' | 'warning' | 'danger' = 'safe';
  if (riskRatio > 85) riskLevel = 'danger';
  else if (riskRatio > 70) riskLevel = 'warning';

  return {
    userAddress,
    borrowedUSD,
    collateralUSD,
    ltv,
    riskRatio,
    isSafe: riskRatio < 80,
    liquidationPrice: collateralUSD > 0 ? (borrowedUSD * liquidationThreshold) / collateralUSD : 0,
    riskLevel,
  };
}

/**
 * 推荐还款方案
 */
export interface RepaymentRecommendation {
  repaymentAmount: number;
  newLTV: number;
  newRiskRatio: number;
  estimatedGasFee: number;
  estimatedFee: number; // 0.5-1% 佣金
}

export function recommendRepayment(
  risk: LiquidationRisk,
  targetRiskRatio: number = 0.7,
  feePercentage: number = 0.01
): RepaymentRecommendation {
  const liquidationThreshold = 0.85;
  const targetBorrowed = risk.collateralUSD * liquidationThreshold * targetRiskRatio;
  const repaymentAmount = Math.max(0, risk.borrowedUSD - targetBorrowed);

  const newBorrowed = risk.borrowedUSD - repaymentAmount;
  const newLTV = risk.collateralUSD > 0 ? newBorrowed / risk.collateralUSD : 0;
  const newRiskRatio = (newLTV / liquidationThreshold) * 100;

  // 估算 gas 费用（BNB Chain 上约 $0.1-0.5）
  const estimatedGasFee = 0.3;

  // 佣金
  const estimatedFee = repaymentAmount * feePercentage;

  return {
    repaymentAmount,
    newLTV,
    newRiskRatio,
    estimatedGasFee,
    estimatedFee,
  };
}

/**
 * 主函数：监控用户风险
 */
export async function monitorUserRisk(userAddress: string) {
  console.log(`\n📊 监控用户: ${userAddress}`);

  // 1. 获取 Aave 头寸
  const aavePositions = await fetchUserPositions(userAddress, 'aave');
  if (aavePositions) {
    const risk = await calculateLiquidationRisk(userAddress, aavePositions);
    console.log('\n🔗 Aave V3 风险分析:');
    console.log(`   借款: $${risk.borrowedUSD.toFixed(2)}`);
    console.log(`   抵押品: $${risk.collateralUSD.toFixed(2)}`);
    console.log(`   LTV: ${risk.ltv.toFixed(2)}%`);
    console.log(`   风险比率: ${risk.riskRatio.toFixed(2)}%`);
    console.log(`   状态: ${risk.riskLevel.toUpperCase()}`);

    if (!risk.isSafe) {
      const recommendation = recommendRepayment(risk);
      console.log('\n💡 还款建议:');
      console.log(`   需要还款: $${recommendation.repaymentAmount.toFixed(2)}`);
      console.log(`   新 LTV: ${(recommendation.newLTV * 100).toFixed(2)}%`);
      console.log(`   新风险比率: ${recommendation.newRiskRatio.toFixed(2)}%`);
      console.log(`   预计佣金: $${recommendation.estimatedFee.toFixed(2)}`);
    }
  }

  // 2. 获取 Venus 头寸
  const venusPositions = await fetchUserPositions(userAddress, 'venus');
  if (venusPositions) {
    const risk = await calculateLiquidationRisk(userAddress, venusPositions);
    console.log('\n🔗 Venus 风险分析:');
    console.log(`   借款: $${risk.borrowedUSD.toFixed(2)}`);
    console.log(`   抵押品: $${risk.collateralUSD.toFixed(2)}`);
    console.log(`   LTV: ${risk.ltv.toFixed(2)}%`);
    console.log(`   风险比率: ${risk.riskRatio.toFixed(2)}%`);
    console.log(`   状态: ${risk.riskLevel.toUpperCase()}`);

    if (!risk.isSafe) {
      const recommendation = recommendRepayment(risk);
      console.log('\n💡 还款建议:');
      console.log(`   需要还款: $${recommendation.repaymentAmount.toFixed(2)}`);
      console.log(`   新 LTV: ${(recommendation.newLTV * 100).toFixed(2)}%`);
      console.log(`   新风险比率: ${recommendation.newRiskRatio.toFixed(2)}%`);
      console.log(`   预计佣金: $${recommendation.estimatedFee.toFixed(2)}`);
    }
  }
}

// 测试
if (require.main === module) {
  // 示例用户地址（替换为真实地址）
  const testUser = '0x1234567890123456789012345678901234567890';
  monitorUserRisk(testUser).catch(console.error);
}
