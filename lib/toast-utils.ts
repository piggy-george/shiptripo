import { toast } from "sonner";
import { CheckCircle, XCircle, AlertCircle, Info, Loader2 } from "lucide-react";
import React from "react";

// 成功通知
export const showSuccess = (message: string, description?: string) => {
  toast.success(message, {
    description,
    icon: React.createElement(CheckCircle),
    duration: 4000,
  });
};

// 错误通知  
export const showError = (message: string, description?: string) => {
  toast.error(message, {
    description,
    icon: React.createElement(XCircle),
    duration: 6000,
  });
};

// 警告通知
export const showWarning = (message: string, description?: string) => {
  toast.warning(message, {
    description,
    icon: React.createElement(AlertCircle),
    duration: 5000,
  });
};

// 信息通知
export const showInfo = (message: string, description?: string) => {
  toast.info(message, {
    description,
    icon: React.createElement(Info),
    duration: 4000,
  });
};

// 加载通知（返回dismiss函数）
export const showLoading = (message: string, description?: string) => {
  return toast.loading(message, {
    description,
    icon: React.createElement(Loader2),
  });
};

// 进度通知
export const showProgress = (message: string, progress: number) => {
  return toast.loading(message, {
    description: `进度: ${progress}%`,
    icon: React.createElement(Loader2),
  });
};

// 任务状态通知
export const showTaskStatus = (status: string, taskId: string, details?: string) => {
  const taskIdShort = taskId.slice(-8);
  
  switch (status) {
    case 'success':
      showSuccess('模型生成完成', `任务 ${taskIdShort} 已成功完成${details ? ': ' + details : ''}`);
      break;
    case 'failed':
      showError('模型生成失败', `任务 ${taskIdShort} 生成失败${details ? ': ' + details : ''}`);
      break;
    case 'cancelled':
      showWarning('任务已取消', `任务 ${taskIdShort} 已被取消`);
      break;
    case 'running':
      showInfo('开始生成模型', `任务 ${taskIdShort} 正在处理中...`);
      break;
    case 'queued':
      showInfo('任务已加入队列', `任务 ${taskIdShort} 正在排队等待处理`);
      break;
    default:
      showInfo('任务状态更新', `任务 ${taskIdShort} 状态: ${status}`);
  }
};

// API错误处理
export const handleApiError = (error: any, defaultMessage = '操作失败') => {
  const message = error?.message || error?.response?.data?.message || defaultMessage;
  
  if (error?.response?.status === 401) {
    showError('登录已过期', '请重新登录后继续操作');
  } else if (error?.response?.status === 403) {
    showError('权限不足', '您没有权限执行此操作');
  } else if (error?.response?.status === 429) {
    showError('请求过于频繁', '请稍后再试');
  } else if (error?.response?.status >= 500) {
    showError('服务器错误', '服务暂时不可用，请稍后重试');
  } else {
    showError(message);
  }
};

// 复制到剪贴板
export const copyToClipboard = async (text: string, successMessage = '已复制到剪贴板') => {
  try {
    await navigator.clipboard.writeText(text);
    showSuccess(successMessage);
    return true;
  } catch (error) {
    showError('复制失败', '请手动复制内容');
    return false;
  }
};

// 文件下载通知
export const showDownloadStatus = (status: 'start' | 'success' | 'error', fileName?: string) => {
  switch (status) {
    case 'start':
      showInfo('开始下载', fileName ? `正在下载 ${fileName}` : '文件下载已开始');
      break;
    case 'success':
      showSuccess('下载完成', fileName ? `${fileName} 下载成功` : '文件下载成功');
      break;
    case 'error':
      showError('下载失败', '请检查网络连接后重试');
      break;
  }
};

// 批量操作通知
export const showBatchOperation = (
  operation: string,
  total: number,
  success: number,
  failed: number
) => {
  if (failed === 0) {
    showSuccess(`${operation}完成`, `成功处理 ${success} 个项目`);
  } else if (success === 0) {
    showError(`${operation}失败`, `${failed} 个项目处理失败`);
  } else {
    showWarning(`${operation}部分完成`, `成功 ${success} 个，失败 ${failed} 个`);
  }
};

// 积分相关通知
export const showCreditStatus = (action: 'insufficient' | 'consumed' | 'refunded', amount?: number) => {
  switch (action) {
    case 'insufficient':
      showWarning('积分不足', '请充值后继续使用');
      break;
    case 'consumed':
      showInfo('积分已扣除', amount ? `消耗了 ${amount} 积分` : '积分已扣除');
      break;
    case 'refunded':
      showSuccess('积分已退还', amount ? `退还了 ${amount} 积分` : '积分已退还');
      break;
  }
};