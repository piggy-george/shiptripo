// Tripo 相关的 TypeScript 类型定义

export interface TripoTask {
  id?: number;
  task_id: string;
  user_uuid: string;
  type: 'text_to_model' | 'image_to_model' | 'multiview_to_model' | 'refine_model' | 'texture_model';
  prompt?: string;
  input_file_url?: string;
  status: 'queued' | 'running' | 'success' | 'failed' | 'cancelled';
  progress: number;
  output_model_url?: string;
  output_thumbnail_url?: string;
  credits_used: number;
  created_at: string;
  completed_at?: string;
  error_message?: string;
  metadata?: Record<string, any>;
}

export interface TripoModel {
  id?: number;
  model_id: string;
  user_uuid: string;
  task_id: string;
  title?: string;
  description?: string;
  thumbnail_url?: string;
  model_url?: string;
  is_public: boolean;
  likes: number;
  views: number;
  created_at: string;
  tags?: string[];
}

export interface TripoGenerationParams {
  type: 'text_to_model' | 'image_to_model' | 'multiview_to_model';
  prompt?: string;
  file_token?: string | string[]; // 单个文件使用字符串，多视图使用字符串数组
  file?: File;
  files?: File[];
  model_version?: string;
  texture: boolean;
  pbr: boolean;
  face_limit: number;
  texture_quality: 'standard' | 'detailed';
  style?: string;
  quad?: boolean;
  smart_low_poly?: boolean;
}

export interface CreditUsage {
  trans_no: string;
  user_uuid: string;
  trans_type: 'tripo_text_to_3d' | 'tripo_image_to_3d' | 'tripo_multiview_to_3d' | 'tripo_refine' | 'tripo_texture';
  credits: number;
  task_id: string;
  expired_at?: string;
}