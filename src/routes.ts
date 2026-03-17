import express, { Request, Response } from 'express';
import { fetchAllUserPositions } from './data-fetcher';
import { calculatePositionValues } from './price-fetcher';
import { calculateLiquidationRisk, recommendRepayment, generateRiskReport, findMostDangerousPosition } from './risk-calculator';
import { generateAllStrategies, recommendBestStrategy, generateStrategyComparison } from './optimizer';
import { generateExecutionPlan, validateTransactionData } from './executor';
import { ApiResponse } from './types';

const router = express.Router();

/**
 * GET /api/health
 * 健康检查
 */
router.get('/health', (req: Request, res: Response) => {
  const response: ApiResponse<{ status: string }> = {
    success: true,
    data: { status: 'ok' },
    timestamp: Date.now(),
  };
  res.json(response);
});

/**
 * GET /api/risk/:userAddress
 * 获取用户的清液风险分析
 */
router.get('/risk/:userAddress', async (req: Request, res: Response) => {
  try {
    const { userAddress } = req.params;

    // 验证地址格式
    if (!userAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Invalid Ethereum address format',
        timestamp: Date.now(),
      };
      return res.status(400).json(response);
    }

    console.log(`📊 分析用户: ${userAddress}`);

    // 获取用户头寸
    const positions = await fetchAllUserPositions(userAddress);

    if (positions.length === 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'No lending positions found for this user',
        timestamp: Date.now(),
      };
      return res.status(404).json(response);
    }

    // 计算头寸价值
    const positionsWithValues = await Promise.all(
      positions.map((pos) => calculatePositionValues(pos))
    );

    // 计算风险
    const risks = positionsWithValues.map((pos) => calculateLiquidationRisk(pos));

    // 生成报告
    const report = generateRiskReport(risks);
    console.log(report);

    const response: ApiResponse<any> = {
      success: true,
      data: {
        userAddress,
        positions: positionsWithValues,
        risks,
        mostDangerous: findMostDangerousPosition(risks),
        report,
      },
      timestamp: Date.now(),
    };

    res.json(response);
  } catch (error) {
    console.error('Error analyzing risk:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: 'Internal server error',
      timestamp: Date.now(),
    };
    res.status(500).json(response);
  }
});

/**
 * GET /api/recommendation/:userAddress
 * 获取还款建议
 */
router.get('/recommendation/:userAddress', async (req: Request, res: Response) => {
  try {
    const { userAddress } = req.params;

    // 验证地址格式
    if (!userAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Invalid Ethereum address format',
        timestamp: Date.now(),
      };
      return res.status(400).json(response);
    }

    // 获取用户头寸
    const positions = await fetchAllUserPositions(userAddress);

    if (positions.length === 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'No lending positions found for this user',
        timestamp: Date.now(),
      };
      return res.status(404).json(response);
    }

    // 计算头寸价值
    const positionsWithValues = await Promise.all(
      positions.map((pos) => calculatePositionValues(pos))
    );

    // 计算风险
    const risks = positionsWithValues.map((pos) => calculateLiquidationRisk(pos));

    // 找出最危险的头寸
    const mostDangerous = findMostDangerousPosition(risks);

    if (!mostDangerous || mostDangerous.isSafe) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'User is safe, no repayment needed',
        timestamp: Date.now(),
      };
      return res.status(200).json(response);
    }

    // 生成还款建议
    const recommendation = recommendRepayment(mostDangerous);

    const response: ApiResponse<any> = {
      success: true,
      data: {
        userAddress,
        currentRisk: mostDangerous,
        recommendation,
      },
      timestamp: Date.now(),
    };

    res.json(response);
  } catch (error) {
    console.error('Error generating recommendation:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: 'Internal server error',
      timestamp: Date.now(),
    };
    res.status(500).json(response);
  }
});

/**
 * GET /api/strategies/:userAddress
 * 获取所有优化方案
 */
router.get('/strategies/:userAddress', async (req: Request, res: Response) => {
  try {
    const { userAddress } = req.params;

    // 验证地址格式
    if (!userAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Invalid Ethereum address format',
        timestamp: Date.now(),
      };
      return res.status(400).json(response);
    }

    // 获取用户头寸
    const positions = await fetchAllUserPositions(userAddress);

    if (positions.length === 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'No lending positions found for this user',
        timestamp: Date.now(),
      };
      return res.status(404).json(response);
    }

    // 计算头寸价值
    const positionsWithValues = await Promise.all(
      positions.map((pos) => calculatePositionValues(pos))
    );

    // 计算风险
    const risks = positionsWithValues.map((pos) => calculateLiquidationRisk(pos));

    // 找出最危险的头寸
    const mostDangerous = findMostDangerousPosition(risks);

    if (!mostDangerous || mostDangerous.isSafe) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'User is safe, no optimization needed',
        timestamp: Date.now(),
      };
      return res.status(200).json(response);
    }

    // 生成所有优化方案
    const strategies = generateAllStrategies(mostDangerous);
    const bestStrategy = recommendBestStrategy(strategies);
    const comparison = generateStrategyComparison(strategies);

    const response: ApiResponse<any> = {
      success: true,
      data: {
        userAddress,
        currentRisk: mostDangerous,
        strategies,
        bestStrategy,
        comparison,
      },
      timestamp: Date.now(),
    };

    res.json(response);
  } catch (error) {
    console.error('Error generating strategies:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: 'Internal server error',
      timestamp: Date.now(),
    };
    res.status(500).json(response);
  }
});

/**
 * POST /api/execution-plan
 * 生成交易执行计划
 */
router.post('/execution-plan', async (req: Request, res: Response) => {
  try {
    const { userAddress, borrowToken, repaymentAmount, feeToken, feeAmount } = req.body;

    // 验证输入
    if (!userAddress || !borrowToken || !repaymentAmount || !feeToken || !feeAmount) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Missing required fields',
        timestamp: Date.now(),
      };
      return res.status(400).json(response);
    }

    if (!userAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Invalid Ethereum address format',
        timestamp: Date.now(),
      };
      return res.status(400).json(response);
    }

    // 生成执行计划
    const plan = await generateExecutionPlan(userAddress, borrowToken, repaymentAmount, feeToken, feeAmount);

    // 验证交易数据
    const validations = plan.steps.map((step) => ({
      step: step.step,
      validation: validateTransactionData(step.txData),
    }));

    const allValid = validations.every((v) => v.validation.valid);

    if (!allValid) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Invalid transaction data',
        timestamp: Date.now(),
      };
      return res.status(400).json(response);
    }

    const response: ApiResponse<any> = {
      success: true,
      data: {
        plan,
        validations,
      },
      timestamp: Date.now(),
    };

    res.json(response);
  } catch (error) {
    console.error('Error generating execution plan:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: 'Internal server error',
      timestamp: Date.now(),
    };
    res.status(500).json(response);
  }
});

/**
 * POST /api/execute
 * 执行保护策略
 */
router.post('/execute', async (req: Request, res: Response) => {
  try {
    const { userAddress, strategyId, strategyData } = req.body;

    if (!userAddress || !strategyId || !strategyData) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Missing required fields',
        timestamp: Date.now(),
      };
      return res.status(400).json(response);
    }

    if (!userAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Invalid Ethereum address format',
        timestamp: Date.now(),
      };
      return res.status(400).json(response);
    }

    // 生成执行计划
    const plan = await generateExecutionPlan(
      userAddress,
      strategyData.borrowToken || '0x0000000000000000000000000000000000000000',
      strategyData.totalCost || 0,
      strategyData.feeToken || '0x0000000000000000000000000000000000000000',
      strategyData.savingsAmount || 0
    );

    // 返回第一步的交易数据
    const firstStep = plan.steps[0];
    if (!firstStep) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'No execution steps available',
        timestamp: Date.now(),
      };
      return res.status(400).json(response);
    }

    const response: ApiResponse<any> = {
      success: true,
      data: {
        to: firstStep.txData.to,
        data: firstStep.txData.data,
        value: firstStep.txData.value || '0',
        strategyId,
      },
      timestamp: Date.now(),
    };

    res.json(response);
  } catch (error) {
    console.error('Error executing strategy:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: 'Internal server error',
      timestamp: Date.now(),
    };
    res.status(500).json(response);
  }
});

export default router;
