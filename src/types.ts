// 用户头寸数据
export interface UserPosition {
  userAddress: string;
  protocol: 'aave' | 'venus';
  borrowedReserves: BorrowedReserve[];
  collaterals: Collateral[];
}

export interface BorrowedReserve {
  symbol: string;
  decimals: number;
  amount: string; // 原始数值（带小数）
  amountUSD: number; // USD 价值
}

export interface Collateral {
  symbol: string;
  decimals: number;
  amount: string; // 原始数值（带小数）
  amountUSD: number; // USD 价值
}

// 清液风险数据
export interface LiquidationRisk {
  userAddress: string;
  protocol: 'aave' | 'venus';
  borrowedUSD: number;
  collateralUSD: number;
  ltv: number; // Loan-to-Value %
  riskRatio: number; // 风险比率 %
  healthFactor: number; // 健康因子
  isSafe: boolean;
  liquidationPrice: number; // 清液价格
  riskLevel: 'safe' | 'warning' | 'danger';
  timestamp: number;
}

// 还款建议
export interface RepaymentRecommendation {
  userAddress: string;
  protocol: 'aave' | 'venus';
  repaymentAmount: number; // USD
  repaymentToken: string; // 推荐用哪个代币还
  newLTV: number;
  newRiskRatio: number;
  newHealthFactor: number;
  estimatedGasFee: number; // USD
  estimatedFee: number; // 佣金 USD
  totalCost: number; // 总成本 USD
  savingsAmount: number; // 节省的金额 USD
}

// 用户警报
export interface UserAlert {
  id: string;
  userAddress: string;
  protocol: 'aave' | 'venus';
  alertType: 'warning' | 'danger' | 'liquidated';
  riskRatio: number;
  message: string;
  createdAt: number;
  resolvedAt?: number;
}

// API 响应格式
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: number;
}

// 缓存数据
export interface CacheData {
  key: string;
  value: any;
  expiresAt: number;
}
