import { fetchAllUserPositions } from './data-fetcher';
import { calculatePositionValues } from './price-fetcher';
import { calculateLiquidationRisk, recommendRepayment, generateRiskReport } from './risk-calculator';

/**
 * 测试脚本：完整的风险分析流程
 */
async function testRiskAnalysis() {
  console.log('🧪 开始测试 LiquidationShield\n');

  // 测试用户地址（替换为真实的 Aave/Venus 用户）
  const testUsers = [
    '0x1234567890123456789012345678901234567890', // 示例地址
    '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd', // 示例地址
  ];

  for (const userAddress of testUsers) {
    console.log(`\n📊 分析用户: ${userAddress}`);
    console.log('='.repeat(60));

    try {
      // 1. 获取用户头寸
      console.log('1️⃣  获取用户头寸...');
      const positions = await fetchAllUserPositions(userAddress);

      if (positions.length === 0) {
        console.log('   ❌ 未找到任何借贷头寸\n');
        continue;
      }

      console.log(`   ✅ 找到 ${positions.length} 个头寸\n`);

      // 2. 计算头寸价值
      console.log('2️⃣  计算头寸价值...');
      const positionsWithValues = await Promise.all(
        positions.map((pos) => calculatePositionValues(pos))
      );
      console.log('   ✅ 价值计算完成\n');

      // 3. 计算风险
      console.log('3️⃣  计算清液风险...');
      const risks = positionsWithValues.map((pos) => calculateLiquidationRisk(pos));
      console.log('   ✅ 风险计算完成\n');

      // 4. 生成报告
      console.log('4️⃣  生成风险报告:');
      const report = generateRiskReport(risks);
      console.log(report);

      // 5. 如果有风险，生成还款建议
      for (const risk of risks) {
        if (!risk.isSafe) {
          console.log('5️��  生成还款建议:');
          const recommendation = recommendRepayment(risk);
          console.log(`   还款金额: $${recommendation.repaymentAmount.toFixed(2)}`);
          console.log(`   推荐代币: ${recommendation.repaymentToken}`);
          console.log(`   新 LTV: ${(recommendation.newLTV * 100).toFixed(2)}%`);
          console.log(`   新风险比率: ${recommendation.newRiskRatio.toFixed(2)}%`);
          console.log(`   预计佣金: $${recommendation.estimatedFee.toFixed(2)}`);
          console.log(`   节省金额: $${recommendation.savingsAmount.toFixed(2)}\n`);
        }
      }
    } catch (error) {
      console.error('   ❌ 错误:', error);
    }
  }

  console.log('\n✅ 测试完成！');
}

// 运行测试
if (require.main === module) {
  testRiskAnalysis().catch(console.error);
}

export { testRiskAnalysis };
