import { createTripoProvider } from "@/aisdk/tripo";
import { insertCredit } from "@/models/credit";
import { saveTripoTask, updateTripoTaskStatus, getUserTripoTasks, getTripoTaskById } from "@/models/tripo";
import { getUuid } from "@/lib/hash";
import { getIsoTimestr } from "@/lib/time";
import { TripoTask, TripoGenerationParams, CreditUsage } from "@/types/tripo";

/**
 * 获取 Tripo Provider 实例
 */
function getTripoProvider() {
  const apiKey = process.env.TRIPO_API_KEY;
  if (!apiKey) {
    throw new Error('TRIPO_API_KEY is not configured');
  }
  return createTripoProvider(apiKey);
}

/**
 * 计算任务所需积分
 */
export function calculateTripoCredits(params: TripoGenerationParams): number {
  let baseCredits = 0;
  let extraCredits = 0;

  // 基础积分
  switch (params.type) {
    case 'text_to_model':
      baseCredits = params.texture ? 20 : 10;
      break;
    case 'image_to_model':
    case 'multiview_to_model':
      baseCredits = params.texture ? 30 : 20;
      break;
  }

  // 额外功能积分
  if (params.style) {
    extraCredits += 5; // 风格
  }
  
  if (params.quad) {
    extraCredits += 5; // 四边面
  }
  
  if (params.texture_quality === 'detailed') {
    extraCredits += 10; // 高清纹理
  }
  
  if (params.smart_low_poly) {
    extraCredits += 10; // 智能低面数
  }

  return baseCredits + extraCredits;
}

/**
 * 创建 Tripo 生成任务
 */
export async function createTripoGenerationTask(
  userUuid: string,
  params: TripoGenerationParams
): Promise<TripoTask> {
  const provider = getTripoProvider();
  const client = provider.getClient();

  // 计算所需积分
  const requiredCredits = calculateTripoCredits(params);

  try {
    // 创建 Tripo API 任务
    let apiResponse;
    
    switch (params.type) {
      case 'text_to_model':
        if (!params.prompt) {
          throw new Error('Prompt is required for text to 3D');
        }
        apiResponse = await client.textTo3D(params.prompt, {
          model_version: params.model_version as any,
          texture: params.texture,
          pbr: params.pbr,
          face_limit: params.face_limit,
          texture_quality: params.texture_quality,
          style: params.style,
          quad: params.quad,
          smart_low_poly: params.smart_low_poly,
        });
        break;
        
      case 'image_to_model':
        if (!params.file) {
          throw new Error('File is required for image to 3D');
        }
        apiResponse = await client.imageTo3D(params.file, {
          model_version: params.model_version as any,
          texture: params.texture,
          pbr: params.pbr,
          face_limit: params.face_limit,
          texture_quality: params.texture_quality,
          style: params.style,
          quad: params.quad,
          smart_low_poly: params.smart_low_poly,
        });
        break;
        
      case 'multiview_to_model':
        // 检查 file_token 数组
        if (!params.file_token || !Array.isArray(params.file_token) || params.file_token.length !== 4) {
          throw new Error('4 file tokens are required for multiview to 3D');
        }

        // 根据API文档，使用 files 参数（注意是 files 不是 multiview_files）
        apiResponse = await client.createTask({
          type: 'multiview_to_model',
          files: params.file_token.map((token) => ({
            type: 'png', // 文件类型
            file_token: token, // 使用上传返回的 token
          })),
          model_version: params.model_version as any,
          texture: params.texture,
          pbr: params.pbr,
          face_limit: params.face_limit,
          texture_quality: params.texture_quality,
          style: params.style,
          quad: params.quad,
          smart_low_poly: params.smart_low_poly,
        });
        break;
        
      default:
        throw new Error(`Unsupported task type: ${params.type}`);
    }

    const tripoTask = apiResponse.data;

    // 扣减积分
    const transNo = getUuid();
    await insertCredit({
      trans_no: transNo,
      user_uuid: userUuid,
      trans_type: `tripo_${params.type}` as any,
      credits: -requiredCredits,
      created_at: getIsoTimestr(),
      order_no: '',
      expired_at: '',
    });

    // 保存任务记录
    const taskRecord: Omit<TripoTask, 'id'> = {
      task_id: tripoTask.task_id,
      user_uuid: userUuid,
      type: params.type,
      prompt: params.prompt,
      status: tripoTask.status,
      progress: tripoTask.progress || 0,
      credits_used: requiredCredits,
      created_at: getIsoTimestr(),
      metadata: {
        model_version: params.model_version,
        texture: params.texture,
        pbr: params.pbr,
        face_limit: params.face_limit,
        texture_quality: params.texture_quality,
        style: params.style,
        quad: params.quad,
        smart_low_poly: params.smart_low_poly,
      },
    };

    const savedTask = await saveTripoTask(taskRecord);
    
    return savedTask;
  } catch (error: any) {
    console.error('Failed to create Tripo task:', error);
    throw new Error(`Failed to create generation task: ${error.message}`);
  }
}

/**
 * 获取任务状态更新
 */
export async function getTripoTaskStatus(taskId: string): Promise<TripoTask | null> {
  const provider = getTripoProvider();
  const client = provider.getClient();

  try {
    // 从 Tripo API 获取最新状态
    const apiResponse = await client.getTaskStatus(taskId);
    const apiTask = apiResponse.data;

    // 更新本地数据库记录
    const updates: any = {
      status: apiTask.status,
      progress: apiTask.progress || 0,
    };

    if (apiTask.status === 'success' && apiTask.output) {
      updates.output_model_url = apiTask.output.glb_url;
      updates.output_thumbnail_url = apiTask.output.thumbnail_url;
      updates.completed_at = getIsoTimestr();
    }

    if (apiTask.status === 'failed' && apiTask.error) {
      updates.error_message = apiTask.error;
      updates.completed_at = getIsoTimestr();
    }

    await updateTripoTaskStatus(taskId, updates);

    // 返回更新后的任务信息
    return await getTripoTaskById(taskId);
  } catch (error: any) {
    console.error('Failed to get task status:', error);
    throw new Error(`Failed to get task status: ${error.message}`);
  }
}

/**
 * 获取用户的 Tripo 任务列表
 */
export async function getUserTripoTaskList(
  userUuid: string,
  page: number = 1,
  pageSize: number = 20
): Promise<{
  tasks: TripoTask[];
  total: number;
  hasMore: boolean;
}> {
  const offset = (page - 1) * pageSize;
  const tasks = await getUserTripoTasks(userUuid, pageSize + 1, offset);
  
  const hasMore = tasks.length > pageSize;
  if (hasMore) {
    tasks.pop(); // 移除多取的一条记录
  }

  return {
    tasks,
    total: tasks.length,
    hasMore,
  };
}

/**
 * 获取 Tripo 任务详情
 */
export async function getTripoTaskDetail(taskId: string): Promise<TripoTask | null> {
  const provider = getTripoProvider();
  const client = provider.getClient();

  try {
    const response = await client.getTask(taskId);
    if (!response.data) {
      return null;
    }

    // 转换为 TripoTask 格式
    const task: TripoTask = {
      task_id: response.data.task_id,
      user_uuid: '',
      type: response.data.type,
      status: response.data.status,
      progress: response.data.progress || 0,
      prompt: response.data.prompt,
      output_model_url: response.data.output?.glb_url,
      output_thumbnail_url: response.data.output?.thumbnail_url,
      credits_used: response.data.credit_cost || 0,
      created_at: response.data.created_at || new Date().toISOString(),
      completed_at: response.data.completed_at,
      error_message: response.data.error,
    };

    return task;
  } catch (error: any) {
    console.error('Failed to get task detail:', error);

    if (error.message?.includes('not found')) {
      return null;
    }

    throw new Error(`Failed to get task detail: ${error.message}`);
  }
}

/**
 * 检查用户 Tripo 余额
 */
export async function checkTripoBalance(): Promise<{ balance: number; frozen: number }> {
  const provider = getTripoProvider();
  const client = provider.getClient();

  try {
    const response = await client.getBalance();
    return response.data;
  } catch (error: any) {
    console.error('Failed to check Tripo balance:', error);
    throw new Error(`Failed to check balance: ${error.message}`);
  }
}