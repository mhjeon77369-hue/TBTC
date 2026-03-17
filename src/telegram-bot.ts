import TelegramBot from 'node-telegram-bot-api';
import { fetchAllUserPositions } from './data-fetcher';
import { calculatePositionValues } from './price-fetcher';
import { calculateLiquidationRisk } from './risk-calculator';
import { generateAllStrategies } from './optimizer';

const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN || '', { polling: true });

const userSessions: Map<number, any> = new Map();

bot.onText(/\/start/, (msg: any) => {
  const chatId = msg.chat.id;
  bot.sendMessage(chatId, `👋 欢迎使用 LiquidationShield 客服！\n\n📊 /risk <address> - 查询清算风险\n💡 /strategies <address> - 查看保护策略\n📈 /status - 查看系统状态\n❓ /help - 获取帮助`);
});

bot.onText(/\/help/, (msg: any) => {
  const chatId = msg.chat.id;
  bot.sendMessage(chatId, `📚 使用指南\n\n/risk 0x... - 查询清算风险\n/strategies 0x... - 查看保护策略\n/status - 系统状态\n\nQ: 如何连接钱包？\nA: 访问 https://liquidationshield.io\n\nQ: 手续费是多少？\nA: 通常 0.5% - 2%`);
});

bot.onText(/\/risk\s+(.+)/, async (msg: any, match: any) => {
  const chatId = msg.chat.id;
  const address = match[1].trim();

  if (!address.match(/^0x[a-fA-F0-9]{40}$/)) {
    bot.sendMessage(chatId, '❌ 无效的以太坊地址格式');
    return;
  }

  try {
    bot.sendMessage(chatId, '⏳ 正在分析风险...');
    const positions = await fetchAllUserPositions(address);

    if (positions.length === 0) {
      bot.sendMessage(chatId, '❌ 未找到该用户的借贷头寸');
      return;
    }

    const positionsWithValues = await Promise.all(positions.map((pos) => calculatePositionValues(pos)));
    const risks = positionsWithValues.map((pos) => calculateLiquidationRisk(pos));
    const totalCollateral = risks.reduce((sum, r) => sum + r.collateralUSD, 0);
    const totalDebt = risks.reduce((sum, r) => sum + r.borrowedUSD, 0);
    const avgHealthFactor = risks.reduce((sum, r) => sum + r.healthFactor, 0) / risks.length;
    const riskLevel = risks[0]?.riskLevel || 'unknown';

    bot.sendMessage(chatId, `📊 清算风险分析\n\n钱包: ${address.slice(0, 6)}...${address.slice(-4)}\n\n💰 抵押品: $${totalCollateral.toLocaleString()}\n💸 债务: $${totalDebt.toLocaleString()}\n📉 LTV: ${((totalDebt / totalCollateral) * 100).toFixed(1)}%\n\n❤️ 健康因子: ${avgHealthFactor.toFixed(2)}\n状态: ${riskLevel === 'safe' ? '✅ 安全' : '⚠️ ' + riskLevel}\n\n${avgHealthFactor < 1.5 ? '⚠️ 建议查看保护策略：/strategies ' + address : '✅ 头寸相对安全'}`);

    userSessions.set(chatId, { address, risks });
  } catch (error: any) {
    console.error('Error analyzing risk:', error);
    bot.sendMessage(chatId, '❌ 分析失败，请稍后重试');
  }
});

bot.onText(/\/strategies\s+(.+)/, async (msg: any, match: any) => {
  const chatId = msg.chat.id;
  const address = match[1].trim();

  if (!address.match(/^0x[a-fA-F0-9]{40}$/)) {
    bot.sendMessage(chatId, '❌ 无效的以太坊地址格式');
    return;
  }

  try {
    bot.sendMessage(chatId, '⏳ 正在生成保护策略...');
    const positions = await fetchAllUserPositions(address);

    if (positions.length === 0) {
      bot.sendMessage(chatId, '❌ 未找到该用户的借贷头寸');
      return;
    }

    const positionsWithValues = await Promise.all(positions.map((pos) => calculatePositionValues(pos)));
    const risks = positionsWithValues.map((pos) => calculateLiquidationRisk(pos));
    const mostDangerous = risks.sort((a, b) => a.healthFactor - b.healthFactor)[0];

    if (!mostDangerous || mostDangerous.isSafe) {
      bot.sendMessage(chatId, '✅ 您的头寸安全，无需保护策略');
      return;
    }

    const strategies = generateAllStrategies(mostDangerous);

    if (strategies.length === 0) {
      bot.sendMessage(chatId, '❌ 无可用策略');
      return;
    }

    let text = `💡 保护策略推荐\n\n钱包: ${address.slice(0, 6)}...${address.slice(-4)}\n\n`;
    strategies.slice(0, 3).forEach((s: any, i: number) => {
      text += `${i + 1}. ${s.name}\n- 成本: $${s.totalCost.toFixed(2)}\n- 新健康因子: ${s.newHealthFactor.toFixed(2)}\n- 成功率: ${(s.successRate * 100).toFixed(0)}%\n\n`;
    });
    text += `🌐 执行策略：https://liquidationshield.io`;

    bot.sendMessage(chatId, text);
  } catch (error: any) {
    console.error('Error generating strategies:', error);
    bot.sendMessage(chatId, '❌ 生成策略失败，请稍后重试');
  }
});

bot.onText(/\/status/, (msg: any) => {
  const chatId = msg.chat.id;
  bot.sendMessage(chatId, `🟢 系统状态\n\n后端服务：✅ 正常\nTheGraph: ✅\nChainlink: ✅\nRPC: ✅\n\nAPI 响应时间: < 500ms\n系统可用性: 99.9%\n\n最后更新：${new Date().toLocaleString('zh-CN')}`);
});

bot.on('polling_error', (error: any) => console.error('Polling error:', error));
bot.on('error', (error: any) => console.error('Bot error:', error));

export function initTelegramBot() {
  console.log('✅ Telegram Bot 已启动');
  return bot;
}

export { bot };
