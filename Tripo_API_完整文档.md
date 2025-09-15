# Tripo AI API 完整开发文档

> **AI 驱动的 3D 建模平台 API**  
> 官方文档：https://platform.tripo3d.ai/docs/general

---

## 📋 目录

- [基本信息](#基本信息)
- [认证方式](#认证方式)
- [通用响应格式](#通用响应格式)
- [API 端点详解](#api-端点详解)
  - [1. 任务管理](#1-任务管理)
  - [2. 文件上传](#2-文件上传)
  - [3. AI 生成功能](#3-ai-生成功能)
  - [4. 模型导入](#4-模型导入)
  - [5. 网格编辑](#5-网格编辑)
  - [6. 动画系统](#6-动画系统)
  - [7. 后处理功能](#7-后处理功能)
  - [8. 钱包管理](#8-钱包管理)
- [错误处理](#错误处理)
- [使用示例](#使用示例)
- [最佳实践](#最佳实践)

---

## 🌐 基本信息

### 服务器地址
```
Base URL: https://api.tripo3d.ai/v2/openapi
```

### 请求格式
- **Content-Type**: `application/json` (除文件上传外)
- **编码**: UTF-8
- **HTTP 方法**: GET, POST

### 追踪机制
所有响应都包含 `X-Tripo-Trace-ID` 头部，用于问题追踪和调试。

---

## 🔐 认证方式

在请求头中添加 API 密钥：

```http
Authorization: Bearer your_api_key_here
```

**获取 API 密钥**：访问 [API Keys 页面](https://platform.tripo3d.ai/api-keys)

---

## 📦 通用响应格式

### ✅ 成功响应
```json
{
  "code": 0,
  "data": {
    // 具体数据内容
  }
}
```

### ❌ 错误响应
```json
{
  "code": 2002,
  "message": "This task type is not supported",
  "suggestion": "Refer to API documentation for supported task types"
}
```

---

## 🔧 API 端点详解

## 1. 任务管理

### 📊 获取任务状态

**端点**: `GET /task/{task_id}`

**说明**: 查询任务的执行状态和结果

**路径参数**:
- `task_id` (string, 必需): 任务唯一标识符

**响应字段**:
```json
{
  "code": 0,
  "data": {
    "task_id": "ef731ad6-aeb0-4950-9a2e-2298359dfaf8",
    "type": "text_to_model",
    "status": "success",
    "input": {
      "prompt": "a small cat"
    },
    "output": {
      "model": "https://cdn.tripo3d.ai/models/xxx.glb",
      "base_model": "https://cdn.tripo3d.ai/models/xxx_base.glb",
      "pbr_model": "https://cdn.tripo3d.ai/models/xxx_pbr.glb",
      "rendered_image": "https://cdn.tripo3d.ai/images/xxx.jpg"
    },
    "progress": 100,
    "create_time": 1709048933
  }
}
```

**任务状态说明**:
- **进行中**:
  - `queued`: 排队等待处理
  - `running`: 正在执行
- **已完成**:
  - `success`: 成功完成
  - `failed`: 执行失败
  - `cancelled`: 已取消
  - `unknown`: 状态未知

**注意事项**:
- 下载链接默认 5 分钟后过期
- 必须使用创建任务的同一个 API 密钥查询

---

## 2. 文件上传

### 📤 直接上传文件

**端点**: `POST /upload`

**请求类型**: `multipart/form-data`

**参数**:
- `file` (文件): 要上传的文件

**支持格式**: 
- 图片: `webp`, `jpeg`, `png` (20px - 6000px)
- 3D模型: `glb`, `obj`, `fbx`, `stl`

### 🎫 获取 STS 上传令牌

**端点**: `POST /upload/sts/token`

**请求体**:
```json
{
  "format": "webp"  // webp | jpeg | png
}
```

**响应**:
```json
{
  "code": 0,
  "data": {
    "s3_host": "s3.us-west-2.amazonaws.com",
    "resource_bucket": "tripo-data",
    "resource_uri": "path/to/file.webp",
    "session_token": "临时会话令牌",
    "sts_ak": "临时访问密钥ID",
    "sts_sk": "临时访问密钥"
  }
}
```

**STS 上传步骤**:
1. 获取 STS 令牌
2. 使用 AWS SDK 上传文件到 S3
3. 在后续 API 调用中引用上传的文件

---

## 3. AI 生成功能

### 🎨 文本生成 3D 模型

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "text_to_model",
  "prompt": "一只可爱的小猫",
  "model_version": "v2.5-20250123",
  "texture": true,
  "pbr": true,
  "face_limit": 10000,
  "texture_quality": "standard"
}
```

**核心参数**:
- `prompt` (string, 必需): 文本描述，最大 1024 字符
- `negative_prompt` (string, 可选): 负面提示，最大 255 字符
- `model_version` (string, 可选): 模型版本
  - `Turbo-v1.0-20250506` (最快)
  - `v3.0-20250812` (最新，测试版)
  - `v2.5-20250123` (默认，推荐)
  - `v2.0-20240919`
  - `v1.4-20240625`

**高级参数**:
- `model_seed` (integer): 几何生成随机种子
- `texture_seed` (integer): 纹理生成随机种子
- `face_limit` (integer): 面数限制
- `texture` (boolean): 是否生成纹理，默认 true
- `pbr` (boolean): 是否生成 PBR 材质，默认 true
- `texture_quality` (string): 纹理质量
  - `standard`: 标准质量
  - `detailed`: 高质量纹理
- `auto_size` (boolean): 自动缩放到真实尺寸
- `quad` (boolean): 生成四边形网格
- `smart_low_poly` (boolean): 智能低多边形网格
- `generate_parts` (boolean): 生成可编辑部件

**风格选项**:
- `person:person2cartoon`: 人物转卡通
- `animal:venom`: 毒液风格
- `object:clay`: 粘土风格
- `object:steampunk`: 蒸汽朋克
- `object:christmas`: 圣诞风格
- `object:barbie`: 芭比风格
- `gold`: 黄金风格
- `ancient_bronze`: 古铜风格

**姿势控制**:
在提示词末尾添加：
- `T-pose`: T字姿势
- `A-pose`: A字姿势
- `T-pose:1:1:1.05:1:9`: 自定义比例 (头身比:头宽比:腿身比:臂身比:腿间距)

### 🖼️ 文本生成图片

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "text_to_image",
  "prompt": "一只可爱的小猫",
  "negative_prompt": "模糊，低质量"
}
```

### 🎯 高级图片生成

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "generate_image",
  "model_version": "flux.1_kontext_pro",
  "prompt": "一只可爱的小猫",
  "file": {
    "type": "jpg",
    "file_token": "上传后的文件令牌"
  },
  "t_pose": false,
  "sketch_to_render": false
}
```

**模型版本**:
- `flux.1_kontext_pro` (默认，最佳)
- `flux.1_dev` (不支持图片输入)
- `gpt_4o`
- `gemini_2.5_flash_image_preview`

### 🌅 图片生成 3D 模型

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "image_to_model",
  "file": {
    "type": "jpg",
    "file_token": "上传的图片令牌"
  },
  "model_version": "v2.5-20250123",
  "texture": true,
  "pbr": true,
  "orientation": "align_image"
}
```

**文件引用方式**:
```json
// 方式1：使用上传令牌
"file": {
  "type": "jpg",
  "file_token": "令牌ID"
}

// 方式2：使用直接URL
"file": {
  "type": "jpg", 
  "url": "https://example.com/image.jpg"
}

// 方式3：使用STS上传
"file": {
  "type": "jpg",
  "object": {
    "bucket": "tripo-data",
    "key": "path/to/file.jpg"
  }
}
```

### 🔄 多视图生成 3D 模型

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "multiview_to_model",
  "files": [
    {"type": "jpg", "file_token": "前视图令牌"},
    {"type": "jpg", "file_token": "左视图令牌"},
    {"type": "jpg", "file_token": "后视图令牌"},
    {"type": "jpg", "file_token": "右视图令牌"}
  ],
  "model_version": "v2.5-20250123"
}
```

**注意**: 
- 必须按 [前, 左, 后, 右] 顺序提供
- 可以省略某些视图（除前视图外）
- 对象在图片中的方向应为 [0°, 90°, 180°, 270°]

### 🎨 模型纹理生成

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "texture_model",
  "original_model_task_id": "原始模型的任务ID",
  "texture_prompt": {
    "text": "红色金属表面",
    "style_image": {
      "type": "jpg",
      "file_token": "风格参考图片令牌"
    }
  },
  "texture": true,
  "pbr": true,
  "bake": true
}
```

### ✨ 模型精细化

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "refine_model",
  "draft_model_task_id": "草稿模型任务ID"
}
```

**注意**: 仅支持 v2.0 以下版本的模型进行精细化

---

## 4. 模型导入

### 📥 导入私有模型

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "import_model",
  "file": {
    "object": {
      "bucket": "tripo-data",
      "key": "path/to/model.glb"
    }
  }
}
```

**支持格式**: GLB, OBJ, FBX, STL

---

## 5. 网格编辑

### ✂️ 网格分割

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "mesh_segmentation",
  "original_model_task_id": "模型任务ID"
}
```

**功能**: 将模型自动分割为可编辑的部件

### 🔧 网格补全

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "mesh_completion",
  "original_model_task_id": "模型任务ID",
  "part_names": ["头部", "身体", "手臂"]
}
```

### 📐 高多边形转低多边形

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "highpoly_to_lowpoly", 
  "original_model_task_id": "高精度模型任务ID",
  "quad": true,
  "face_limit": 5000,
  "bake": false
}
```

---

## 6. 动画系统

### 🔍 动画预检查

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "animate_prerigcheck",
  "original_model_task_id": "模型任务ID"
}
```

**返回信息**:
- `riggable`: 是否可以绑定骨骼
- `rig_type`: 推荐的骨骼类型

### 🦴 骨骼绑定

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "animate_rig",
  "original_model_task_id": "模型任务ID",
  "out_format": "glb",
  "rig_type": "biped",
  "spec": "tripo",
  "model_version": "v2.0-20250506"
}
```

**骨骼类型**:
- `biped`: 双足生物（人类、机器人）
- `quadruped`: 四足动物
- `hexapod`: 六足动物
- `octopod`: 八足动物
- `avian`: 鸟类
- `serpentine`: 蛇类
- `aquatic`: 水生动物

**绑定规范**:
- `tripo`: Tripo 原生规范
- `mixamo`: Mixamo 兼容规范

### 🎭 动画重定向

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "animate_retarget",
  "original_model_task_id": "绑定后的模型任务ID",
  "out_format": "glb",
  "animation": "preset:walk",
  "bake_animation": true,
  "animate_in_place": false
}
```

**预设动画**:
- **通用**: `idle`, `walk`, `run`, `dive`, `climb`, `jump`, `slash`, `shoot`, `hurt`, `fall`, `turn`
- **四足**: `quadruped:walk`
- **六足**: `hexapod:walk`  
- **八足**: `octopod:walk`
- **蛇类**: `serpentine:march`
- **水生**: `aquatic:march`

---

## 7. 后处理功能

### 🎪 模型风格化

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "stylize_model",
  "style": "lego",
  "original_model_task_id": "模型任务ID",
  "block_size": 80
}
```

**风格选项**:
- `lego`: 乐高积木风格
- `voxel`: 体素风格
- `voronoi`: 泰森多边形效果
- `minecraft`: Minecraft 风格（输出 .schem 文件）

### 🔄 格式转换

**端点**: `POST /task`

**请求体**:
```json
{
  "type": "convert_model",
  "format": "USDZ",
  "original_model_task_id": "模型任务ID",
  "quad": false,
  "face_limit": 10000,
  "texture_size": 2048,
  "texture_format": "PNG"
}
```

**输出格式**:
- `GLTF`: glTF 格式
- `USDZ`: Apple USDZ 格式
- `FBX`: Autodesk FBX 格式
- `OBJ`: Wavefront OBJ 格式
- `STL`: 立体光刻格式
- `3MF`: 3D 制造格式

**高级选项**:
- `quad`: 四边形重拓扑
- `force_symmetry`: 强制对称
- `flatten_bottom`: 平整底面
- `pivot_to_center_bottom`: 轴心点设为底部中心
- `with_animation`: 包含动画数据
- `pack_uv`: 合并 UV 贴图
- `bake`: 烘焙材质效果

---

## 8. 钱包管理

### 💰 查询账户余额

**端点**: `GET /user/balance`

**响应**:
```json
{
  "code": 0,
  "data": {
    "balance": 99900,  // 可用余额
    "frozen": 0        // 冻结余额
  }
}
```

---

## ⚠️ 错误处理

### 常见错误代码

| HTTP状态 | 错误代码 | 描述 | 解决建议 |
|---------|---------|------|----------|
| 400 | 1004 | 参数无效 | 检查参数格式和取值范围 |
| 400 | 2002 | 不支持的任务类型 | 确认任务类型拼写正确 |
| 400 | 2003 | 输入文件为空 | 检查文件是否正确上传 |
| 400 | 2004 | 不支持的文件类型 | 使用支持的文件格式 |
| 400 | 2006 | 原始任务类型无效 | 检查引用的任务是否正确 |
| 400 | 2007 | 原始任务状态不是成功 | 等待原始任务完成 |
| 400 | 2008 | 内容违反使用政策 | 修改输入内容 |
| 400 | 2015 | 模型版本已弃用 | 使用更新的版本 |
| 403 | 1005 | 无访问权限 | 检查 API 密钥和权限 |
| 403 | 2010 | 积分不足 | 充值购买积分 |
| 404 | 2001 | 任务未找到 | 检查任务ID和API密钥 |
| 429 | 2000 | 超过生成限制 | 稍后重试或升级套餐 |
| 500 | 1001 | 服务器内部错误 | 联系技术支持 |

### 错误处理最佳实践

```javascript
async function handleTripoAPI(requestData) {
  try {
    const response = await fetch('https://api.tripo3d.ai/v2/openapi/task', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer your_api_key'
      },
      body: JSON.stringify(requestData)
    });
    
    const result = await response.json();
    
    if (result.code === 0) {
      return result.data;
    } else {
      throw new Error(`API错误 ${result.code}: ${result.message}`);
    }
  } catch (error) {
    console.error('请求失败:', error);
    throw error;
  }
}
```

---

## 💡 使用示例

### 示例1：文本生成3D模型完整流程

```javascript
// 1. 创建文本转模型任务
const createTask = async () => {
  const response = await fetch('https://api.tripo3d.ai/v2/openapi/task', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer your_api_key'
    },
    body: JSON.stringify({
      type: 'text_to_model',
      prompt: '一只可爱的小猫，坐着的姿势',
      model_version: 'v2.5-20250123',
      texture: true,
      pbr: true,
      texture_quality: 'detailed'
    })
  });
  
  const result = await response.json();
  return result.data.task_id;
};

// 2. 轮询任务状态
const pollTaskStatus = async (taskId) => {
  while (true) {
    const response = await fetch(`https://api.tripo3d.ai/v2/openapi/task/${taskId}`, {
      headers: {
        'Authorization': 'Bearer your_api_key'
      }
    });
    
    const result = await response.json();
    const task = result.data;
    
    console.log(`任务进度: ${task.progress}%`);
    
    if (task.status === 'success') {
      console.log('模型生成完成！');
      console.log('下载链接:', task.output.model);
      break;
    } else if (task.status === 'failed') {
      throw new Error('任务执行失败');
    }
    
    // 等待5秒后继续查询
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
};

// 3. 执行完整流程
const generateModel = async () => {
  try {
    const taskId = await createTask();
    console.log('任务已创建:', taskId);
    await pollTaskStatus(taskId);
  } catch (error) {
    console.error('生成失败:', error);
  }
};

generateModel();
```

### 示例2：图片上传并生成3D模型

```javascript
// 1. 上传图片文件
const uploadImage = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await fetch('https://api.tripo3d.ai/v2/openapi/upload', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer your_api_key'
    },
    body: formData
  });
  
  const result = await response.json();
  return result.data.file_token;
};

// 2. 使用上传的图片生成3D模型
const createImageToModel = async (fileToken) => {
  const response = await fetch('https://api.tripo3d.ai/v2/openapi/task', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer your_api_key'
    },
    body: JSON.stringify({
      type: 'image_to_model',
      file: {
        type: 'jpg',
        file_token: fileToken
      },
      model_version: 'v2.5-20250123',
      texture: true,
      pbr: true,
      orientation: 'align_image'
    })
  });
  
  const result = await response.json();
  return result.data.task_id;
};
```

### 示例3：模型动画制作流程

```javascript
// 完整的动画制作流程
const createAnimatedModel = async (modelTaskId) => {
  // 1. 预检查模型是否适合动画
  const precheckResponse = await fetch('https://api.tripo3d.ai/v2/openapi/task', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer your_api_key'
    },
    body: JSON.stringify({
      type: 'animate_prerigcheck',
      original_model_task_id: modelTaskId
    })
  });
  
  const precheckResult = await precheckResponse.json();
  console.log('预检查任务ID:', precheckResult.data.task_id);
  
  // 等待预检查完成...
  
  // 2. 绑定骨骼
  const rigResponse = await fetch('https://api.tripo3d.ai/v2/openapi/task', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer your_api_key'
    },
    body: JSON.stringify({
      type: 'animate_rig',
      original_model_task_id: modelTaskId,
      out_format: 'glb',
      rig_type: 'biped',
      spec: 'tripo'
    })
  });
  
  const rigResult = await rigResponse.json();
  const rigTaskId = rigResult.data.task_id;
  
  // 等待绑定完成...
  
  // 3. 应用动画
  const retargetResponse = await fetch('https://api.tripo3d.ai/v2/openapi/task', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer your_api_key'
    },
    body: JSON.stringify({
      type: 'animate_retarget',
      original_model_task_id: rigTaskId,
      out_format: 'glb',
      animation: 'preset:walk',
      bake_animation: true
    })
  });
  
  const retargetResult = await retargetResponse.json();
  return retargetResult.data.task_id;
};
```

---

## 🚀 最佳实践

### 1. 性能优化建议

**模型生成**:
- 使用 `Turbo-v1.0-20250506` 版本获得最快速度
- 对于原型制作，可以设置 `texture: false` 减少生成时间
- 使用 `smart_low_poly: true` 生成轻量化模型

**文件上传**:
- 图片尺寸建议 512px-1024px 之间，平衡质量和处理速度
- 非美国地区推荐使用 STS 上传配合 S3 加速端点
- 大文件（>100KB）优先使用 STS 上传

### 2. 质量优化建议

**提示词优化**:
```
好的提示词：
"一只橙色的猫，坐着的姿势，毛茸茸的质感，白色胸毛，绿色眼睛"

避免的提示词：
"猫" (太简单)
"一只非常非常可爱的超级毛茸茸的小猫咪" (过度形容)
```

**图片输入优化**:
- 使用清晰、光照均匀的图片
- 避免背景复杂的图片
- 确保主体在图片中占主要位置

### 3. 错误恢复策略

```javascript
const robustAPICall = async (requestData, maxRetries = 3) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await callTripoAPI(requestData);
      return response;
    } catch (error) {
      if (error.code === 2000) { // 限流错误
        const waitTime = Math.pow(2, attempt) * 1000; // 指数退避
        console.log(`第${attempt}次重试，等待${waitTime}ms`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
      } else {
        throw error; // 其他错误直接抛出
      }
    }
  }
  throw new Error('达到最大重试次数');
};
```

### 4. 资源管理

**积分消耗优化**:
- 在正式生成前使用 `text_to_image` 预览效果
- 使用较低的 `face_limit` 进行快速原型制作
- 合理使用 `refine_model` 功能，避免重复精细化

**存储管理**:
- 及时下载生成的模型文件（5分钟过期）
- 使用自己的存储服务保存长期需要的文件
- 定期清理不需要的任务记录

### 5. 集成建议

**前端集成**:
```javascript
// 推荐的前端封装
class TripoClient {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseURL = 'https://api.tripo3d.ai/v2/openapi';
  }
  
  async createTask(taskData) {
    // 创建任务的通用方法
  }
  
  async pollTask(taskId, onProgress) {
    // 带进度回调的轮询方法
  }
  
  async uploadFile(file) {
    // 文件上传方法
  }
}
```

**后端集成**:
- 使用队列系统处理长时间运行的任务
- 实现 Webhook 接收任务完成通知（如果支持）
- 添加任务状态持久化存储

---

## 📚 更多资源

- **官方文档**: https://platform.tripo3d.ai/docs
- **Discord 社区**: https://discord.gg/chrV6rjAfY
- **OpenAPI Schema**: https://platform.tripo3d.ai/docs/schema
- **状态页面**: https://tripo3d.statuspage.io
- **服务条款**: https://www.tripo3d.ai/terms
- **隐私政策**: https://www.tripo3d.ai/privacy

---

**文档版本**: v1.0  
**最后更新**: 2025年1月15日  
**API 版本**: v2.0

> 💡 **提示**: 建议定期查看官方文档获取最新功能和更新信息。如有问题，请通过 Discord 社区或官方支持渠道寻求帮助。

tripo api定价
 Tripo3D API 定价模型详情

  基本转换率

  $1.00 = 100 积分

  积分获取

  - 首次注册即可获得 300 免费积分
  - 可在 API 账户账单页面管理和购买积分

  1. 3D 模型生成

  Turbo V1.0（快速）、V3.0（最新）、V2.5 和 V2.0 模型

  | 任务类型     | 无纹理  | 标准纹理 |
  |----------|------|------|
  | 文本转3D模型  | 10积分 | 20积分 |
  | 图像转3D模型  | 20积分 | 30积分 |
  | 多视图转3D模型 | 20积分 | 30积分 |

  注意： 使用"风格"或"四边形"参数将额外消耗 5 积分，且可叠加

  V1.4（最快模型）

  | 任务类型    | 花费   |
  |---------|------|
  | 文本转3D模型 | 20积分 |
  | 图像转3D模型 | 30积分 |
  | 优化模型    | 30积分 |

  2. 图像生成

  | 任务类型 | 花费  |
  |------|-----|
  | 图片生成 | 5积分 |

  3. 高级生成设置

  （在基础生成费用上额外计费）

  | 任务类型  | 花费   |
  |-------|------|
  | 低面数模型 | 10积分 |
  | 分段生成  | 20积分 |
  | 四边面拓扑 | 5积分  |
  | 风格    | 5积分  |
  | 高清贴图  | 10积分 |

  4. 贴图生成

  | 任务类型 | 花费   |
  |------|------|
  | 标准贴图 | 10积分 |
  | 高清贴图 | 20积分 |
  | 风格参考 | 5积分  |

  5. 部件分割与补全

  | 任务类型 | 花费   |
  |------|------|
  | 智能分割 | 40积分 |
  | 局部补全 | 50积分 |

  6. 绑定与动画

  | 任务类型  | 花费       |
  |-------|----------|
  | 绑定检查  | 免费       |
  | 绑定    | 25积分     |
  | 动画重定向 | 每次动画10积分 |

  7. 后期处理

  | 任务类型      | 花费   |
  |-----------|------|
  | 后期风格化     | 20积分 |
  | 格式转换 - 基础 | 5积分  |
  | 格式转换 - 高级 | 10积分 |
  | 重拓扑       | 10积分 |
  | 后处理低面数    | 30积分 |

  重要说明

  1. 基础输出：仅包含基础模型，不包含贴图或PBR
  2. 标准质量：包含烘焙贴图模型和PBR模型（默认设置）
  3. 多视图模型：不支持 Turbo-v1.0-* 版本
  4. 额外费用示例：
    - 标准文字生成 + 风格：20 + 5 = 25 积分
    - 高清贴图图像生成 + 风格 + 四边面：40 + 5 + 5 = 50 积分
  5. 高清质量：包含烘焙贴图模型和PBR模型，分辨率更高
  6. 基础格式转换：仅转换基础模型，输出中不包含其他参数
  7. 高级导出：包含重新拓扑、面数控制及格式转换功能

  这个积分制系统让用户可以根据具体需求选择不同质量和功能的3D生成服务，价格从最基础的5积分（图片生成）到50积分（局部补全）不等。

  tripo studio界面功能
  基于对Tripo Studio工作空间页面的深入分析，以下是完整的页面结构和功能分析：

  📋 1. 页面整体布局

  顶部导航栏：
  - 主功能标签：生成、模型概览、智能拆分、重拓扑、纹理生成、一键绑骨、风格化
  - 右侧用户功能区：设置、账户、帮助按钮

  主要内容区域：
  - 左侧：生成控制面板（主要操作区域）
  - 中间：3D模型预览区域
  - 右侧：资产管理面板

  🔧 2. 核心功能模块分析

  A. 生成模式选择

  - Easy模式：简化操作界面
  - Pro模式：高级参数设置

  B. 输入方式选项

  - 图像/文本生成3D：支持图片上传或文本描述
  - 多视图转3D：多角度图片生成（当前禁用）
  - 批量生成3D：批量处理功能

  C. 质量设置

  - 标准质量：默认质量模式
  - 超清质量：高质量模式（Coming Soon状态）

  D. 隐私设置

  - 公开：生成结果公开可见
  - 私人：仅用户可见

  E. 高级选项

  - PBR：物理基础渲染开关（默认开启）
  - 纹理：纹理生成开关（默认开启）

  F. 模型版本选择

  - v3.0-20250812 (beta)：当前版本
  - 下拉菜单支持版本切换

  🎨 3. 参数设置详细分析

  表单结构：

  1. 生成模式切换：Easy/Pro按钮组
  2. 输入类型选择：单选按钮组
  3. 高级设置区域：
    - T-Pose选项
    - FLUX.1 Kontext [pro]New
    - 生成图像预览（需要10积分）
  4. 质量选择：标准/超清单选
  5. 隐私设置：公开/私人切换
  6. 功能开关：PBR和纹理的开关按钮
  7. 版本选择：下拉选择器
  8. 生成按钮：显示所需积分（15积分）

  右侧资产管理：

  - 我的资产/已收藏：标签切换
  - 搜索和筛选：工具栏
  - 升级提示：Upgrade按钮
  - 底部工具栏：资产、属性、历史记录
前端页面结构

  components/
  ├── Layout/
  │   ├── Header.tsx           # 顶部导航
  │   ├── Sidebar.tsx          # 左侧控制面板
  │   └── AssetPanel.tsx       # 右侧资产管理
  ├── Forms/
  │   ├── GenerationForm.tsx   # 主生成表单
  │   ├── ModeSelector.tsx     # Easy/Pro切换
  │   ├── InputTypeSelector.tsx # 输入方式选择
  │   ├── QualitySelector.tsx  # 质量设置
  │   ├── PrivacyToggle.tsx    # 隐私设置
  │   └── AdvancedOptions.tsx  # 高级选项
  ├── Preview/
  │   └── ModelViewer.tsx      # 3D模型预览
  └── Common/
      ├── ToggleSwitch.tsx     # 开关组件
      ├── CreditDisplay.tsx    # 积分显示
      └── VersionSelector.tsx  # 版本选择