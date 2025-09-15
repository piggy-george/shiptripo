import { getSupabaseClient } from "@/models/db";
import { TripoTask, TripoModel } from "@/types/tripo";

/**
 * 保存 Tripo 任务记录
 */
export async function saveTripoTask(task: Omit<TripoTask, 'id'>): Promise<TripoTask> {
  const client = getSupabaseClient();
  
  const { data, error } = await client
    .from('tripo_tasks')
    .insert([task])
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to save tripo task: ${error.message}`);
  }

  return data;
}

/**
 * 更新任务状态
 */
export async function updateTripoTaskStatus(
  taskId: string,
  updates: Partial<Pick<TripoTask, 'status' | 'progress' | 'output_model_url' | 'output_thumbnail_url' | 'completed_at' | 'error_message'>>
): Promise<void> {
  const client = getSupabaseClient();
  
  const { error } = await client
    .from('tripo_tasks')
    .update(updates)
    .eq('task_id', taskId);

  if (error) {
    throw new Error(`Failed to update task status: ${error.message}`);
  }
}

/**
 * 获取用户的任务列表
 */
export async function getUserTripoTasks(
  userUuid: string,
  limit: number = 20,
  offset: number = 0
): Promise<TripoTask[]> {
  const client = getSupabaseClient();
  
  const { data, error } = await client
    .from('tripo_tasks')
    .select('*')
    .eq('user_uuid', userUuid)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new Error(`Failed to get user tasks: ${error.message}`);
  }

  return data || [];
}

/**
 * 根据任务ID获取任务详情
 */
export async function getTripoTaskById(taskId: string): Promise<TripoTask | null> {
  const client = getSupabaseClient();
  
  const { data, error } = await client
    .from('tripo_tasks')
    .select('*')
    .eq('task_id', taskId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null; // 未找到记录
    }
    throw new Error(`Failed to get task: ${error.message}`);
  }

  return data;
}

/**
 * 保存 3D 模型到作品库
 */
export async function saveTripoModel(model: Omit<TripoModel, 'id'>): Promise<TripoModel> {
  const client = getSupabaseClient();
  
  const { data, error } = await client
    .from('tripo_models')
    .insert([model])
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to save tripo model: ${error.message}`);
  }

  return data;
}

/**
 * 获取用户的模型列表
 */
export async function getUserTripoModels(
  userUuid: string,
  limit: number = 20,
  offset: number = 0
): Promise<TripoModel[]> {
  const client = getSupabaseClient();
  
  const { data, error } = await client
    .from('tripo_models')
    .select('*')
    .eq('user_uuid', userUuid)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new Error(`Failed to get user models: ${error.message}`);
  }

  return data || [];
}

/**
 * 获取公开的模型列表（作品展示）
 */
export async function getPublicTripoModels(
  limit: number = 20,
  offset: number = 0
): Promise<TripoModel[]> {
  const client = getSupabaseClient();
  
  const { data, error } = await client
    .from('tripo_models')
    .select('*')
    .eq('is_public', true)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new Error(`Failed to get public models: ${error.message}`);
  }

  return data || [];
}

/**
 * 更新模型信息
 */
export async function updateTripoModel(
  modelId: string,
  updates: Partial<Pick<TripoModel, 'title' | 'description' | 'is_public' | 'tags' | 'likes' | 'views'>>
): Promise<void> {
  const client = getSupabaseClient();
  
  const { error } = await client
    .from('tripo_models')
    .update(updates)
    .eq('model_id', modelId);

  if (error) {
    throw new Error(`Failed to update model: ${error.message}`);
  }
}