# LiquidationShield 单元测试指南

## 什么是单元测试？

单元测试是**自动检查代码是否按预期工作**的方式。

**例子：**
```javascript
// 代码
function add(a, b) { return a + b; }

// 测试
test('1 + 2 = 3', () => {
  expect(add(1, 2)).toBe(3);
});
```

如果代码改动导致结果变成 4，测试会**立即失败**，提醒你有 Bug。

---

## 项目中的测试

### 后端测试（Jest）

**测试内容：**
- ✅ 风险计算（健康因子、LTV、风险等级）
- ✅ 优化策略生成
- ✅ 还款建议
- ✅ 边界情况（零债务、极端 LTV、无效地址）

**运行测试：**

```bash
cd /Users/mac13/.openclaw/workspace/projects/liquidation-aggregator

# 运行所有测试
npm test

# 监听模式（代码改动自动重新运行）
npm run test:watch

# 生成覆盖率报告
npm run test:coverage
```

**输出示例：**
```
PASS  src/__tests__/core.test.ts
  风险计算模块
    ✓ 健康因子计算正确 (5ms)
    ✓ 风险等级判断正确 (2ms)
    ✓ LTV 计算正确 (3ms)
    ✓ 还款建议金额合理 (4ms)
    ✓ 还款后健康因子改善 (3ms)
  优化策略模块
    ✓ 生成策略数量合理 (6ms)
    ✓ 每个策略都有必要字段 (4ms)
    ✓ 推荐策略是最优的 (5ms)
    ✓ 策略成功率在 0-1 之间 (3ms)
    ✓ 策略成本非负 (2ms)
  边界情况测试
    ✓ 零债务处理 (2ms)
    ✓ 极端 LTV 处理 (2ms)
    ✓ 无效地址拒绝 (1ms)

Test Suites: 1 passed, 1 total
Tests:       13 passed, 13 total
```

---

### 前端测试（Vitest）

**测试内容：**
- ✅ 组件渲染
- ✅ 用户交互（输入、点击）
- ✅ API 调用
- ✅ 错误处理
- ✅ 风险等级颜色显示

**运行测试：**

```bash
cd /Users/mac13/.openclaw/workspace/projects/liquidation-aggregator/frontend

# 运行所有测试
npm test

# UI 模式（可视化测试界面）
npm run test:ui

# 生成覆盖率报告
npm run test:coverage
```

**输出示例：**
```
✓ src/__tests__/App.test.tsx (12)
  ✓ LiquidationShield 前端 (12)
    ✓ 初始化渲染正确
    ✓ 钱包连接按钮存在
    ✓ 分析按钮初始禁用
    ✓ 输入地址后分析按钮启用
    ✓ 分析风险成功
    ✓ 无效地址显示错误
    ✓ API 错误处理
    ✓ 策略标签页切换
    ✓ 风险等级颜色正确
    ✓ 空状态显示正确
    ✓ 加载状态显示

Test Files  1 passed (1)
     Tests  12 passed (12)
```

---

## 覆盖率报告

覆盖率表示**代码中有多少百分比被测试覆盖**。

```bash
npm run test:coverage
```

**输出：**
```
File                    | % Stmts | % Branch | % Funcs | % Lines |
--------------------|---------|----------|---------|---------|
All files           |   85.2  |   78.5   |   82.1  |   84.9  |
 src/risk-calculator.ts |   92.0  |   88.0   |   90.0  |   91.5  |
 src/optimizer.ts       |   78.5  |   72.0   |   75.0  |   77.8  |
```

**目标：** 70% 以上（项目已配置）

---

## 常见测试场景

### 1. 测试 API 调用

```javascript
test('分析风险成功', async () => {
  const mockData = { data: { healthFactor: 2.5 } };
  mockedAxios.get.mockResolvedValueOnce(mockData);

  // 调用 API
  const result = await analyzeRisk('0x...');

  // 验证结果
  expect(result.healthFactor).toBe(2.5);
});
```

### 2. 测试用户交互

```javascript
test('点击按钮触发分析', async () => {
  render(<App />);
  const btn = screen.getByRole('button', { name: /Analyze/i });
  
  await userEvent.click(btn);
  
  expect(screen.getByText('Loading...')).toBeInTheDocument();
});
```

### 3. 测试错误处理

```javascript
test('API 失败显示错误', async () => {
  mockedAxios.get.mockRejectedValueOnce(new Error('Network error'));
  
  const result = await analyzeRisk('0x...');
  
  expect(result.error).toBe('Network error');
});
```

---

## 添加新测试

### 步骤 1：创建测试文件

```bash
# 后端
touch src/__tests__/my-feature.test.ts

# 前端
touch frontend/src/__tests__/MyComponent.test.tsx
```

### 步骤 2：编写测试

```typescript
describe('我的功能', () => {
  test('应该返回正确结果', () => {
    const result = myFunction(input);
    expect(result).toBe(expected);
  });
});
```

### 步骤 3：运行测试

```bash
npm test
```

---

## 最佳实践

1. **一个测试只测一个功能**
   ```javascript
   // ✅ 好
   test('健康因子计算正确', () => {
     expect(calculateHealthFactor(1000, 500)).toBe(2);
   });

   // ❌ 不好
   test('所有计算都正确', () => {
     expect(calculateHealthFactor(...)).toBe(...);
     expect(calculateLTV(...)).toBe(...);
     expect(calculateRisk(...)).toBe(...);
   });
   ```

2. **使用有意义的测试名称**
   ```javascript
   // ✅ 好
   test('当债务为零时，健康因子应为 Infinity', () => {});

   // ❌ 不好
   test('test 1', () => {});
   ```

3. **测试边界情况**
   ```javascript
   test('零债务处理', () => {});
   test('极端 LTV 处理', () => {});
   test('无效地址拒绝', () => {});
   ```

4. **模拟外部依赖**
   ```javascript
   jest.mock('axios');
   mockedAxios.get.mockResolvedValueOnce(mockData);
   ```

---

## 持续集成（CI）

在 GitHub Actions 中自动运行测试：

```yaml
# .github/workflows/test.yml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm install
      - run: npm test
      - run: npm run test:coverage
```

---

## 故障排除

### 测试超时
```bash
# 增加超时时间
npm test -- --testTimeout=20000
```

### Mock 不生效
```javascript
// 确保在导入之前 mock
jest.mock('axios');
import axios from 'axios';
```

### 找不到模块
```bash
# 清理缓存
npm test -- --clearCache
```

---

## 总结

- **单元测试** = 自动检查代码是否正确
- **后端**：13 个测试（风险计算、策略生成、边界情况）
- **前端**：12 个测试（渲染、交互、API、错误处理）
- **覆盖率**：目标 70%+
- **运行**：`npm test` 或 `npm run test:watch`

**好处：**
- 🛡️ 防止 Bug
- 🚀 快速重构
- 📊 代码质量可视化
- 🔄 自动化验证

**现在就试试：**
```bash
npm test
```

✅ 所有测试通过 = 代码质量有保障！
