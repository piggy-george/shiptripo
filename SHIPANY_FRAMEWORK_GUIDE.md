# ShipAny 框架完全指南

## 📚 目录

- [框架概述](#框架概述)
- [技术架构](#技术架构)
- [核心功能模块](#核心功能模块)
- [落地页系统](#落地页系统)
- [业务流程详解](#业务流程详解)
- [开发指南](#开发指南)
- [部署方案](#部署方案)
- [最佳实践](#最佳实践)
- [常见问题](#常见问题)

## 框架概述

ShipAny 是一个专为快速构建 AI SaaS 产品而设计的 Next.js 全栈模板框架。它的核心理念是让开发者能够在几小时内，而不是几天或几周内，启动一个功能完整的 AI 驱动的 SaaS 应用。

### 核心特性

- **🚀 快速启动**: 预集成认证、支付、数据库等核心功能
- **🌍 国际化支持**: 内置多语言路由和内容管理系统
- **💳 支付集成**: Stripe 支付，支持订阅和一次性付费
- **🤖 AI 就绪**: 预集成多个 AI SDK（OpenAI、Kling、Replicate 等）
- **📊 积分系统**: 灵活的使用量计费和积分管理
- **🎨 模块化设计**: JSON 驱动的页面配置系统

## 技术架构

### 技术栈

```
前端层:
├── Next.js 14.2.9 (App Router)
├── React 18
├── TypeScript 5
├── Tailwind CSS 3.4
├── Shadcn/UI (基于 Radix UI)
└── Framer Motion

后端层:
├── Next.js API Routes
├── NextAuth.js v5 (认证)
├── Supabase (数据库)
└── Stripe (支付)

AI 集成:
├── OpenAI SDK
├── Kling SDK (视频生成)
├── Replicate SDK
└── OpenRouter SDK

部署支持:
├── Vercel
├── Cloudflare Pages
└── Docker (standalone 模式)
```

### 项目结构

```
shipany-template-one/
├── app/                    # Next.js App Router 页面
│   ├── [locale]/          # 国际化路由
│   ├── api/               # API 路由
│   └── (legal)/           # 法律页面（隐私政策等）
├── components/            # React 组件
│   ├── blocks/           # 页面区块组件
│   ├── ui/               # UI 基础组件
│   └── console/          # 控制台组件
├── services/             # 业务逻辑层
├── models/               # 数据模型层
├── lib/                  # 工具函数
├── hooks/                # React Hooks
├── i18n/                 # 国际化配置
├── types/                # TypeScript 类型定义
└── aisdk/                # AI SDK 集成
```

## 核心功能模块

### 1. 认证系统

基于 NextAuth.js v5 构建的灵活认证系统：

```typescript
// 支持的认证方式
- Google OAuth (包括 One Tap)
- GitHub OAuth
- API Key 认证（用于编程访问）

// 认证流程
OAuth Provider → NextAuth → JWT Callback → 
saveUser() → insertUser() → increaseCredits() → Session
```

**特点：**
- 自动创建用户记录
- 新用户赠送 10 积分
- 支持多种登录方式
- Session 和 API Key 双重认证

### 2. 数据库设计

使用 Supabase PostgreSQL，核心数据表：

```sql
users            # 用户表
├── uuid         # 唯一标识
├── email        # 邮箱
├── signin_type  # 登录类型
└── signin_provider # 登录提供商

orders           # 订单表
├── order_no     # 订单号
├── amount       # 金额
├── credits      # 积分数
└── status       # 状态

credits          # 积分流水表
├── trans_no     # 交易号
├── trans_type   # 交易类型
├── credits      # 积分数（正负）
└── expired_at   # 过期时间

apikeys          # API密钥表
├── api_key      # 密钥
├── user_uuid    # 用户ID
└── status       # 状态

posts            # 文章表
├── slug         # URL别名
├── locale       # 语言
└── status       # 状态
```

### 3. 积分系统

灵活的使用量管理和计费系统：

```typescript
// 积分类型
enum CreditType {
  NEW_USER = 'new_user',      // 新用户赠送
  ORDER_PAY = 'order_pay',    // 付费购买
  SYSTEM_ADD = 'system_add',  // 系统赠送
  PING = 'ping'               // API 调用消耗
}

// 积分特性
- 每笔积分有独立过期时间
- 按过期时间顺序消耗（FIFO）
- 支持负积分记录（扣减）
- 完整的流水追踪
```

### 4. 支付集成

完整的 Stripe 支付流程：

```typescript
// 支付流程
用户选择套餐 → 创建订单 → Stripe Checkout → 
支付成功 → Webhook 回调 → 更新订单 → 增加积分

// 支持的支付方式
- 信用卡
- 微信支付（中国）
- 支付宝（中国）

// 套餐类型
- 一次性付费
- 月度订阅
- 年度订阅
```

## 落地页系统

### JSON 配置驱动

落地页通过 JSON 文件配置，实现内容与代码分离：

```json
{
  "hero": {
    "title": "几小时内快速构建 AI 创业项目",
    "highlight_text": "Ship Any",
    "description": "NextJS 模板快速启动",
    "buttons": [{
      "title": "立即开始",
      "url": "/#pricing"
    }]
  },
  "feature": {
    "title": "核心功能",
    "items": [...]
  }
}
```

### 区块组件系统

12 种预定义页面区块：

1. **Header** - 导航栏
2. **Hero** - 主视觉区
3. **Branding** - 品牌展示
4. **Feature** - 功能特性
5. **Pricing** - 定价方案
6. **Showcase** - 案例展示
7. **Stats** - 数据统计
8. **Testimonial** - 客户评价
9. **FAQ** - 常见问题
10. **CTA** - 行动号召
11. **Footer** - 页脚
12. **Blog** - 博客列表

### 类型安全架构

```typescript
// 完整的类型链
JSON Config → TypeScript Types → React Props → Component

// 示例：Hero 区块类型
interface Hero {
  title?: string;
  highlight_text?: string;
  description?: string;
  buttons?: Button[];
  disabled?: boolean;
}
```

## 业务流程详解

### 用户生命周期

```mermaid
graph LR
    A[访客] --> B[注册/登录]
    B --> C[获得新手积分]
    C --> D[使用服务]
    D --> E{积分充足?}
    E -->|是| D
    E -->|否| F[购买套餐]
    F --> G[增加积分]
    G --> D
```

### API 调用流程

```typescript
// 1. 认证检查
const auth = await checkAuth(request);

// 2. 积分检查
const hasCredits = await checkUserCredits(auth.userId);

// 3. 执行业务逻辑
if (hasCredits) {
  const result = await processRequest();
  
  // 4. 扣减积分
  await deductCredits(auth.userId, 1);
  
  return result;
}
```

## 开发指南

### 环境配置

```bash
# 1. 复制环境变量
cp .env.example .env.local

# 2. 配置必要的环境变量
NEXT_PUBLIC_WEB_URL=            # 网站地址
SUPABASE_URL=                   # Supabase 项目 URL
SUPABASE_ANON_KEY=              # Supabase 匿名密钥
STRIPE_SECRET_KEY=              # Stripe 密钥
NEXT_PUBLIC_AUTH_GOOGLE_ID=     # Google OAuth ID
```

### 本地开发

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev

# 构建生产版本
pnpm build

# 运行生产服务器
pnpm start
```

### 添加新功能

1. **添加新的 API 端点**
```typescript
// app/api/your-endpoint/route.ts
export async function POST(req: Request) {
  // 认证检查
  const user = await getUserUuid();
  if (!user) return respErr("Unauthorized");
  
  // 积分检查
  const credits = await getUserCredits(user);
  if (credits.amount <= 0) return respErr("Insufficient credits");
  
  // 业务逻辑
  // ...
  
  // 扣减积分
  await insertCredit({
    user_uuid: user,
    credits: -1,
    trans_type: "api_call"
  });
  
  return respData(result);
}
```

2. **添加新的页面区块**
```typescript
// 1. 定义类型
interface MyBlock {
  title: string;
  items: Item[];
}

// 2. 创建组件
export function MyBlock({ data }: { data: MyBlock }) {
  return <div>{/* 实现 */}</div>
}

// 3. 在页面中使用
{page.myBlock && <MyBlock data={page.myBlock} />}
```

## 部署方案

### Vercel 部署

```bash
# 使用 Vercel CLI
vercel

# 或通过 GitHub 集成自动部署
```

### Cloudflare Pages 部署

```bash
# 1. 配置 wrangler.toml
cp wrangler.toml.example wrangler.toml

# 2. 构建
npm run cf:build

# 3. 部署
npm run cf:deploy
```

### Docker 部署

```dockerfile
# 使用 standalone 输出
FROM node:18-alpine
COPY .next/standalone ./
COPY .next/static ./.next/static
CMD ["node", "server.js"]
```

## 最佳实践

### 1. 性能优化

- **图片优化**: 使用 Next.js Image 组件
- **代码分割**: 使用动态导入
- **缓存策略**: 合理使用 ISR 和 SSG
- **数据库查询**: 添加必要的索引

### 2. 安全建议

- **环境变量**: 敏感信息不要提交到代码库
- **API 限流**: 实现请求频率限制
- **输入验证**: 使用 Zod 进行数据验证
- **CORS 配置**: 正确配置跨域策略

### 3. 代码规范

- **类型安全**: 充分利用 TypeScript
- **组件复用**: 提取通用组件
- **错误处理**: 统一的错误响应格式
- **日志记录**: 关键操作添加日志

### 4. 扩展建议

- **监控集成**: 添加 Sentry 或 LogRocket
- **分析工具**: 集成 Google Analytics 或 Plausible
- **A/B 测试**: 使用 Feature Flags
- **CDN 加速**: 静态资源使用 CDN

## 常见问题

### Q: 如何修改主题颜色？

编辑 `app/theme.css` 文件中的 CSS 变量：

```css
:root {
  --primary: 24.6 95% 53.1%;  /* 修改主色调 */
}
```

### Q: 如何添加新的支付方式？

在 Stripe Dashboard 中配置，代码会自动支持。

### Q: 如何自定义积分规则？

修改 `services/credit.ts` 中的相关逻辑。

### Q: 如何添加新的 AI 模型？

1. 在 `aisdk/` 目录添加新的 provider
2. 实现标准的模型接口
3. 在 API 路由中调用

### Q: 如何优化数据库性能？

1. 添加适当的索引
2. 使用连接池
3. 实现查询缓存
4. 考虑读写分离

## 总结

ShipAny 是一个设计精良的 SaaS 启动模板，它通过预集成常用功能和灵活的架构设计，大大加速了 AI SaaS 产品的开发进程。掌握这个框架的关键在于理解其模块化设计理念和数据流转机制。

通过合理使用和扩展 ShipAny，你可以快速构建出功能完整、性能优良的 AI SaaS 产品。