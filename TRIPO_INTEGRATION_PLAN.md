# ShipAny 框架集成 Tripo 3D 功能实现方案

## 📋 项目概述

本方案详细描述了如何在 ShipAny SaaS 框架中集成 Tripo AI 3D 模型生成功能，包括页面设计、API 集成、积分系统对接和用户体验优化等各个方面。

## 🎯 核心目标

1. **无缝集成**：在不破坏 ShipAny 现有架构的前提下，优雅地集成 Tripo 功能
2. **用户体验**：提供简洁直观的 3D 模型生成界面
3. **商业闭环**：通过积分系统实现功能的商业化
4. **技术规范**：严格遵循 ShipAny 框架的开发规范

## 🏗 系统架构

### 1. 功能入口设计

#### 1.1 页头导航集成

在现有的页头导航中添加 Tripo 3D 入口：

```json
// i18n/pages/landing/zh.json
{
  "header": {
    "nav": {
      "items": [
        // ... 现有导航项
        {
          "title": "3D 生成",
          "url": "/tripo",
          "icon": "BiCube",
          "highlight": true
        }
      ]
    }
  }
}
```

#### 1.2 路由结构

```
/[locale]/tripo/                 # Tripo 主页面
/[locale]/tripo/generate         # 生成页面
/[locale]/tripo/history          # 历史记录
/[locale]/tripo/gallery          # 作品展示
```

### 2. 页面架构设计

#### 2.1 文件结构

```
app/
├── [locale]/
│   └── (default)/
│       └── tripo/
│           ├── layout.tsx       # Tripo 功能布局
│           ├── page.tsx         # Tripo 主页
│           ├── generate/
│           │   └── page.tsx     # 生成页面
│           ├── history/
│           │   └── page.tsx     # 历史记录页
│           └── gallery/
│               └── page.tsx     # 作品展示页
```

#### 2.2 组件结构

```
components/
└── tripo/
    ├── generate/
    │   ├── text-to-3d.tsx      # 文本生成3D
    │   ├── image-to-3d.tsx     # 图片生成3D
    │   ├── model-preview.tsx    # 模型预览
    │   └── task-progress.tsx    # 任务进度
    ├── gallery/
    │   ├── model-card.tsx       # 模型卡片
    │   └── model-viewer.tsx     # 模型查看器
    └── common/
        ├── credit-display.tsx   # 积分显示
        └── export-options.tsx   # 导出选项
```

### 3. API 集成架构

#### 3.1 服务层设计

```typescript
// services/tripo.ts
export interface TripoService {
  // 创建生成任务
  createTask(params: CreateTaskParams): Promise<Task>;
  
  // 查询任务状态
  getTaskStatus(taskId: string): Promise<TaskStatus>;
  
  // 获取用户余额
  getBalance(): Promise<Balance>;
  
  // 下载模型
  downloadModel(taskId: string): Promise<ModelFiles>;
}
```

#### 3.2 API 路由设计

```
app/api/tripo/
├── task/
│   ├── route.ts              # POST 创建任务
│   └── [taskId]/
│       └── route.ts          # GET 查询状态
├── balance/
│   └── route.ts              # GET 查询余额
└── download/
    └── [taskId]/
        └── route.ts          # GET 下载模型
```

### 4. 数据模型设计

#### 4.1 数据库表扩展

```sql
-- Tripo 任务记录表
CREATE TABLE tripo_tasks (
    id SERIAL PRIMARY KEY,
    task_id VARCHAR(255) UNIQUE NOT NULL,
    user_uuid VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL,
    prompt TEXT,
    input_file_url TEXT,
    status VARCHAR(50) NOT NULL,
    progress INT DEFAULT 0,
    output_model_url TEXT,
    credits_used INT,
    created_at timestamptz,
    completed_at timestamptz,
    error_message TEXT,
    metadata JSONB
);

-- Tripo 模型库表
CREATE TABLE tripo_models (
    id SERIAL PRIMARY KEY,
    model_id VARCHAR(255) UNIQUE NOT NULL,
    user_uuid VARCHAR(255) NOT NULL,
    task_id VARCHAR(255) NOT NULL,
    title VARCHAR(255),
    description TEXT,
    thumbnail_url TEXT,
    model_url TEXT,
    is_public BOOLEAN DEFAULT false,
    likes INT DEFAULT 0,
    views INT DEFAULT 0,
    created_at timestamptz,
    tags TEXT[]
);
```

#### 4.2 TypeScript 类型定义

```typescript
// types/tripo.d.ts
export interface TripoTask {
  task_id: string;
  type: 'text_to_model' | 'image_to_model' | 'multiview_to_model';
  status: 'queued' | 'running' | 'success' | 'failed' | 'cancelled';
  progress: number;
  prompt?: string;
  input_file?: FileInput;
  output?: ModelOutput;
  credits_used: number;
  created_at: string;
  completed_at?: string;
  error?: string;
}

export interface ModelOutput {
  glb_url: string;
  fbx_url?: string;
  usdz_url?: string;
  thumbnail_url: string;
  face_count: number;
  texture_count: number;
}
```

## 💰 积分系统集成

### 1. 积分消耗规则

基于 Tripo API 的使用成本，制定如下积分规则：

| 功能类型 | 积分消耗 | 说明 |
|---------|---------|------|
| 文本生成3D（标准） | 50 积分 | face_limit: 10000 |
| 文本生成3D（精细） | 100 积分 | face_limit: 30000 |
| 图片生成3D | 80 积分 | 单张图片 |
| 多视图生成3D | 120 积分 | 4张视图 |
| 模型精细化 | 30 积分 | 优化现有模型 |
| 纹理生成 | 20 积分 | 为无纹理模型生成纹理 |

### 2. 积分扣减流程

```typescript
// API 路由中的积分检查和扣减
async function createTripoTask(request: Request) {
  // 1. 用户认证
  const userId = await getUserUuid();
  if (!userId) return respErr("未登录");
  
  // 2. 检查积分余额
  const credits = await getUserCredits(userId);
  const requiredCredits = getRequiredCredits(taskType);
  
  if (credits.amount < requiredCredits) {
    return respErr("积分不足", {
      required: requiredCredits,
      current: credits.amount
    });
  }
  
  // 3. 创建任务
  const task = await tripoService.createTask(params);
  
  // 4. 扣减积分
  await insertCredit({
    user_uuid: userId,
    trans_type: 'tripo_generate',
    credits: -requiredCredits,
    trans_no: task.task_id
  });
  
  // 5. 记录任务
  await saveTripoTask({
    task_id: task.task_id,
    user_uuid: userId,
    credits_used: requiredCredits,
    ...taskData
  });
  
  return respData(task);
}
```

## 🎨 UI/UX 设计

### 1. 生成页面设计

#### 1.1 页面布局

```tsx
<div className="container max-w-6xl mx-auto py-8">
  {/* 顶部信息栏 */}
  <div className="flex justify-between items-center mb-6">
    <h1 className="text-3xl font-bold">3D 模型生成</h1>
    <CreditDisplay credits={userCredits} />
  </div>
  
  {/* 生成方式选择 */}
  <Tabs defaultValue="text" className="w-full">
    <TabsList className="grid w-full grid-cols-3">
      <TabsTrigger value="text">文本生成</TabsTrigger>
      <TabsTrigger value="image">图片生成</TabsTrigger>
      <TabsTrigger value="multiview">多视图生成</TabsTrigger>
    </TabsList>
    
    {/* 各种生成方式的内容 */}
    <TabsContent value="text">
      <TextTo3D onSubmit={handleTextGenerate} />
    </TabsContent>
    {/* ... */}
  </Tabs>
  
  {/* 任务列表 */}
  <div className="mt-8">
    <h2 className="text-xl font-semibold mb-4">生成任务</h2>
    <TaskList tasks={activeTasks} />
  </div>
</div>
```

#### 1.2 文本生成组件

```tsx
function TextTo3D({ onSubmit }: TextTo3DProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>文本描述生成3D模型</CardTitle>
        <CardDescription>
          输入详细的文字描述，AI将为您生成对应的3D模型
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            {/* 提示词输入 */}
            <div>
              <Label>模型描述</Label>
              <Textarea 
                placeholder="例如：一只可爱的卡通猫咪，蓝色的毛发..."
                maxLength={1024}
              />
              <p className="text-sm text-muted-foreground mt-1">
                最多1024个字符
              </p>
            </div>
            
            {/* 高级选项 */}
            <Accordion type="single" collapsible>
              <AccordionItem value="advanced">
                <AccordionTrigger>高级选项</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4">
                    {/* 模型质量 */}
                    <div>
                      <Label>模型质量</Label>
                      <RadioGroup defaultValue="standard">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="standard" />
                          <Label>标准 (50积分)</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="detailed" />
                          <Label>精细 (100积分)</Label>
                        </div>
                      </RadioGroup>
                    </div>
                    
                    {/* 风格选择 */}
                    <div>
                      <Label>风格预设</Label>
                      <Select>
                        <SelectTrigger>
                          <SelectValue placeholder="选择风格" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="default">默认</SelectItem>
                          <SelectItem value="cartoon">卡通</SelectItem>
                          <SelectItem value="realistic">写实</SelectItem>
                          <SelectItem value="clay">粘土</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
          
          {/* 提交按钮 */}
          <div className="flex justify-end mt-6">
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  生成中...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  开始生成
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
```

### 2. 任务进度显示

```tsx
function TaskProgress({ task }: { task: TripoTask }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {/* 缩略图或占位图 */}
            <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center">
              {task.status === 'success' && task.output?.thumbnail_url ? (
                <img src={task.output.thumbnail_url} alt="3D模型" />
              ) : (
                <Cube className="h-8 w-8 text-muted-foreground" />
              )}
            </div>
            
            {/* 任务信息 */}
            <div>
              <p className="font-medium">{task.prompt || '3D模型'}</p>
              <p className="text-sm text-muted-foreground">
                {getTaskStatusText(task.status)}
              </p>
            </div>
          </div>
          
          {/* 进度或操作 */}
          <div>
            {task.status === 'running' && (
              <div className="flex items-center space-x-2">
                <Progress value={task.progress} className="w-24" />
                <span className="text-sm">{task.progress}%</span>
              </div>
            )}
            
            {task.status === 'success' && (
              <div className="flex space-x-2">
                <Button size="sm" variant="outline">
                  <Eye className="h-4 w-4" />
                  预览
                </Button>
                <Button size="sm">
                  <Download className="h-4 w-4" />
                  下载
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
```

### 3. 3D 模型预览

使用 Three.js 或 model-viewer 实现模型预览：

```tsx
function ModelViewer({ modelUrl }: { modelUrl: string }) {
  return (
    <div className="relative w-full h-[500px] bg-muted rounded-lg overflow-hidden">
      <model-viewer
        src={modelUrl}
        alt="3D模型"
        auto-rotate
        camera-controls
        shadow-intensity="1"
        className="w-full h-full"
      >
        <div className="absolute bottom-4 left-4 space-x-2">
          <Button size="sm" variant="secondary">
            <RotateCw className="h-4 w-4 mr-1" />
            重置视角
          </Button>
          <Button size="sm" variant="secondary">
            <Maximize2 className="h-4 w-4 mr-1" />
            全屏
          </Button>
        </div>
      </model-viewer>
    </div>
  );
}
```

## 🔧 技术实现细节

### 1. Tripo SDK 封装

```typescript
// aisdk/tripo/index.ts
export class TripoProvider {
  private apiKey: string;
  private baseUrl = 'https://api.tripo3d.ai/v2/openapi';
  
  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }
  
  async createTask(params: CreateTaskParams): Promise<TripoTask> {
    const response = await fetch(`${this.baseUrl}/task`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(params)
    });
    
    if (!response.ok) {
      throw new TripoError(await response.json());
    }
    
    return response.json();
  }
  
  async getTaskStatus(taskId: string): Promise<TaskStatus> {
    const response = await fetch(`${this.baseUrl}/task/${taskId}`, {
      headers: {
        'Authorization': `Bearer ${this.apiKey}`
      }
    });
    
    return response.json();
  }
  
  // 任务轮询管理
  async waitForCompletion(
    taskId: string, 
    onProgress?: (progress: number) => void
  ): Promise<TripoTask> {
    const maxAttempts = 120; // 最多等待10分钟
    let attempts = 0;
    
    while (attempts < maxAttempts) {
      const status = await this.getTaskStatus(taskId);
      
      if (onProgress && status.data.progress) {
        onProgress(status.data.progress);
      }
      
      if (status.data.status === 'success') {
        return status.data;
      }
      
      if (status.data.status === 'failed') {
        throw new Error(status.data.error || '任务失败');
      }
      
      await new Promise(resolve => setTimeout(resolve, 5000)); // 5秒轮询
      attempts++;
    }
    
    throw new Error('任务超时');
  }
}
```

### 2. 文件上传处理

```typescript
// services/tripo-upload.ts
export async function uploadImageForTripo(file: File): Promise<FileToken> {
  // 1. 获取上传令牌
  const tokenResponse = await fetch('/api/tripo/upload/token', {
    method: 'POST'
  });
  
  const { uploadUrl, fileToken } = await tokenResponse.json();
  
  // 2. 上传文件
  const formData = new FormData();
  formData.append('file', file);
  
  await fetch(uploadUrl, {
    method: 'PUT',
    body: file
  });
  
  return fileToken;
}
```

### 3. 实时进度更新

使用 Server-Sent Events 或 WebSocket 实现实时进度：

```typescript
// app/api/tripo/task/[taskId]/progress/route.ts
export async function GET(
  request: Request,
  { params }: { params: { taskId: string } }
) {
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      
      // 轮询任务状态
      const pollTask = async () => {
        try {
          const task = await tripoService.getTaskStatus(params.taskId);
          
          // 发送进度更新
          const data = `data: ${JSON.stringify({
            progress: task.progress,
            status: task.status
          })}\n\n`;
          
          controller.enqueue(encoder.encode(data));
          
          // 任务完成或失败时关闭流
          if (['success', 'failed', 'cancelled'].includes(task.status)) {
            controller.close();
            return;
          }
          
          // 继续轮询
          setTimeout(pollTask, 5000);
        } catch (error) {
          controller.error(error);
        }
      };
      
      await pollTask();
    }
  });
  
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    }
  });
}
```

### 4. 模型缓存策略

```typescript
// lib/tripo-cache.ts
export class TripoModelCache {
  private cacheDir = '/tmp/tripo-models';
  
  async getCachedModel(taskId: string): Promise<string | null> {
    const cachePath = path.join(this.cacheDir, `${taskId}.glb`);
    
    if (await fs.exists(cachePath)) {
      // 检查缓存是否过期（7天）
      const stats = await fs.stat(cachePath);
      const age = Date.now() - stats.mtimeMs;
      
      if (age < 7 * 24 * 60 * 60 * 1000) {
        return cachePath;
      }
    }
    
    return null;
  }
  
  async cacheModel(taskId: string, modelUrl: string): Promise<string> {
    const cachePath = path.join(this.cacheDir, `${taskId}.glb`);
    
    // 下载模型到缓存
    const response = await fetch(modelUrl);
    const buffer = await response.arrayBuffer();
    
    await fs.writeFile(cachePath, Buffer.from(buffer));
    
    return cachePath;
  }
}
```

## 🚀 部署和运维

### 1. 环境变量配置

```bash
# .env.local
TRIPO_API_KEY=your_tripo_api_key
TRIPO_API_BASE_URL=https://api.tripo3d.ai/v2/openapi
TRIPO_MAX_FILE_SIZE=20971520  # 20MB
TRIPO_TASK_TIMEOUT=600000      # 10分钟
```

### 2. 性能优化

1. **API 调用优化**
   - 使用连接池复用 HTTP 连接
   - 实现请求重试机制
   - 添加请求缓存

2. **文件处理优化**
   - 使用 CDN 加速模型文件传输
   - 实现断点续传
   - 压缩传输数据

3. **数据库优化**
   - 为 `tripo_tasks` 表添加索引
   - 定期清理过期任务
   - 使用分页查询

### 3. 监控和日志

```typescript
// lib/tripo-logger.ts
export function logTripoEvent(event: TripoEvent) {
  console.log('[Tripo]', {
    timestamp: new Date().toISOString(),
    userId: event.userId,
    action: event.action,
    taskId: event.taskId,
    credits: event.credits,
    success: event.success,
    error: event.error
  });
  
  // 发送到监控服务
  if (process.env.MONITORING_ENABLED) {
    sendToMonitoring('tripo.event', event);
  }
}
```

## 📊 数据分析

### 1. 使用统计

- 每日/每周/每月生成量
- 最受欢迎的生成类型
- 平均任务完成时间
- 失败率分析

### 2. 用户行为分析

- 用户留存率
- 功能使用路径
- 积分消耗模式
- 转化率优化

## 🔒 安全考虑

### 1. API 密钥保护

- 服务端存储和使用 API 密钥
- 不在客户端暴露密钥
- 定期轮换密钥

### 2. 内容审核

- 对用户输入进行敏感词过滤
- 实现内容举报机制
- 人工审核高风险内容

### 3. 访问控制

- 基于用户角色的权限控制
- API 调用频率限制
- IP 白名单（可选）

## 📝 总结

本方案提供了一个完整的 Tripo 3D 功能集成方案，涵盖了从架构设计到具体实现的各个方面。通过严格遵循 ShipAny 框架规范，确保了功能的无缝集成和良好的用户体验。

### 关键特性：

1. ✅ 完全符合 ShipAny 框架规范
2. ✅ 完整的积分系统集成
3. ✅ 优秀的用户体验设计
4. ✅ 可扩展的架构设计
5. ✅ 完善的错误处理和监控

### 实施步骤：

1. **第一阶段**：基础功能实现
   - 页面路由和基础 UI
   - API 集成和积分扣减
   - 文本生成 3D 功能

2. **第二阶段**：功能完善
   - 图片和多视图生成
   - 模型预览和下载
   - 历史记录功能

3. **第三阶段**：优化提升
   - 性能优化
   - 用户体验优化
   - 数据分析集成

通过分阶段实施，可以快速上线核心功能，并逐步完善整个系统。