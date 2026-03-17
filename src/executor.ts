import { ethers } from 'ethers';
import { BNB_RPC_ENDPOINTS, AAVE_V3_POOL, AAVE_V3_POOL_ABI, CONFIG } from './config';
import { LiquidationRisk } from './types';

const provider = new ethers.JsonRpcProvider(BNB_RPC_ENDPOINTS[0]);

/**
 * 交易执行接口
 */
export interface TransactionData {
  to: string;
  from: string;
  data: string;
  value: string;
  gasLimit: string;
  gasPrice: string;
  nonce: number;
}

export interface ExecutionResult {
  success: boolean;
  txHash?: string;
  error?: string;
  gasUsed?: string;
  fee?: number;
}

/**
 * 生成 Aave 还款交易数据
 */
export async function generateAaveRepaymentTx(
  userAddress: string,
  borrowToken: string,
  repaymentAmount: string,
  interestRateMode: number = 2 // 2 = variable rate
): Promise<TransactionData> {
  const aavePool = new ethers.Contract(AAVE_V3_POOL, AAVE_V3_POOL_ABI, provider);

  // 编码交易数据
  const txData = aavePool.interface.encodeFunctionData('repay', [
    borrowToken,
    repaymentAmount,
    interestRateMode,
    userAddress,
  ]);

  // 估算 gas
  const gasEstimate = await provider.estimateGas({
    to: AAVE_V3_POOL,
    data: txData,
    from: userAddress,
  });

  const feeData = await provider.getFeeData();
  const gasPrice = feeData.gasPrice || BigInt(5000000000); // 默认 5 gwei
  const nonce = await provider.getTransactionCount(userAddress);

  return {
    to: AAVE_V3_POOL,
    from: userAddress,
    data: txData,
    value: '0',
    gasLimit: (gasEstimate * BigInt(120) / BigInt(100)).toString(), // 增加 20% 的 gas 限制
    gasPrice: gasPrice.toString(),
    nonce,
  };
}

/**
 * 生成佣金转账交易数据
 */
export async function generateFeeTransferTx(
  tokenAddress: string,
  feeAmount: string,
  userAddress: string
): Promise<TransactionData> {
  // ERC20 transfer ABI
  const erc20ABI = ['function transfer(address to, uint256 amount) returns (bool)'];
  const tokenContract = new ethers.Contract(tokenAddress, erc20ABI, provider);

  const txData = tokenContract.interface.encodeFunctionData('transfer', [
    CONFIG.TREASURY_ADDRESS,
    feeAmount,
  ]);

  const gasEstimate = await provider.estimateGas({
    to: tokenAddress,
    data: txData,
    from: userAddress,
  });

  const feeData = await provider.getFeeData();
  const gasPrice = feeData.gasPrice || BigInt(5000000000);
  const nonce = await provider.getTransactionCount(userAddress);

  return {
    to: tokenAddress,
    from: userAddress,
    data: txData,
    value: '0',
    gasLimit: (gasEstimate * BigInt(120) / BigInt(100)).toString(),
    gasPrice: gasPrice.toString(),
    nonce: nonce + 1, // 下一个 nonce
  };
}

/**
 * 模拟交易执行（用于测试）
 */
export async function simulateTransaction(txData: TransactionData): Promise<ExecutionResult> {
  try {
    // 这里应该调用实际的交易执行
    // 现在只是模拟
    console.log('📤 模拟交易执行:');
    console.log(`   To: ${txData.to}`);
    console.log(`   From: ${txData.from}`);
    console.log(`   Gas Limit: ${txData.gasLimit}`);
    console.log(`   Gas Price: ${txData.gasPrice}`);

    // 模拟成功
    const mockTxHash = '0x' + Math.random().toString(16).slice(2);

    return {
      success: true,
      txHash: mockTxHash,
      gasUsed: (BigInt(txData.gasLimit) * BigInt(80) / BigInt(100)).toString(),
    };
  } catch (error) {
    return {
      success: false,
      error: String(error),
    };
  }
}

/**
 * 计算交易费用
 */
export function calculateTransactionFee(txData: TransactionData): number {
  const gasLimit = BigInt(txData.gasLimit);
  const gasPrice = BigInt(txData.gasPrice);
  const feeBN = gasLimit * gasPrice;
  const feeWei = Number(feeBN);
  const feeEth = feeWei / 1e18;
  const feeUSD = feeEth * 600; // 假设 BNB = $600
  return feeUSD;
}

/**
 * 生成交易签名请求
 */
export function generateSignatureRequest(txData: TransactionData): string {
  return JSON.stringify(
    {
      to: txData.to,
      from: txData.from,
      data: txData.data,
      value: txData.value,
      gasLimit: txData.gasLimit,
      gasPrice: txData.gasPrice,
    },
    null,
    2
  );
}

/**
 * 验证交易数据
 */
export function validateTransactionData(txData: TransactionData): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!ethers.isAddress(txData.to)) {
    errors.push('Invalid "to" address');
  }

  if (!ethers.isAddress(txData.from)) {
    errors.push('Invalid "from" address');
  }

  if (!txData.data.startsWith('0x')) {
    errors.push('Invalid transaction data format');
  }

  if (BigInt(txData.gasLimit) <= 0n) {
    errors.push('Gas limit must be greater than 0');
  }

  if (BigInt(txData.gasPrice) <= 0n) {
    errors.push('Gas price must be greater than 0');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * 生成完整的执行计划
 */
export interface ExecutionPlan {
  userAddress: string;
  steps: Array<{
    step: number;
    description: string;
    txData: TransactionData;
    estimatedFee: number;
  }>;
  totalEstimatedFee: number;
  estimatedTime: number; // 秒
}

export async function generateExecutionPlan(
  userAddress: string,
  borrowToken: string,
  repaymentAmount: string,
  feeToken: string,
  feeAmount: string
): Promise<ExecutionPlan> {
  const step1Tx = await generateAaveRepaymentTx(userAddress, borrowToken, repaymentAmount);
  const step2Tx = await generateFeeTransferTx(feeToken, feeAmount, userAddress);

  const step1Fee = calculateTransactionFee(step1Tx);
  const step2Fee = calculateTransactionFee(step2Tx);

  return {
    userAddress,
    steps: [
      {
        step: 1,
        description: '还款交易',
        txData: step1Tx,
        estimatedFee: step1Fee,
      },
      {
        step: 2,
        description: '支付佣金',
        txData: step2Tx,
        estimatedFee: step2Fee,
      },
    ],
    totalEstimatedFee: step1Fee + step2Fee,
    estimatedTime: 30, // 假设 30 秒
  };
}
