import {
  TripoConfig,
  CreateTaskParams,
  TaskResponse,
  BalanceResponse,
  UploadTokenResponse,
  ProgressCallback,
  CreditCost,
  TaskType,
  ModelVersion,
  TextureQuality
} from './types';
import { TripoAPIError, TripoTimeoutError, handleTripoError } from './errors';

export class TripoClient {
  private config: TripoConfig;
  private baseUrl: string;

  constructor(config: TripoConfig) {
    this.config = config;
    this.baseUrl = config.baseUrl || 'https://api.tripo3d.ai/v2/openapi';
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Authorization': `Bearer ${this.config.apiKey}`,
      'Content-Type': 'application/json',
      ...options.headers,
    };

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: AbortSignal.timeout(this.config.timeout || 30000),
      });

      const data = await response.json();

      if (!response.ok || data.code !== 0) {
        handleTripoError(data);
      }

      return data;
    } catch (error: any) {
      if (error.name === 'AbortError') {
        throw new Error('Request timeout');
      }
      throw error;
    }
  }

  /**
   * 创建生成任务
   */
  async createTask(params: CreateTaskParams): Promise<TaskResponse> {
    return this.request<TaskResponse>('/task', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  /**
   * 查询任务状态
   */
  async getTaskStatus(taskId: string): Promise<TaskResponse> {
    return this.request<TaskResponse>(`/task/${taskId}`);
  }

  /**
   * 获取任务详情（别名）
   */
  async getTask(taskId: string): Promise<TaskResponse> {
    return this.getTaskStatus(taskId);
  }

  /**
   * 获取任务列表
   */
  async getTaskList(params?: {
    page?: number;
    pageSize?: number;
    status?: string;
  }): Promise<any> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('limit', params.pageSize.toString());
    if (params?.status) queryParams.append('status', params.status);

    const endpoint = `/tasks${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    return this.request<any>(endpoint);
  }

  /**
   * 获取用户余额
   */
  async getBalance(): Promise<BalanceResponse> {
    return this.request<BalanceResponse>('/user/balance');
  }

  /**
   * 获取文件上传令牌
   */
  async getUploadToken(): Promise<UploadTokenResponse> {
    return this.request<UploadTokenResponse>('/upload', {
      method: 'POST',
    });
  }

  /**
   * 上传文件
   */
  async uploadFile(file: File): Promise<string> {
    // 获取上传令牌
    const tokenResponse = await this.getUploadToken();
    const { upload_url, file_token } = tokenResponse.data;

    // 上传文件
    await fetch(upload_url, {
      method: 'PUT',
      body: file,
      headers: {
        'Content-Type': file.type,
      },
    });

    return file_token;
  }

  /**
   * 等待任务完成（带进度回调）
   */
  async waitForCompletion(
    taskId: string,
    options: {
      timeout?: number;
      pollInterval?: number;
      onProgress?: ProgressCallback;
    } = {}
  ): Promise<TaskResponse> {
    const { 
      timeout = 600000, // 10分钟
      pollInterval = 5000, // 5秒
      onProgress 
    } = options;

    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
      const response = await this.getTaskStatus(taskId);
      const task = response.data;

      // 触发进度回调
      if (onProgress) {
        onProgress(task.progress, task.status);
      }

      // 检查任务状态
      if (task.status === 'success') {
        return response;
      }

      if (task.status === 'failed') {
        throw new TripoAPIError({
          code: -1,
          message: task.error || 'Task failed',
        });
      }

      if (task.status === 'cancelled') {
        throw new TripoAPIError({
          code: -1,
          message: 'Task was cancelled',
        });
      }

      // 等待下次轮询
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    }

    throw new TripoTimeoutError(taskId, timeout);
  }

  /**
   * 计算任务所需积分
   */
  calculateCreditCost(params: CreateTaskParams): CreditCost {
    let base_cost = 0;
    let texture_cost = 0;
    let style_cost = 0;
    let quad_cost = 0;
    let pbr_cost = 0;

    // 基础费用
    switch (params.type) {
      case 'text_to_model':
        base_cost = params.texture ? 20 : 10;
        break;
      case 'image_to_model':
      case 'multiview_to_model':
        base_cost = params.texture ? 30 : 20;
        break;
      case 'refine_model':
        base_cost = 30;
        break;
      case 'texture_model':
        base_cost = params.texture_quality === 'detailed' ? 20 : 10;
        break;
    }

    // 额外费用
    if (params.style) {
      style_cost = 5;
    }

    if (params.quad) {
      quad_cost = 5;
    }

    if (params.texture_quality === 'detailed') {
      texture_cost = 10;
    }

    const total_cost = base_cost + texture_cost + style_cost + quad_cost + pbr_cost;

    return {
      base_cost,
      texture_cost,
      style_cost,
      quad_cost,
      pbr_cost,
      total_cost,
    };
  }

  /**
   * 文本生成3D模型
   */
  async textTo3D(
    prompt: string,
    options: Partial<CreateTaskParams> = {}
  ): Promise<TaskResponse> {
    const params: CreateTaskParams = {
      type: 'text_to_model',
      prompt,
      model_version: 'v2.5-20250123',
      texture: true,
      pbr: true,
      face_limit: 10000,
      texture_quality: 'standard',
      ...options,
    };

    return this.createTask(params);
  }

  /**
   * 图片生成3D模型
   */
  async imageTo3D(
    file: File,
    options: Partial<CreateTaskParams> = {}
  ): Promise<TaskResponse> {
    const file_token = await this.uploadFile(file);

    const params: CreateTaskParams = {
      type: 'image_to_model',
      file: {
        type: file.type.split('/')[1] as any,
        file_token,
      },
      model_version: 'v2.5-20250123',
      texture: true,
      pbr: true,
      face_limit: 10000,
      texture_quality: 'standard',
      ...options,
    };

    return this.createTask(params);
  }

  /**
   * 多视图生成3D模型
   */
  async multiviewTo3D(
    files: File[],
    options: Partial<CreateTaskParams> = {}
  ): Promise<TaskResponse> {
    if (files.length !== 4) {
      throw new Error('Multiview requires exactly 4 images');
    }

    const fileTokens = await Promise.all(
      files.map(file => this.uploadFile(file))
    );

    const params: CreateTaskParams = {
      type: 'multiview_to_model',
      multiview_files: fileTokens.map((token, index) => ({
        type: files[index].type.split('/')[1] as any,
        file_token: token,
      })),
      model_version: 'v2.5-20250123',
      texture: true,
      pbr: true,
      face_limit: 10000,
      texture_quality: 'standard',
      ...options,
    };

    return this.createTask(params);
  }
}