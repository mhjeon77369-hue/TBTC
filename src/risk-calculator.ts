import { LiquidationRisk, RepaymentRecommendation, UserPosition } from './types';
import { calculateTotals } from './price-fetcher';
import { CONFIG } from './config';

/**
 * 计算清液风险
 */
export function calculateLiquidationRisk(
  position: UserPosition,
  liquidationThreshold: number = 0.85
): LiquidationRisk {
  const { borrowedUSD, collateralUSD } = calculateTotals(position);

  // 计算 LTV (Loan-to-Value)
  const ltv = collateralUSD > 0 ? (borrowedUSD / collateralUSD) * 100 : 0;

  // 计算风险比率
  const riskRatio = (ltv / (liquidationThreshold * 100)) * 100;

  // 计算健康因子
  const healthFactor = collateralUSD > 0 ? (collateralUSD * liquidationThreshold) / borrowedUSD : Infinity;

  // 判断风险等级
  let riskLevel: 'safe' | 'warning' | 'danger' = 'safe';
  if (riskRatio > 85) riskLevel = 'danger';
  else if (riskRatio > 70) riskLevel = 'warning';

  // 计算清液价格
  const liquidationPrice = borrowedUSD > 0 ? (borrowedUSD * liquidationThreshold) / collateralUSD : 0;

  return {
    userAddress: position.userAddress,
    protocol: position.protocol,
    borrowedUSD,
    collateralUSD,
    ltv,
    riskRatio,
    healthFactor,
    isSafe: riskRatio < 80,
    liquidationPrice,
    riskLevel,
    timestamp: Date.now(),
  };
}

/**
 * 推荐还款方案
 */
export function recommendRepayment(
  risk: LiquidationRisk,
  targetRiskRatio: number = 0.7,
  liquidationThreshold: number = 0.85
): RepaymentRecommendation {
  // 计算目标借款金额
  const targetBorrowed = risk.collateralUSD * liquidationThreshold * targetRiskRatio;
  const repaymentAmount = Math.max(0, risk.borrowedUSD - targetBorrowed);

  // 计算新的 LTV 和风险比率
  const newBorrowed = risk.borrowedUSD - repaymentAmount;
  const newLTV = risk.collateralUSD > 0 ? newBorrowed / risk.collateralUSD : 0;
  const newRiskRatio = (newLTV / liquidationThreshold) * 100;
  const newHealthFactor = risk.collateralUSD > 0 ? (risk.collateralUSD * liquidationThreshold) / newBorrowed : Infinity;

  // 估算 gas 费用（BNB Chain 上约 $0.1-0.5）
  const estimatedGasFee = 0.3;

  // 计算佣金
  const estimatedFee = repaymentAmount * CONFIG.FEE_PERCENTAGE;

  // 总成本
  const totalCost = estimatedGasFee + estimatedFee;

  // 节省的金额（避免清液损失）
  const savingsAmount = repaymentAmount * 0.05; // 假设清液损失 5%

  return {
    userAddress: risk.userAddress,
    protocol: risk.protocol,
    repaymentAmount,
    repaymentToken: 'USDT', // 推荐用稳定币还
    newLTV,
    newRiskRatio,
    newHealthFactor,
    estimatedGasFee,
    estimatedFee,
    totalCost,
    savingsAmount,
  };
}

/**
 * 批量计算多个头寸的风险
 */
export function calculateMultipleRisks(positions: UserPosition[]): LiquidationRisk[] {
  return positions.map((pos) => calculateLiquidationRisk(pos));
}

/**
 * 找出最危险的头寸
 */
export function findMostDangerousPosition(risks: LiquidationRisk[]): LiquidationRisk | null {
  if (risks.length === 0) return null;
  return risks.reduce((max, current) => (current.riskRatio > max.riskRatio ? current : max));
}

/**
 * 生成风险报告
 */
export function generateRiskReport(risks: LiquidationRisk[]): string {
  if (risks.length === 0) {
    return '❌ 未找到任何借贷头寸';
  }

  let report = '📊 清液风险分析报告\n\n';

  for (const risk of risks) {
    report += `🔗 ${risk.protocol.toUpperCase()}\n`;
    report += `   借款: $${risk.borrowedUSD.toFixed(2)}\n`;
    report += `   抵押品: $${risk.collateralUSD.toFixed(2)}\n`;
    report += `   LTV: ${risk.ltv.toFixed(2)}%\n`;
    report += `   风险比率: ${risk.riskRatio.toFixed(2)}%\n`;
    report += `   健康因子: ${risk.healthFactor.toFixed(2)}\n`;
    report += `   状态: ${getRiskLevelEmoji(risk.riskLevel)} ${risk.riskLevel.toUpperCase()}\n`;
    report += '\n';
  }

  return report;
}

/**
 * 获取风险等级的 emoji
 */
function getRiskLevelEmoji(level: 'safe' | 'warning' | 'danger'): string {
  const emojis = {
    safe: '✅',
    warning: '⚠️',
    danger: '🚨',
  };
  return emojis[level];
}
