// Tripo API 类型定义

export interface TripoConfig {
  apiKey: string;
  baseUrl?: string;
  timeout?: number;
}

export type TaskType = 
  | 'text_to_model'
  | 'image_to_model' 
  | 'multiview_to_model'
  | 'refine_model'
  | 'texture_model';

export type TaskStatus = 
  | 'queued' 
  | 'running' 
  | 'success' 
  | 'failed' 
  | 'cancelled';

export type ModelVersion = 
  | 'v3.0-20250812'
  | 'v2.5-20250123'
  | 'v2.0-20240919'
  | 'v1.4-20240625'
  | 'Turbo-v1.0-20250506';

export type TextureQuality = 'standard' | 'detailed';

export interface FileInput {
  type: 'jpg' | 'png' | 'webp' | 'glb' | 'obj' | 'fbx' | 'stl';
  url?: string;
  file_token?: string;
  object?: {
    bucket: string;
    key: string;
  };
}

export interface CreateTaskParams {
  type: TaskType;
  
  // 文本生成参数
  prompt?: string;
  negative_prompt?: string;
  
  // 文件输入
  file?: FileInput;
  files?: FileInput[];  // 多视图文件（API使用files而不是multiview_files）
  multiview_files?: FileInput[];  // 保留以兼容旧代码
  
  // 模型设置
  model_version?: ModelVersion;
  texture?: boolean;
  pbr?: boolean;
  face_limit?: number;
  texture_quality?: TextureQuality;
  
  // 种子值
  model_seed?: number;
  texture_seed?: number;
  
  // 高级选项
  auto_size?: boolean;
  quad?: boolean;
  smart_low_poly?: boolean;
  generate_parts?: boolean;
  style?: string;
}

export interface ModelOutput {
  // 根据官方API文档的输出格式
  model?: string;           // GLB模型链接
  base_model?: string;      // 基础模型链接
  pbr_model?: string;       // PBR模型链接
  rendered_image?: string;  // 渲染图片链接
  // 兼容旧字段
  glb_url?: string;
  fbx_url?: string;
  usdz_url?: string;
  obj_url?: string;
  thumbnail_url?: string;
  face_count?: number;
  texture_size?: number;
  pbr_urls?: {
    albedo?: string;
    normal?: string;
    metallic?: string;
    roughness?: string;
  };
}

export interface TripoTask {
  task_id: string;
  type: TaskType;
  status: TaskStatus;
  progress: number;
  prompt?: string;
  input?: any;  // 可以包含 prompt, files 等
  output?: ModelOutput;
  credit_cost?: number;
  // 官方API使用Unix时间戳
  create_time?: number;
  complete_time?: number;
  // 兼容字段（ISO字符串）
  created_at?: string;
  completed_at?: string;
  error?: string;
}

export interface TaskResponse {
  code: number;
  data: TripoTask;
  message?: string;
}

export interface Balance {
  balance: number;
  frozen: number;
}

export interface BalanceResponse {
  code: number;
  data: Balance;
}

export interface UploadTokenResponse {
  code: number;
  data: {
    upload_url: string;
    file_token: string;
  };
}

// 积分消耗计算相关
export interface CreditCost {
  base_cost: number;
  texture_cost?: number;
  style_cost?: number;
  quad_cost?: number;
  pbr_cost?: number;
  total_cost: number;
}

// 任务进度回调
export type ProgressCallback = (progress: number, status: TaskStatus) => void;

// 错误类型
export interface TripoError {
  code: number;
  message: string;
  suggestion?: string;
}