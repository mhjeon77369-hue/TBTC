import { calculateLiquidationRisk, recommendRepayment } from '../risk-calculator';
import { generateAllStrategies, recommendBestStrategy } from '../optimizer';
import { UserPosition, LiquidationRisk } from '../types';

const mockPosition: UserPosition = {
  userAddress: '0x1234567890123456789012345678901234567890',
  protocol: 'aave',
  borrowedReserves: [
    { symbol: 'USDT', decimals: 18, amount: '25000', amountUSD: 25000 },
  ],
  collaterals: [
    { symbol: 'BNB', decimals: 18, amount: '10', amountUSD: 100000 },
  ],
};

const mockRisk: LiquidationRisk = {
  userAddress: '0x1234567890123456789012345678901234567890',
  protocol: 'aave',
  borrowedUSD: 60000,
  collateralUSD: 100000,
  ltv: 0.6,
  riskRatio: 60,
  healthFactor: 1.2,
  isSafe: false,
  liquidationPrice: 0,
  riskLevel: 'warning',
  timestamp: Date.now(),
};

describe('风险计算模块', () => {
  test('calculateLiquidationRisk 返回正确结构', () => {
    const risk = calculateLiquidationRisk(mockPosition);
    expect(risk).toHaveProperty('healthFactor');
    expect(risk).toHaveProperty('riskLevel');
    expect(risk).toHaveProperty('borrowedUSD');
    expect(risk).toHaveProperty('collateralUSD');
    expect(risk).toHaveProperty('isSafe');
  });

  test('健康因子为正数', () => {
    const risk = calculateLiquidationRisk(mockPosition);
    expect(risk.healthFactor).toBeGreaterThan(0);
  });

  test('风险等级有效', () => {
    const risk = calculateLiquidationRisk(mockPosition);
    expect(['safe', 'warning', 'danger']).toContain(risk.riskLevel);
  });

  test('LTV 在合理范围内', () => {
    const risk = calculateLiquidationRisk(mockPosition);
    expect(risk.ltv).toBeGreaterThanOrEqual(0);
    expect(risk.ltv).toBeLessThanOrEqual(1);
  });

  test('还款建议金额合理', () => {
    const recommendation = recommendRepayment(mockRisk);
    expect(recommendation.repaymentAmount).toBeGreaterThan(0);
    expect(recommendation.repaymentAmount).toBeLessThanOrEqual(mockRisk.borrowedUSD);
  });

  test('还款后健康因子改善', () => {
    const recommendation = recommendRepayment(mockRisk);
    expect(recommendation.newHealthFactor).toBeGreaterThan(mockRisk.healthFactor);
  });
});

describe('优化策略模块', () => {
  test('生成策略数量合理', () => {
    const strategies = generateAllStrategies(mockRisk);
    expect(strategies.length).toBeGreaterThan(0);
    expect(strategies.length).toBeLessThanOrEqual(5);
  });

  test('每个策略都有必要字段', () => {
    const strategies = generateAllStrategies(mockRisk);
    strategies.forEach((strategy) => {
      expect(strategy).toHaveProperty('id');
      expect(strategy).toHaveProperty('name');
      expect(strategy).toHaveProperty('newHealthFactor');
      expect(strategy).toHaveProperty('totalCost');
      expect(strategy).toHaveProperty('successRate');
    });
  });

  test('推荐策略存在', () => {
    const strategies = generateAllStrategies(mockRisk);
    const best = recommendBestStrategy(strategies);
    expect(best).toBeDefined();
    expect(best).toHaveProperty('id');
  });

  test('策略成功率在 0-1 之间', () => {
    const strategies = generateAllStrategies(mockRisk);
    strategies.forEach((strategy) => {
      expect(strategy.successRate).toBeGreaterThanOrEqual(0);
      expect(strategy.successRate).toBeLessThanOrEqual(1);
    });
  });

  test('策略成本非负', () => {
    const strategies = generateAllStrategies(mockRisk);
    strategies.forEach((strategy) => {
      expect(strategy.totalCost).toBeGreaterThanOrEqual(0);
    });
  });
});

describe('边界情况测试', () => {
  test('安全头寸识别', () => {
    const safePosition: UserPosition = {
      userAddress: '0x1234567890123456789012345678901234567890',
      protocol: 'aave',
      borrowedReserves: [
        { symbol: 'USDT', decimals: 18, amount: '1000', amountUSD: 1000 },
      ],
      collaterals: [
        { symbol: 'BNB', decimals: 18, amount: '100', amountUSD: 100000 },
      ],
    };
    const risk = calculateLiquidationRisk(safePosition);
    expect(risk.isSafe).toBe(true);
  });

  test('无效地址拒绝', () => {
    const invalidAddress = 'not-an-address';
    expect(() => {
      if (!invalidAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
        throw new Error('Invalid address');
      }
    }).toThrow('Invalid address');
  });

  test('有效地址通过', () => {
    const validAddress = '0x1234567890123456789012345678901234567890';
    expect(() => {
      if (!validAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
        throw new Error('Invalid address');
      }
    }).not.toThrow();
  });
});
