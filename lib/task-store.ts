/**
 * 简单的任务内存存储
 * 用于缓存从 Tripo API 查询过的任务
 */

interface StoredTask {
  task_id: string;
  user_uuid: string;
  type: string;
  status: string;
  progress: number;
  prompt?: string;
  output_model_url?: string;
  output_thumbnail_url?: string;
  credits_used: number;
  created_at: string;
  completed_at?: string | null;
  error_message?: string;
  metadata?: any;
  last_updated?: number; // 最后更新时间戳 - 可选，由addTask自动添加
}

class TaskStore {
  private tasks: Map<string, StoredTask> = new Map();
  private userTasks: Map<string, Set<string>> = new Map(); // user_uuid -> task_ids
  private maxAge = 5 * 60 * 1000; // 5分钟缓存

  /**
   * 添加或更新任务
   */
  addTask(task: StoredTask) {
    // 更新任务
    this.tasks.set(task.task_id, {
      ...task,
      last_updated: Date.now()
    });

    // 更新用户任务索引
    if (!this.userTasks.has(task.user_uuid)) {
      this.userTasks.set(task.user_uuid, new Set());
    }
    this.userTasks.get(task.user_uuid)!.add(task.task_id);
  }

  /**
   * 获取用户的所有任务
   */
  getUserTasks(userUuid: string, limit = 20, offset = 0): StoredTask[] {
    const userTaskIds = this.userTasks.get(userUuid);
    if (!userTaskIds || userTaskIds.size === 0) {
      return [];
    }

    const now = Date.now();
    const tasks: StoredTask[] = [];

    // 使用 Array.from 来避免 TypeScript 迭代器问题
    const taskIdArray = Array.from(userTaskIds);
    for (const taskId of taskIdArray) {
      const task = this.tasks.get(taskId);
      if (task && (!task.last_updated || now - task.last_updated < this.maxAge)) {
        tasks.push(task);
      }
    }

    // 按创建时间排序（最新的在前）
    tasks.sort((a, b) => {
      const timeA = new Date(a.created_at).getTime();
      const timeB = new Date(b.created_at).getTime();
      return timeB - timeA;
    });

    // 应用分页
    return tasks.slice(offset, offset + limit);
  }

  /**
   * 获取单个任务
   */
  getTask(taskId: string): StoredTask | null {
    const task = this.tasks.get(taskId);
    if (!task) return null;

    const now = Date.now();
    if (task.last_updated && now - task.last_updated > this.maxAge) {
      // 缓存过期
      this.tasks.delete(taskId);
      return null;
    }

    return task;
  }

  /**
   * 清理过期任务
   */
  cleanup() {
    const now = Date.now();
    const expiredTaskIds: string[] = [];

    // 使用 entries 和 Array.from 来避免 TypeScript 迭代器问题
    const taskEntries = Array.from(this.tasks.entries());
    for (const [taskId, task] of taskEntries) {
      if (task.last_updated && now - task.last_updated > this.maxAge) {
        expiredTaskIds.push(taskId);
      }
    }

    for (const taskId of expiredTaskIds) {
      const task = this.tasks.get(taskId);
      if (task) {
        // 从用户索引中移除
        const userTaskIds = this.userTasks.get(task.user_uuid);
        if (userTaskIds) {
          userTaskIds.delete(taskId);
          if (userTaskIds.size === 0) {
            this.userTasks.delete(task.user_uuid);
          }
        }
      }
      this.tasks.delete(taskId);
    }
  }

  /**
   * 获取存储的任务数量
   */
  getTaskCount(): number {
    return this.tasks.size;
  }
}

// 单例实例
export const taskStore = new TaskStore();

// 定期清理过期任务
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    taskStore.cleanup();
  }, 60000); // 每分钟清理一次
}