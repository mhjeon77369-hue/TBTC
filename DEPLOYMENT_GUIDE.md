# LiquidationShield 部署指南

## 快速开始（本地开发）

### 前置条件
- Node.js 18+
- npm 或 yarn
- MetaMask 浏览器扩展
- BNB Chain RPC 端点（可用 Infura/Alchemy）

### 1. 安装依赖

```bash
cd /Users/mac13/.openclaw/workspace/projects/liquidation-aggregator
npm install

cd frontend
npm install
```

### 2. 配置环境变量

创建 `.env` 文件（根目录）：

```env
# RPC 端点
VITE_RPC_URL=https://bsc-dataseed.binance.org
VITE_CHAIN_ID=56

# TheGraph API
VITE_GRAPH_API=https://api.thegraph.com/subgraphs/name/aave/protocol-v2-bsc

# Chainlink 数据源
VITE_CHAINLINK_FEED=0x0567F2323251f0Aab15c8dFb1967E4e8A7D42aeE

# 后端 API
VITE_API_BASE=http://localhost:3000
```

### 3. 本地开发运行

**终端 1 - 后端：**
```bash
npm run dev
# 输出：Server running on http://localhost:3000
```

**终端 2 - 前端：**
```bash
cd frontend
npm run dev
# 输出：Local: http://localhost:5173
```

打开浏览器访问 `http://localhost:5173`，连接 MetaMask。

---

## 生产部署

### 选项 A：Vercel（推荐前端）

```bash
# 1. 推送到 GitHub
git push origin main

# 2. 在 Vercel 导入项目
# https://vercel.com/new

# 3. 配置环境变量（Vercel Dashboard）
VITE_RPC_URL=https://bsc-dataseed.binance.org
VITE_API_BASE=https://your-backend-domain.com

# 4. 部署
# Vercel 自动构建并部署
```

### 选项 B：Railway（推荐后端）

```bash
# 1. 安装 Railway CLI
npm i -g @railway/cli

# 2. 登录
railway login

# 3. 初始化项目
railway init

# 4. 部署
railway up

# 5. 设置环境变量
railway variables set VITE_RPC_URL=https://bsc-dataseed.binance.org
```

### 选项 C：Docker（完整部署）

**Dockerfile 已存在，构建镜像：**

```bash
# 构建后端镜像
docker build -t liquidation-shield:latest .

# 运行容器
docker run -p 3000:3000 \
  -e VITE_RPC_URL=https://bsc-dataseed.binance.org \
  liquidation-shield:latest

# 前端单独部署到 CDN（Vercel/Netlify）
cd frontend
npm run build
# 上传 dist/ 到 CDN
```

---

## 生产检查清单

- [ ] 环境变量已配置（RPC、API、Chain ID）
- [ ] MetaMask 网络已添加 BNB Chain（ChainID: 56）
- [ ] 后端 API 可访问（`/api/health` 返回 200）
- [ ] 前端构建无错误（`npm run build`）
- [ ] CORS 已配置（后端允许前端域名）
- [ ] SSL 证书已安装（HTTPS）
- [ ] 监控告警已设置（Sentry/DataDog）
- [ ] 备份策略已制定

---

## 常见问题

### Q: 后端无法连接 TheGraph？
**A:** 检查网络连接，或��用备用 RPC：
```bash
VITE_GRAPH_API=https://gateway.thegraph.com/api/[YOUR_KEY]/subgraphs/id/...
```

### Q: MetaMask 显示"网络不支持"？
**A:** 手动添加 BNB Chain：
- 网络名称：BNB Chain
- RPC URL：https://bsc-dataseed.binance.org
- Chain ID：56
- 符号：BNB

### Q: 交易签名失败？
**A:** 确保：
1. 钱包有足够 BNB（gas 费）
2. 合约地址正确
3. 用户已连接正确网络

### Q: 前端加载缓慢？
**A:** 启用 CDN 缓存：
```bash
# Vercel 自动处理
# 或手动配置 Cloudflare
```

---

## 监控 & 维护

### 日志查看
```bash
# 后端日志
docker logs liquidation-shield

# 前端错误（浏览器控制台）
F12 → Console
```

### 性能优化
- 启用 Redis 缓存（可选）
- 压缩 API 响应
- 前端代码分割（Vite 自动）

### 更新部署
```bash
git pull origin main
npm install
npm run build
# 重新部署
```

---

## 安全建议

1. **不要在代码中硬编码私钥**
2. **使用环境变量管理敏感信息**
3. **启用 HTTPS**
4. **定期更新依赖**（`npm audit fix`）
5. **监控异常交易**
6. **设置速率限制**（后端）

---

## 支持

- 文档：https://docs.liquidationshield.io
- 问题反馈：GitHub Issues
- 社区：Discord

---

**部署完成后，您的 DeFi 资产保护平台已上线！** 🚀
