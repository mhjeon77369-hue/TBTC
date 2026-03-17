# LiquidationShield - BNB Chain 智能清算聚合器

## 项目概述

LiquidationShield 是一个实时监控 BNB Chain 借贷协议（Aave V3、Venus）的清液风险聚合器。它帮助用户在即将被清算时，自动推荐最优的还款方案，从中赚取 0.5-1% 的佣金。

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件，填入您的配置
```

### 3. 启动开发服务器

```bash
npm run dev
```

服务器将在 `http://localhost:3000` 启动。

### 4. 测试 API

#### 获取用户风险分析

```bash
curl http://localhost:3000/api/risk/0x1234567890123456789012345678901234567890
```

响应示例：
```json
{
  "success": true,
  "data": {
    "userAddress": "0x1234567890123456789012345678901234567890",
    "positions": [...],
    "risks": [...],
    "mostDangerous": {...},
    "report": "📊 清液风险分析报告\n..."
  },
  "timestamp": 1710547200000
}
```

#### 获取还款建议

```bash
curl http://localhost:3000/api/recommendation/0x1234567890123456789012345678901234567890
```

响应示例：
```json
{
  "success": true,
  "data": {
    "userAddress": "0x1234567890123456789012345678901234567890",
    "currentRisk": {...},
    "recommendation": {
      "repaymentAmount": 1000,
      "repaymentToken": "USDT",
      "newLTV": 0.583,
      "newRiskRatio": 68.6,
      "estimatedGasFee": 0.3,
      "estimatedFee": 10,
      "totalCost": 10.3,
      "savingsAmount": 50
    }
  },
  "timestamp": 1710547200000
}
```

#### 健康检查

```bash
curl http://localhost:3000/api/health
```

## 项目结构

```
src/
├── index.ts              # 主入口
├── config.ts             # 配置文件
├── types.ts              # TypeScript 类型定义
├── routes.ts             # API 路由
├── data-fetcher.ts       # 从 TheGraph 获取数据
├── price-fetcher.ts      # 从 Chainlink 获取价格
└── risk-calculator.ts    # 风险计算和建议生成
```

## API 文档

### GET /api/health

健康检查端点。

**响应：**
```json
{
  "success": true,
  "data": { "status": "ok" },
  "timestamp": 1710547200000
}
```

### GET /api/risk/:userAddress

获取用户的清液风险分析。

**参数：**
- `userAddress` (string): 用户的以太坊地址（0x 开头）

**响应：**
```json
{
  "success": true,
  "data": {
    "userAddress": "0x...",
    "positions": [
      {
        "userAddress": "0x...",
        "protocol": "aave",
        "borrowedReserves": [...],
        "collaterals": [...]
      }
    ],
    "risks": [
      {
        "userAddress": "0x...",
        "protocol": "aave",
        "borrowedUSD": 10000,
        "collateralUSD": 15000,
        "ltv": 66.67,
        "riskRatio": 78.43,
        "healthFactor": 1.275,
        "isSafe": true,
        "liquidationPrice": 1.275,
        "riskLevel": "safe",
        "timestamp": 1710547200000
      }
    ],
    "mostDangerous": {...},
    "report": "📊 清液风险分析报告\n..."
  },
  "timestamp": 1710547200000
}
```

### GET /api/recommendation/:userAddress

获取用户的还款建议。

**参数：**
- `userAddress` (string): 用户的以太坊地址（0x 开头）

**响应：**
```json
{
  "success": true,
  "data": {
    "userAddress": "0x...",
    "currentRisk": {...},
    "recommendation": {
      "userAddress": "0x...",
      "protocol": "aave",
      "repaymentAmount": 1275,
      "repaymentToken": "USDT",
      "newLTV": 0.583,
      "newRiskRatio": 68.6,
      "newHealthFactor": 1.714,
      "estimatedGasFee": 0.3,
      "estimatedFee": 12.75,
      "totalCost": 13.05,
      "savingsAmount": 63.75
    }
  },
  "timestamp": 1710547200000
}
```

## 数据源

### TheGraph

- **Aave V3 BNB**: https://api.thegraph.com/subgraphs/name/aave/protocol-v3-bsc
- **Venus BNB**: https://api.thegraph.com/subgraphs/name/venusprotocol/venus-subgraph-bsc

### Chainlink Price Feeds

- BNB/USD: `0x0567F2323251f0Aab15c8dFb1967E4e8A7D42aeE`
- USDT/USD: `0x14e6D67F824C3a7b4329d3228807f8654294e4bd`
- USDC/USD: `0x51597f405303C3Be4d88a09058dacC0566076C3e`
- ETH/USD: `0x9ef59B10bfE52175539Fc41E525eA1575761411F`
- BTC/USD: `0x264990fbd0A4343B403f8c6362FA2B872350da7D`

## 开发命令

```bash
# 开发模式（自动重启）
npm run dev

# 构建
npm run build

# 生产模式
npm start

# 测试
npm test

# 代码检查
npm run lint
```

## 技术栈

- **运行时**: Node.js + TypeScript
- **Web 框架**: Express.js
- **Web3 库**: ethers.js
- **数据获取**: axios + GraphQL
- **缓存**: Redis（可选）
- **数据库**: PostgreSQL（可选）

## 部署

### Vercel（前端）

```bash
vercel deploy
```

### Railway（后端）

1. 连接 GitHub 仓库
2. 选择 `liquidation-aggregator` 目录
3. 设置环境变量
4. 部署

### Docker

```bash
docker build -t liquidation-shield .
docker run -p 3000:3000 liquidation-shield
```

## 许可证

MIT

## 联系方式

如有问题，请提交 Issue 或 PR。
