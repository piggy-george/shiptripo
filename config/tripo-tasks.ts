/**
 * Tripo 任务配置
 * 管理所有需要跟踪的任务ID
 */

export interface TrackedTask {
  task_id: string;
  description?: string;
  created_date?: string;
}

// 所有需要跟踪的任务ID
export const TRACKED_TASK_IDS: TrackedTask[] = [
  {
    task_id: 'e40d3bc9-6372-4a95-9631-030314f4fd3a',
    description: '第一个多视图生成任务',
    created_date: '2025-09-16',
  },
  {
    task_id: '259fcbea-adde-4c69-9827-090a660e0901',
    description: '第二个多视图生成任务',
    created_date: '2025-09-16',
  },
  // 可以在这里添加更多任务ID
];

// 获取所有任务ID列表
export function getAllTaskIds(): string[] {
  return TRACKED_TASK_IDS.map(task => task.task_id);
}

// 检查是否是跟踪的任务
export function isTrackedTask(taskId: string): boolean {
  return TRACKED_TASK_IDS.some(task => task.task_id === taskId);
}