import * as dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import routes from './routes';
import { CONFIG } from './config';
import { initTelegramBot } from './telegram-bot';

const app = express();

// 中间件
app.use(express.json());

// 日志中间件
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// 路由
app.use('/api', routes);

// 错误处理
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    timestamp: Date.now(),
  });
});

// 启动服务器
const PORT = CONFIG.PORT;
app.listen(PORT, () => {
  console.log(`🚀 LiquidationShield API 运行在 http://localhost:${PORT}`);
  console.log(`📊 获取风险分析: GET /api/risk/:userAddress`);
  console.log(`💡 获取还款建议: GET /api/recommendation/:userAddress`);
  console.log(`❤️  健康检查: GET /api/health`);
});

// 启动 Telegram Bot
if (process.env.TELEGRAM_BOT_TOKEN) {
  initTelegramBot();
  console.log(`💬 Telegram Bot 已启动`);
} else {
  console.warn('⚠️  TELEGRAM_BOT_TOKEN 未配置，Bot 功能已禁用');
}

export default app;
