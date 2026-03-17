import express from 'express';
import { monitorUserRisk } from './core';

const app = express();
app.use(express.json());

/**
 * API: 获取用户风险分析
 * GET /api/risk/:userAddress
 */
app.get('/api/risk/:userAddress', async (req, res) => {
  try {
    const { userAddress } = req.params;

    // 验证地址格式
    if (!userAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      return res.status(400).json({ error: 'Invalid Ethereum address' });
    }

    // 执行风险分析
    await monitorUserRisk(userAddress);

    res.json({
      status: 'success',
      message: 'Risk analysis completed',
      userAddress,
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * 健康检查
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
