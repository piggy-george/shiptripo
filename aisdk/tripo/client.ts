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
    console.log('TripoClient initialized with:', {
      baseUrl: this.baseUrl,
      hasApiKey: !!config.apiKey,
      apiKeyPrefix: config.apiKey?.substring(0, 20) + '...'
    });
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

    console.log('Tripo API request:', {
      url,
      method: options.method || 'GET',
      authHeader: headers.Authorization
    });

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: AbortSignal.timeout(this.config.timeout || 120000), // 增加到120秒
        cache: 'no-store'  // 禁用缓存
      } as any);

      const data = await response.json();
      console.log('Tripo API response:', data);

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
   * 获取任务列表 - 注意：Tripo API 目前没有提供批量获取任务的接口
   * 这个方法保留用于未来API更新或自定义实现
   */
  async getTaskList(params?: {
    page?: number;
    pageSize?: number;
    status?: string;
  }): Promise<any> {
    // Tripo API 目前不支持批量获取任务
    // 返回空列表，避免错误
    return {
      code: 0,
      data: {
        list: [],
        total: 0
      }
    };
  }

  /**
   * 获取用户余额
   */
  async getBalance(): Promise<BalanceResponse> {
    return this.request<BalanceResponse>('/user/balance');
  }

  /**
   * 获取STS上传令牌
   */
  async getSTSToken(format: string): Promise<any> {
    return this.request<any>('/upload/sts/token', {
      method: 'POST',
      body: JSON.stringify({ format }),
    });
  }

  /**
   * 上传文件到S3（使用STS）
   */
  async uploadToS3WithSTS(file: File, stsData: any): Promise<void> {
    const { s3_host, resource_bucket, resource_uri, session_token, sts_ak, sts_sk } = stsData;

    // 为了简化，我们使用加速端点
    const s3AccelerateUrl = `https://s3-accelerate.amazonaws.com/${resource_bucket}/${resource_uri}`;

    console.log('Uploading to S3 Accelerate:', {
      url: s3AccelerateUrl,
      bucket: resource_bucket,
      key: resource_uri,
      fileSize: file.size
    });

    // 创建签名请求
    const date = new Date().toISOString().replace(/[:\-]|\.\d{3}/g, '');
    const dateStamp = date.substr(0, 8);
    const region = 'us-west-2';
    const service = 's3';

    // 准备请求头
    const headers: any = {
      'Content-Type': file.type || 'application/octet-stream',
      'x-amz-date': date,
      'x-amz-security-token': session_token,
      'x-amz-content-sha256': 'UNSIGNED-PAYLOAD',
    };

    // 使用FormData发送到加速端点
    try {
      // 改用multipart POST到加速端点
      const formData = new FormData();
      formData.append('key', resource_uri);
      formData.append('Content-Type', file.type || 'application/octet-stream');
      formData.append('x-amz-credential', `${sts_ak}/${dateStamp}/${region}/${service}/aws4_request`);
      formData.append('x-amz-algorithm', 'AWS4-HMAC-SHA256');
      formData.append('x-amz-date', date);
      formData.append('x-amz-security-token', session_token);
      formData.append('file', file);

      const response = await fetch(`https://${resource_bucket}.s3-accelerate.amazonaws.com/`, {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(600000), // 10分钟超时
      });

      if (!response.ok && response.status !== 204) {
        const errorText = await response.text();
        console.error('S3 upload error:', errorText);
        throw new Error(`S3 upload failed: ${response.statusText}`);
      }
    } catch (error: any) {
      console.error('S3 upload error:', error);
      throw new Error(`Failed to upload to S3: ${error.message}`);
    }
  }

  /**
   * 获取文件上传令牌（旧方法，保留兼容性）
   */
  async getUploadToken(): Promise<UploadTokenResponse> {
    return this.request<UploadTokenResponse>('/upload', {
      method: 'POST',
    });
  }

  /**
   * 上传文件（新方法：先获取STS，再上传到S3）
   */
  async uploadFileWithSTS(file: File): Promise<string> {
    // 获取文件格式
    const format = file.type.split('/')[1] || 'png';

    console.log('Getting STS token for format:', format);

    // 1. 获取STS令牌
    const stsResponse = await this.getSTSToken(format);
    const stsData = stsResponse.data;

    // 2. 上传到S3
    await this.uploadToS3WithSTS(file, stsData);

    // 3. 返回resource_uri作为file_token
    return stsData.resource_uri;
  }

  /**
   * 上传文件（旧方法，可能超时）
   */
  async uploadFile(file: File): Promise<string> {
    const url = `${this.baseUrl}/upload/sts`;
    const formData = new FormData();
    formData.append('file', file);

    console.log('Tripo file upload:', {
      url,
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size
    });

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
        body: formData,
        signal: AbortSignal.timeout(300000), // 5分钟超时，适应 Tripo API 的上传速度
      });

      const data = await response.json();
      console.log('Tripo upload response:', data);

      if (!response.ok || data.code !== 0) {
        handleTripoError(data);
      }

      // 根据API文档，直接上传返回 file_token
      // 但有些版本可能返回 image_token，所以做兼容处理
      return data.data.file_token || data.data.image_token;
    } catch (error: any) {
      console.error('Upload error:', error);
      if (error.name === 'AbortError' || error.name === 'TimeoutError') {
        throw new Error(`上传超时，文件可能过大或网络较慢。文件大小: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
      }
      throw error;
    }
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
        onProgress(task.progress || 0, task.status);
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
      files: fileTokens.map((token, index) => ({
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