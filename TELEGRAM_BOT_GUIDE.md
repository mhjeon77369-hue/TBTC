# Telegram Bot 客服集成指南

## 快速开始

### 1. 创建 Telegram Bot

**步骤：**

1. 打开 Telegram，搜索 `@BotFather`
2. 发送 `/newbot`
3. 按提示输入机器人名称和用户名
4. 复制生成的 **Bot Token**

**示例 Token：**
```
123456789:ABCdefGHIjklmnoPQRstuvWXYZ1234567890
```

### 2. 配置环境变量

创建 `.env` 文件：

```env
# Telegram Bot
TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklmnoPQRstuvWXYZ1234567890

# 其他配置
VITE_RPC_URL=https://bsc-dataseed.binance.org
VITE_API_BASE=http://localhost:3000
```

### 3. 安装依赖

```bash
npm install node-telegram-bot-api express-rate-limit
npm install --save-dev @types/node-telegram-bot-api
```

### 4. 启动 Bot

```bash
npm run dev
```

输出应该显示：
```
💬 Telegram Bot 已启动
```

---

## Bot 命令

### 基础命令

| 命令 | 说明 | 示例 |
|------|------|------|
| `/start` | 开始使用 | `/start` |
| `/help` | 获取帮助 | `/help` |
| `/status` | 系统状态 | `/status` |

### 查询命令

| 命令 | 说明 | 示例 |
|------|------|------|
| `/risk <address>` | 查询清算风险 | `/risk 0x1234...` |
| `/strategies <address>` | 查看保护策略 | `/strategies 0x1234...` |
| `/portfolio <address>` | 查看投资组合 | `/portfolio 0x1234...` |

---

## 功能说明

### 1. 风险查询 (`/risk`)

**输入：**
```
/risk 0x1234567890123456789012345678901234567890
```

**输出：**
```
📊 清液风险分析

钱包: 0x1234...7890

💰 资产信息：
- 抵押品总值: $100,000
- 债务总值: $60,000
- LTV: 60.0%

❤️ 健康因子: 2.50
- 状态: ✅ 安全

✅ 您的头寸相对安全
```

### 2. 策略查询 (`/strategies`)

**输入：**
```
/strategies 0x1234567890123456789012345678901234567890
```

**输出：**
```
💡 保护策略推荐

钱包: 0x1234...7890

可用策略：

1. 还款策略
- 描述: 通过还款降低 LTV
- 成本: $500
- 新健康因子: 3.50
- 成功率: 95%
- 节省: $1,000

2. 抵押品增加
- 描述: 增加抵押品提高健康因子
- 成本: $0
- 新健康因子: 4.00
- 成功率: 100%
- 节省: $2,000

🌐 执行策略：
访问 https://liquidationshield.io 在网页版执行
```

### 3. 系统状态 (`/status`)

**输入：**
```
/status
```

**输出：**
```
🟢 系统状态

后端服务：✅ 正常
数据源：✅ 正常
- TheGraph: ✅
- Chainlink: ✅
- RPC: ✅

性能指标：
- API 响应时间: < 500ms
- 数据更新频率: 每 30 秒
- 系统可用性: 99.9%

最后更新：2026-03-17 22:45:30

📊 实时数据：
- 监控钱包数: 1,234
- 今日交易: 567
- 总保护资产: $123,456,789
```

---

## 自定义功能

### 添加新命令

在 `src/telegram-bot.ts` 中添加：

```typescript
// 自定义命令
bot.onText(/\/mycommand\s+(.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const param = match[1];
  
  // 处理逻辑
  const result = await processMyCommand(param);
  
  bot.sendMessage(chatId, result);
});
```

### 添加按钮菜单

```typescript
bot.sendMessage(chatId, '选择操作：', {
  reply_markup: {
    inline_keyboard: [
      [
        { text: '查询风险', callback_data: 'risk' },
        { text: '查看策略', callback_data: 'strategies' },
      ],
      [
        { text: '系统状态', callback_data: 'status' },
      ],
    ],
  },
});

bot.on('callback_query', (query) => {
  const chatId = query.message.chat.id;
  
  if (query.data === 'risk') {
    bot.sendMessage(chatId, '请输入钱包地址：');
  }
});
```

---

## 部署

### ���用 Railway

```bash
# 1. 推送到 GitHub
git push origin main

# 2. 在 Railway 导入项目
# https://railway.app

# 3. 配置环境变量
TELEGRAM_BOT_TOKEN=your_token_here

# 4. 部署
# Railway 自动部署
```

### 使用 Heroku

```bash
# 1. 安装 Heroku CLI
brew install heroku

# 2. 登录
heroku login

# 3. 创建应用
heroku create liquidation-shield-bot

# 4. 设置环境变量
heroku config:set TELEGRAM_BOT_TOKEN=your_token_here

# 5. 部署
git push heroku main
```

---

## 故障排除

### Bot 无响应

**检查清单：**
1. Token 是否正确？
2. 环境变量是否设置？
3. 后端服务是否运行？
4. 网络连接是否正常？

**调试：**
```bash
# 查看日志
npm run dev

# 测试 Bot Token
curl https://api.telegram.org/bot<TOKEN>/getMe
```

### 命令无法识别

**解决方案：**
1. 确保命令格式正确
2. 检查正则表达式
3. 重启 Bot

```bash
# 重启
npm run dev
```

### 数据查询失败

**原因：**
1. 地址格式错误
2. 后端 API 不可用
3. 数据源离线

**解决方案：**
```bash
# 检查后端
curl http://localhost:3000/api/health

# 检查地址格式
# 必须是 0x 开头的 40 位十六进制字符
```

---

## 监控和维护

### 日志记录

```typescript
// 记录所有命令
bot.on('message', (msg) => {
  console.log(`[${new Date().toISOString()}] User: ${msg.from.id}, Command: ${msg.text}`);
});
```

### 性能监控

```typescript
// 记录响应时间
const startTime = Date.now();
const result = await analyzeRisk(address);
const duration = Date.now() - startTime;
console.log(`Risk analysis took ${duration}ms`);
```

### 错误告警

```typescript
// 发送错误通知
bot.on('error', (error) => {
  console.error('Bot error:', error);
  // 发送告警到管理员
  bot.sendMessage(ADMIN_CHAT_ID, `⚠️ Bot 错误: ${error.message}`);
});
```

---

## 安全建议

1. **保护 Token**
   - 不要在代码中硬编码
   - 使用环境变量
   - 定期轮换 Token

2. **输入验证**
   - 验证地址格式
   - 限制查询频率
   - 防止 SQL 注入

3. **速率限制**
   - 每个用户每分钟最多 10 个请求
   - 每个 IP 每小时最多 1000 个请求

4. **日志记录**
   - 记录所有命令
   - 监控异常活动
   - 定期审计日志

---

## 常见问题

**Q: Bot 可以处理多少用户？**
A: 理论上无限制，但建议使用 Redis 缓存以提高性能。

**Q: 如何添加多语言支持？**
A: 使用 `msg.from.language_code` 检测用户语言，返回相应的消息。

**Q: 如何集成支付功能？**
A: 使用 Telegram 的 Payments API 或第三方支付服务。

**Q: Bot 可以发送图片吗？**
A: 可以，使用 `bot.sendPhoto()` 方法。

---

## 支持

- 📧 Email: support@liquidationshield.io
- 💬 Telegram: @LiquidationShield_Support
- 📚 文档: https://docs.liquidationshield.io
