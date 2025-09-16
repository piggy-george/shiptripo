import { useState, useEffect, useRef, useCallback } from 'react';
import { TripoTask } from '@/types/tripo';

interface UseRealtimeTasksProps {
  onTaskUpdate?: (task: TripoTask) => void;
  pollingInterval?: number; // 轮询间隔，默认5秒
  maxRetries?: number; // 最大重试次数
}

export function useRealtimeTasks({
  onTaskUpdate,
  pollingInterval = 5000,
  maxRetries = 3
}: UseRealtimeTasksProps = {}) {
  const [tasks, setTasks] = useState<TripoTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  
  const retryCountRef = useRef<Record<string, number>>({});
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // 获取任务列表
  const fetchTasks = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError(null);

    // 取消之前的请求
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('/api/tripo/tasks', {
        signal: abortControllerRef.current.signal,
      });
      
      const result = await response.json();

      if (response.ok && result.data) {
        // 确保 tasks 存在，如果不存在则使用空数组
        const taskList = result.data.tasks || [];
        setTasks(taskList);
        setError(null);
      } else {
        throw new Error(result.message || '获取任务列表失败');
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Fetch tasks error:', err);
        setError(err.message || '获取任务列表失败');
      }
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  // 刷新单个任务状态
  const refreshTaskStatus = useCallback(async (taskId: string) => {
    // 检查重试次数
    if ((retryCountRef.current[taskId] || 0) >= maxRetries) {
      return null;
    }

    try {
      const response = await fetch(`/api/tripo/task/${taskId}`);
      const result = await response.json();

      if (response.ok) {
        const updatedTask = result.data;
        
        setTasks(prev => 
          prev.map(task => 
            task.task_id === taskId ? updatedTask : task
          )
        );

        // 重置重试计数
        delete retryCountRef.current[taskId];

        if (onTaskUpdate) {
          onTaskUpdate(updatedTask);
        }

        return updatedTask;
      } else {
        throw new Error(result.message || '刷新任务状态失败');
      }
    } catch (error) {
      console.error(`Refresh task ${taskId} error:`, error);
      
      // 增加重试计数
      retryCountRef.current[taskId] = (retryCountRef.current[taskId] || 0) + 1;
      
      return null;
    }
  }, [onTaskUpdate, maxRetries]);

  // 手动刷新所有任务
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchTasks(false);
    setRefreshing(false);
  }, [fetchTasks]);

  // 添加新任务到列表
  const addTask = useCallback((newTask: TripoTask) => {
    setTasks(prev => [newTask, ...prev]);
  }, []);

  // 智能轮询：只轮询正在进行的任务
  useEffect(() => {
    const pollActiveTasks = () => {
      const activeTasks = tasks.filter(task => 
        task.status === 'queued' || task.status === 'running'
      );

      // 如果有正在进行的任务，轮询它们的状态
      if (activeTasks.length > 0) {
        activeTasks.forEach(task => {
          // 只有重试次数未超限的任务才继续轮询
          if ((retryCountRef.current[task.task_id] || 0) < maxRetries) {
            refreshTaskStatus(task.task_id);
          }
        });
      }
    };

    // 清除之前的定时器
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    // 只有在有正在进行的任务时才设置定时器
    const activeTasks = tasks.filter(task =>
      task && task.status && (task.status === 'queued' || task.status === 'running')
    );

    if (activeTasks.length > 0) {
      intervalRef.current = setInterval(pollActiveTasks, pollingInterval);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [tasks, pollingInterval, refreshTaskStatus, maxRetries]);

  // 组件卸载时清理
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // 初始化时获取任务列表
  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return {
    tasks,
    loading,
    error,
    refreshing,
    fetchTasks,
    refreshTaskStatus,
    handleRefresh,
    addTask,
  };
}