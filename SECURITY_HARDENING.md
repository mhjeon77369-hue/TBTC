# LiquidationShield 安全加强指南

## 1. HTTPS 配置

### Vercel（前端）
Vercel 自动提供 HTTPS，无需配置。

### Railway/自托管（后端）

**使用 Let's Encrypt：**

```bash
# 安装 Certbot
sudo apt-get install certbot python3-certbot-nginx

# 获取证书
sudo certbot certonly --standalone -d your-domain.com

# 配置 Nginx
server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    # 安全头
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-XSS-Protection "1; mode=block" always;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# 自动续期
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer
```

---

## 2. WAF（Web 应用防火墙）

### 使用 Cloudflare

**步骤：**

1. **注册 Cloudflare**
   - https://dash.cloudflare.com

2. **添加域名**
   - 更新 DNS 指向 Cloudflare

3. **启用安全规则**

```
Security → WAF Rules
- Enable OWASP ModSecurity Core Rule Set
- Enable Cloudflare Managed Ruleset
- Enable Rate Limiting Rules
```

4. **配置速率限制**

```
Security → Rate Limiting
- 10 requests per 10 seconds per IP
- Block for 1 hour
```

5. **启用 DDoS 防护**

```
Security → DDoS
- Sensitivity: High
- Challenge: On
```

### 后端速���限制

在 `src/index.ts` 中添加：

```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 分钟
  max: 100, // 限制 100 个请求
  message: 'Too many requests, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);

// 严格限制敏感端点
const strictLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 分钟
  max: 5, // 限制 5 个请求
});

app.post('/api/execute', strictLimiter, (req, res) => {
  // 交易执行端点
});
```

---

## 3. 安全审计

### 代码审计

```bash
# 检查依赖漏洞
npm audit

# 修复漏洞
npm audit fix

# 定期检查
npm audit --audit-level=moderate
```

### 安全扫描工具

**OWASP ZAP（免费）：**

```bash
# 安装
brew install zaproxy

# 运行扫描
zaproxy -cmd -quickurl http://localhost:3000 -quickout report.html
```

**Snyk（推荐）：**

```bash
# 安装
npm install -g snyk

# 认证
snyk auth

# 扫描
snyk test
snyk monitor
```

### 定期审计清单

- [ ] 每周运行 `npm audit`
- [ ] 每月进行 OWASP ZAP 扫描
- [ ] 每季度进行第三方安全审计
- [ ] 及时更新依赖

---

## 4. 异常监控

### 使用 Sentry（错误追踪）

**安装：**

```bash
npm install @sentry/node @sentry/tracing
```

**配置后端：**

```typescript
import * as Sentry from "@sentry/node";
import * as Tracing from "@sentry/tracing";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
  integrations: [
    new Sentry.Integrations.Http({ tracing: true }),
    new Tracing.Express({ app: true }),
  ],
});

app.use(Sentry.Handlers.requestHandler());
app.use(Sentry.Handlers.tracingHandler());

// 路由...

app.use(Sentry.Handlers.errorHandler());
```

**配置前端：**

```typescript
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: process.env.REACT_APP_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
});

export default Sentry.withProfiler(App);
```

### 监控异常交易

在 `src/executor.ts` 中添加：

```typescript
import * as Sentry from "@sentry/node";

export async function executeTransaction(txData: any) {
  try {
    // 交易执行
    const tx = await signer.sendTransaction(txData);
    
    // 记录成功
    Sentry.captureMessage(`Transaction executed: ${tx.hash}`, 'info');
    
    return tx;
  } catch (error) {
    // 记录错误
    Sentry.captureException(error, {
      tags: {
        component: 'executor',
        txData: JSON.stringify(txData),
      },
    });
    
    throw error;
  }
}
```

### 使用 DataDog（高级监控）

**安装：**

```bash
npm install dd-trace
```

**配置：**

```typescript
const tracer = require('dd-trace').init({
  hostname: process.env.DD_AGENT_HOST,
  port: process.env.DD_AGENT_PORT,
  env: process.env.NODE_ENV,
  service: 'liquidation-shield',
});

tracer.use('express', {
  service: 'liquidation-shield-api',
});
```

### 监控指标

**关键指标：**

1. **API 响应时间**
   - 目标：< 500ms
   - 告警：> 1000ms

2. **错误率**
   - 目标：< 0.1%
   - 告警：> 1%

3. **交易失败率**
   - 目标：< 5%
   - 告警：> 10%

4. **异常登录**
   - 同一 IP 多次失败登录
   - 异常地理位置登录

5. **大额交易**
   - 单笔 > $100,000
   - 日累计 > $1,000,000

---

## 5. 安全最佳实践

### 环境变量

```bash
# .env.production
VITE_RPC_URL=https://bsc-dataseed.binance.org
VITE_API_BASE=https://your-domain.com
SENTRY_DSN=https://...
DD_AGENT_HOST=datadog-agent
```

### 密钥管理

```bash
# 使用 AWS Secrets Manager 或 HashiCorp Vault
# 不要在代码中硬编码密钥
```

### 日志记录

```typescript
// 不要记录敏感信息
console.log('User:', user.address); // ✅ 安全
console.log('Private Key:', privateKey); // ❌ 危险
```

### 定期更新

```bash
# 每周检查更新
npm outdated

# 安全更新
npm update
npm audit fix
```

---

## 6. 上线前检查清单

- [ ] HTTPS 已启用
- [ ] SSL 证书有效期 > 30 天
- [ ] Cloudflare WAF 已启用
- [ ] 速率限制已配置
- [ ] Sentry 已集成
- [ ] DataDog 已配置
- [ ] 依赖漏洞已修复（`npm audit fix`）
- [ ] 环境变量已配置
- [ ] 日志记录已审查
- [ ] 错误处理已测试
- [ ] 安全头已配置
- [ ] CORS 已正确配置

---

## 7. 事件响应计划

### 发现漏洞

1. **立即停止受影响服务**
2. **通知用户**
3. **修复漏洞**
4. **进行审计**
5. **恢复服务**
6. **事后分析**

### 联系方式

- 安全团队：security@liquidationshield.io
- 紧急热线：+1-XXX-XXX-XXXX
- Bug Bounty：https://liquidationshield.io/security

---

## 总结

安全是持续的过程，不是一次性的。定期审计、监控和更新是保护用户资产的关键。

**上线前必须完成：**
1. ✅ HTTPS 配置
2. ✅ WAF 启用
3. ✅ 安全审计通过
4. ✅ 监控系统就位

**上线后持续维护：**
- 每周：`npm audit`
- 每月：OWASP 扫描
- 每季度：第三方审计
- 实时：Sentry + DataDog 监控
