import { LiquidationRisk, RepaymentRecommendation, UserPosition } from './types';
import { calculateTotals } from './price-fetcher';
import { CONFIG, LENDING_PROTOCOLS } from './config';

/**
 * 优化方案接口
 */
export interface OptimizationStrategy {
  id: string;
  name: string;
  description: string;
  repaymentAmount: number;
  repaymentToken: string;
  estimatedGasFee: number;
  estimatedFee: number;
  totalCost: number;
  newLTV: number;
  newRiskRatio: number;
  newHealthFactor: number;
  savingsAmount: number;
  complexity: 'simple' | 'medium' | 'complex';
  successRate: number; // 0-1
}

/**
 * 方案1：直接还款（最简单）
 */
export function generateDirectRepaymentStrategy(
  risk: LiquidationRisk,
  targetRiskRatio: number = 0.7,
  liquidationThreshold: number = 0.85
): OptimizationStrategy {
  const targetBorrowed = risk.collateralUSD * liquidationThreshold * targetRiskRatio;
  const repaymentAmount = Math.max(0, risk.borrowedUSD - targetBorrowed);

  const newBorrowed = risk.borrowedUSD - repaymentAmount;
  const newLTV = risk.collateralUSD > 0 ? newBorrowed / risk.collateralUSD : 0;
  const newRiskRatio = (newLTV / liquidationThreshold) * 100;
  const newHealthFactor = risk.collateralUSD > 0 ? (risk.collateralUSD * liquidationThreshold) / newBorrowed : Infinity;

  const estimatedGasFee = 0.3;
  const estimatedFee = repaymentAmount * CONFIG.FEE_PERCENTAGE;
  const savingsAmount = repaymentAmount * 0.05;

  return {
    id: 'direct-repayment',
    name: '直接还款',
    description: '用稳定币直接还款，最简单快速的方案',
    repaymentAmount,
    repaymentToken: 'USDT',
    estimatedGasFee,
    estimatedFee,
    totalCost: estimatedGasFee + estimatedFee,
    newLTV,
    newRiskRatio,
    newHealthFactor,
    savingsAmount,
    complexity: 'simple',
    successRate: 0.99,
  };
}

/**
 * 方案2：卖出抵押品还款
 */
export function generateSellCollateralStrategy(
  risk: LiquidationRisk,
  targetRiskRatio: number = 0.7,
  liquidationThreshold: number = 0.85
): OptimizationStrategy {
  const targetBorrowed = risk.collateralUSD * liquidationThreshold * targetRiskRatio;
  const repaymentAmount = Math.max(0, risk.borrowedUSD - targetBorrowed);

  // 卖出抵押品需要额外的 gas 费用（交换费用）
  const swapFee = repaymentAmount * 0.003; // 0.3% 交换费用
  const estimatedGasFee = 0.5; // 更高的 gas 费用
  const estimatedFee = repaymentAmount * CONFIG.FEE_PERCENTAGE;

  const newBorrowed = risk.borrowedUSD - repaymentAmount;
  const newLTV = risk.collateralUSD > 0 ? newBorrowed / risk.collateralUSD : 0;
  const newRiskRatio = (newLTV / liquidationThreshold) * 100;
  const newHealthFactor = risk.collateralUSD > 0 ? (risk.collateralUSD * liquidationThreshold) / newBorrowed : Infinity;

  const savingsAmount = repaymentAmount * 0.05;

  return {
    id: 'sell-collateral',
    name: '卖出抵押品还款',
    description: '卖出部分抵押品，用收益还款',
    repaymentAmount,
    repaymentToken: 'COLLATERAL',
    estimatedGasFee: estimatedGasFee + swapFee,
    estimatedFee,
    totalCost: estimatedGasFee + swapFee + estimatedFee,
    newLTV,
    newRiskRatio,
    newHealthFactor,
    savingsAmount,
    complexity: 'medium',
    successRate: 0.95,
  };
}

/**
 * 方案3：增加新抵押品
 */
export function generateAddCollateralStrategy(
  risk: LiquidationRisk,
  targetRiskRatio: number = 0.7,
  liquidationThreshold: number = 0.85
): OptimizationStrategy {
  // 计算需要增加多少抵押品
  const targetCollateral = (risk.borrowedUSD / (liquidationThreshold * targetRiskRatio));
  const additionalCollateral = Math.max(0, targetCollateral - risk.collateralUSD);

  const estimatedGasFee = 0.4;
  const estimatedFee = additionalCollateral * CONFIG.FEE_PERCENTAGE * 0.5; // 降低费用

  const newCollateral = risk.collateralUSD + additionalCollateral;
  const newLTV = newCollateral > 0 ? risk.borrowedUSD / newCollateral : 0;
  const newRiskRatio = (newLTV / liquidationThreshold) * 100;
  const newHealthFactor = newCollateral > 0 ? (newCollateral * liquidationThreshold) / risk.borrowedUSD : Infinity;

  const savingsAmount = additionalCollateral * 0.02;

  return {
    id: 'add-collateral',
    name: '增加抵押品',
    description: '存入更多抵押品来降低风险',
    repaymentAmount: 0,
    repaymentToken: 'COLLATERAL',
    estimatedGasFee,
    estimatedFee,
    totalCost: estimatedGasFee + estimatedFee,
    newLTV,
    newRiskRatio,
    newHealthFactor,
    savingsAmount,
    complexity: 'simple',
    successRate: 0.98,
  };
}

/**
 * 方案4：跨协议套利（高级）
 */
export function generateCrossProtocolArbitrageStrategy(
  risk: LiquidationRisk,
  targetRiskRatio: number = 0.7,
  liquidationThreshold: number = 0.85
): OptimizationStrategy {
  const targetBorrowed = risk.collateralUSD * liquidationThreshold * targetRiskRatio;
  const repaymentAmount = Math.max(0, risk.borrowedUSD - targetBorrowed);

  // 套利可能获得更好的价格
  const arbitrageGain = repaymentAmount * 0.02; // 假设 2% 的套利收益
  const estimatedGasFee = 1.0; // 更高的 gas 费用
  const estimatedFee = (repaymentAmount - arbitrageGain) * CONFIG.FEE_PERCENTAGE;

  const newBorrowed = risk.borrowedUSD - repaymentAmount;
  const newLTV = risk.collateralUSD > 0 ? newBorrowed / risk.collateralUSD : 0;
  const newRiskRatio = (newLTV / liquidationThreshold) * 100;
  const newHealthFactor = risk.collateralUSD > 0 ? (risk.collateralUSD * liquidationThreshold) / newBorrowed : Infinity;

  const savingsAmount = repaymentAmount * 0.1 + arbitrageGain;

  return {
    id: 'cross-protocol-arbitrage',
    name: '跨协议套利',
    description: '在多个协议间套利获得最优价格',
    repaymentAmount,
    repaymentToken: 'USDT',
    estimatedGasFee,
    estimatedFee,
    totalCost: estimatedGasFee + estimatedFee - arbitrageGain,
    newLTV,
    newRiskRatio,
    newHealthFactor,
    savingsAmount,
    complexity: 'complex',
    successRate: 0.85,
  };
}

/**
 * 生成所有优化方案
 */
export function generateAllStrategies(risk: LiquidationRisk): OptimizationStrategy[] {
  return [
    generateDirectRepaymentStrategy(risk),
    generateSellCollateralStrategy(risk),
    generateAddCollateralStrategy(risk),
    generateCrossProtocolArbitrageStrategy(risk),
  ];
}

/**
 * 推荐最优方案
 */
export function recommendBestStrategy(strategies: OptimizationStrategy[]): OptimizationStrategy {
  // 评分标准：成本低 + 成功率高 + 复杂度低
  const scores = strategies.map((s) => ({
    strategy: s,
    score:
      (1 - s.totalCost / 10) * 0.4 + // 成本权重 40%
      s.successRate * 0.4 + // 成功率权重 40%
      (1 - (s.complexity === 'complex' ? 0.5 : s.complexity === 'medium' ? 0.3 : 0)) * 0.2, // 复杂度权重 20%
  }));

  return scores.sort((a, b) => b.score - a.score)[0].strategy;
}

/**
 * 生成策略对比报告
 */
export function generateStrategyComparison(strategies: OptimizationStrategy[]): string {
  let report = '📊 优化方案对比\n\n';

  for (const strategy of strategies) {
    report += `🔹 ${strategy.name}\n`;
    report += `   描述: ${strategy.description}\n`;
    report += `   还款金额: $${strategy.repaymentAmount.toFixed(2)}\n`;
    report += `   总成本: $${strategy.totalCost.toFixed(2)}\n`;
    report += `   新 LTV: ${(strategy.newLTV * 100).toFixed(2)}%\n`;
    report += `   新风险比率: ${strategy.newRiskRatio.toFixed(2)}%\n`;
    report += `   成功率: ${(strategy.successRate * 100).toFixed(0)}%\n`;
    report += `   复杂度: ${strategy.complexity}\n`;
    report += '\n';
  }

  return report;
}
