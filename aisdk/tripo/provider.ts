import { TripoClient } from './client';
import { TripoConfig } from './types';

/**
 * Tripo Provider - 用于集成到 ShipAny 框架
 */
export class TripoProvider {
  private client: TripoClient;

  constructor(config: TripoConfig) {
    this.client = new TripoClient(config);
  }

  /**
   * 获取客户端实例
   */
  getClient(): TripoClient {
    return this.client;
  }

  /**
   * 检查 API 连接状态
   */
  async checkConnection(): Promise<boolean> {
    try {
      await this.client.getBalance();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 获取支持的模型版本列表
   */
  getSupportedVersions() {
    return [
      {
        id: 'v3.0-20250812',
        name: 'v3.0 (Beta)',
        description: '最新测试版本，支持更多功能',
        recommended: false,
      },
      {
        id: 'v2.5-20250123',
        name: 'v2.5 (Recommended)',
        description: '推荐版本，稳定性和质量平衡',
        recommended: true,
      },
      {
        id: 'v2.0-20240919',
        name: 'v2.0',
        description: '稳定版本，兼容性好',
        recommended: false,
      },
      {
        id: 'Turbo-v1.0-20250506',
        name: 'Turbo v1.0',
        description: '快速生成版本',
        recommended: false,
      },
    ];
  }

  /**
   * 获取支持的风格预设
   */
  getStylePresets() {
    return [
      {
        id: 'default',
        name: '默认',
        description: '标准风格',
        category: 'general',
      },
      {
        id: 'person:person2cartoon',
        name: '卡通人物',
        description: '卡通化人物风格',
        category: 'person',
      },
      {
        id: 'animal:venom',
        name: '毒液风格',
        description: '动物毒液风格',
        category: 'animal',
      },
      {
        id: 'object:clay',
        name: '粘土风格',
        description: '粘土材质风格',
        category: 'object',
      },
      {
        id: 'object:steampunk',
        name: '蒸汽朋克',
        description: '蒸汽朋克风格',
        category: 'object',
      },
      {
        id: 'object:christmas',
        name: '圣诞风格',
        description: '圣诞主题风格',
        category: 'object',
      },
      {
        id: 'gold',
        name: '黄金材质',
        description: '金属黄金材质',
        category: 'material',
      },
      {
        id: 'ancient_bronze',
        name: '古铜材质',
        description: '古铜金属材质',
        category: 'material',
      },
    ];
  }

  /**
   * 获取质量预设
   */
  getQualityPresets() {
    return [
      {
        id: 'fast',
        name: '快速',
        description: '快速生成，较低质量',
        face_limit: 5000,
        texture_quality: 'standard' as const,
        credits: 10,
      },
      {
        id: 'standard',
        name: '标准',
        description: '标准质量，推荐使用',
        face_limit: 10000,
        texture_quality: 'standard' as const,
        credits: 20,
      },
      {
        id: 'high',
        name: '高质量',
        description: '高质量模型，更多细节',
        face_limit: 30000,
        texture_quality: 'detailed' as const,
        credits: 50,
      },
    ];
  }
}

/**
 * 创建 Tripo Provider 实例
 */
export function createTripoProvider(apiKey: string): TripoProvider {
  return new TripoProvider({
    apiKey,
    baseUrl: process.env.TRIPO_API_BASE_URL,
    timeout: parseInt(process.env.TRIPO_TIMEOUT || '30000'),
  });
}