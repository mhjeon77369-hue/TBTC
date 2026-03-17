# 部署指南

## 前置条件

- Node.js 18+
- npm 或 yarn
- Git

## 本地开发

### 1. 克隆项目

```bash
git clone <repo-url>
cd liquidation-aggregator
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
PORT=3000
NODE_ENV=development
TREASURY_ADDRESS=0x<your-wallet-address>
FEE_PERCENTAGE=0.01
```

### 4. 启动开发服务器

```bash
npm run dev
```

服务器将在 `http://localhost:3000` 启动。

### 5. 测试 API

```bash
# 健康检查
curl http://localhost:3000/api/health

# 获取风险分析（替换地址）
curl http://localhost:3000/api/risk/0x1234567890123456789012345678901234567890

# 获取还款建议
curl http://localhost:3000/api/recommendation/0x1234567890123456789012345678901234567890
```

---

## 部署到 Railway

Railway 是一个简单的云平台，支持 Node.js 应用。

### 1. 创建 Railway 账户

访问 https://railway.app 并注册。

### 2. 连接 GitHub

1. 在 Railway 仪表板中，点击 "New Project"
2. 选择 "Deploy from GitHub"
3. 授权 Railway 访问您的 GitHub
4. 选择您的仓库

### 3. 配置项目

1. 选择 `liquidation-aggregator` 目录
2. 设置环境变量：
   - `PORT`: 3000
   - `NODE_ENV`: production
   - `TREASURY_ADDRESS`: 您的钱包地址
   - `FEE_PERCENTAGE`: 0.01

### 4. 部署

Railway 会自动部署。您可以在仪表板中查看日志。

### 5. 获取公共 URL

部署完成后，Railway 会为您分配一个公共 URL，例如：
```
https://liquidation-shield-production.up.railway.app
```

---

## 部署到 Vercel（前端）

Vercel 是一个专门为前端应用优化的平台。

### 1. 创建 Vercel 账户

访问 https://vercel.com 并注册。

### 2. 导入项目

1. 在 Vercel 仪表板中，点击 "New Project"
2. 选择 "Import Git Repository"
3. 选择您的仓库

### 3. 配置

1. 选择 `frontend` 目录（稍后创建）
2. 设置环境变量：
   - `REACT_APP_API_URL`: https://liquidation-shield-production.up.railway.app

### 4. 部署

Vercel 会自动部署。

---

## 部署到 Docker

### 1. 构建镜像

```bash
docker build -t liquidation-shield:latest .
```

### 2. 运行容器

```bash
docker run -p 3000:3000 \
  -e PORT=3000 \
  -e NODE_ENV=production \
  -e TREASURY_ADDRESS=0x... \
  liquidation-shield:latest
```

### 3. 推送到 Docker Hub

```bash
docker tag liquidation-shield:latest <your-username>/liquidation-shield:latest
docker push <your-username>/liquidation-shield:latest
```

---

## 监控和日志

### Railway

1. 在 Railway 仪表板中选择您的项目
2. 点击 "Logs" 查看实时日志
3. 点击 "Metrics" 查看性能指标

### 本地

```bash
# 查看日志
npm run dev

# 查看错误
npm run dev 2>&1 | grep -i error
```

---

## 故障排除

### 问题：API 返回 404

**解决方案：**
- 检查 URL 是否正确
- 检查用户地址格式是否正确（0x 开头）
- 检查用户是否有借贷头寸

### 问题：TheGraph API 超时

**解决方案：**
- 检查网络连接
- 尝试使用备用 RPC 端点
- 增加超时时间

### 问题：Chainlink 价格获取失败

**解决方案：**
- 检查 BNB RPC 连接
- 检查 Chainlink 预言机地址是否正确
- 使用备用价格源（CoinGecko）

---

## 性能优化

### 1. 添加缓存

```bash
# 安装 Redis
brew install redis

# 启动 Redis
redis-server
```

### 2. 数据库优化

```bash
# 创建索引
CREATE INDEX idx_user_address ON positions(user_address);
CREATE INDEX idx_protocol ON positions(protocol);
```

### 3. API 限流

```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 分钟
  max: 100 // 限制 100 个请求
});

app.use('/api/', limiter);
```

---

## 安全建议

1. **环境变量**: 不要在代码中硬编码敏感信息
2. **HTTPS**: 确保使用 HTTPS
3. **API 密钥**: 使用强密钥和定期轮换
4. **输入验证**: 验证所有用户输入
5. **速率限制**: 实施 API 速率限制
6. **日志**: 记录所有重要操作

---

## 下一步

1. ✅ 后端部署完成
2. ⏳ 前端开发和部署
3. ⏳ 数据库集成
4. ⏳ 用户认证
5. ⏳ 交易执行层
6. ⏳ 推广和获取用户

---

## 需要帮助？

- 查看 README.md
- 检查日志
- 提交 Issue
