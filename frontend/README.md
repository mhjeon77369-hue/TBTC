# LiquidationShield Frontend

React frontend for LiquidationShield - DeFi liquidation protection platform.

## 功能

- 🔗 MetaMask 钱包连接
- 📊 实时风险分析仪表板
- 💡 智能优化策略推荐
- 🛡️ 一键还款保护

## 快速开始

### 安装依赖

```bash
cd frontend
npm install
```

### 启动开发服务器

```bash
npm start
```

### 构建生产版本

```bash
npm run build
```

## 环境变量

创建 `.env` 文件：

```env
REACT_APP_API_URL=http://localhost:3000
```

## 项目结构

```
frontend/
├── public/
│   └── index.html
├── src/
│   ├── App.tsx        # 主应用组件
│   ├── index.tsx      # 入口文件
│   └── index.css      # 全局样式
├── package.json
└── tsconfig.json
```

## API 集成

前端通过以下端点与后端通信：

- `GET /api/risk/:userAddress` - 获取风险分析
- `GET /api/strategies/:userAddress` - 获取优化策略
- `GET /api/recommendation/:userAddress` - 获取还款建议

## 技术栈

- React 18
- TypeScript
- ethers.js (钱包连接)
- axios (HTTP 请求)
- lucide-react (图标)

## 许可证

MIT
