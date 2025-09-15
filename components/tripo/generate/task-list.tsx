"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Box,
  Download,
  Eye,
  MoreHorizontal,
  RefreshCw,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  X,
  AlertCircle
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { TripoTask } from "@/types/tripo";
import ModelPreview from "../model-preview";
import { useRealtimeTasks } from "@/hooks/use-realtime-tasks";
import { ErrorBoundary } from "@/components/error-boundary";
import { TaskListSkeleton, EmptyState } from "@/components/loading-states";
import { showSuccess, showError, showDownloadStatus, copyToClipboard } from "@/lib/toast-utils";

interface TaskListProps {
  onTaskUpdate?: (task: TripoTask) => void;
}

export default function TaskList({ onTaskUpdate }: TaskListProps) {
  const [previewTask, setPreviewTask] = useState<TripoTask | null>(null);
  
  const {
    tasks,
    loading,
    error,
    refreshing,
    handleRefresh,
    refreshTaskStatus,
  } = useRealtimeTasks({
    onTaskUpdate,
    pollingInterval: 5000, // 5秒轮询一次
    maxRetries: 3,
  });

  // 预览模型
  const handlePreview = (task: TripoTask) => {
    setPreviewTask(task);
  };

  // 下载模型
  const handleDownload = async (task: TripoTask) => {
    if (!task.output_model_url) {
      showError('模型文件不可用');
      return;
    }

    try {
      showDownloadStatus('start', `model_${task.task_id.slice(-8)}.glb`);
      
      // 创建下载链接
      const link = document.createElement('a');
      link.href = task.output_model_url;
      link.download = `model_${task.task_id}.glb`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // 短暂延迟后显示成功消息
      setTimeout(() => {
        showDownloadStatus('success', `model_${task.task_id.slice(-8)}.glb`);
      }, 1000);
    } catch (error) {
      console.error('Download error:', error);
      showDownloadStatus('error');
    }
  };

  // 分享模型
  const handleShare = async (task: TripoTask) => {
    if (!task.output_model_url) {
      showError('模型文件不可用');
      return;
    }

    try {
      if (navigator.share) {
        await navigator.share({
          title: `3D 模型 - ${task.prompt || task.task_id}`,
          text: '查看这个AI生成的3D模型',
          url: task.output_model_url,
        });
        showSuccess('分享成功');
      } else {
        // 复制链接到剪贴板
        await copyToClipboard(task.output_model_url, '模型链接已复制到剪贴板');
      }
    } catch (error) {
      console.error('Share error:', error);
      showError('分享失败', '请检查浏览器权限后重试');
    }
  };

  // 获取状态显示信息
  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'queued':
        return {
          icon: <Clock className="h-4 w-4" />,
          label: '排队中',
          variant: 'secondary' as const,
        };
      case 'running':
        return {
          icon: <Loader2 className="h-4 w-4 animate-spin" />,
          label: '生成中',
          variant: 'default' as const,
        };
      case 'success':
        return {
          icon: <CheckCircle className="h-4 w-4" />,
          label: '已完成',
          variant: 'default' as const,
        };
      case 'failed':
        return {
          icon: <XCircle className="h-4 w-4" />,
          label: '失败',
          variant: 'destructive' as const,
        };
      case 'cancelled':
        return {
          icon: <XCircle className="h-4 w-4" />,
          label: '已取消',
          variant: 'secondary' as const,
        };
      default:
        return {
          icon: <Clock className="h-4 w-4" />,
          label: '未知',
          variant: 'secondary' as const,
        };
    }
  };

  // 格式化时间
  const formatTime = (timeStr: string) => {
    const date = new Date(timeStr);
    return date.toLocaleString('zh-CN');
  };

  if (loading) {
    return (
      <ErrorBoundary>
        <TaskListSkeleton />
      </ErrorBoundary>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          {error}
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRefresh}
            className="ml-2"
          >
            重试
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (tasks.length === 0) {
    return (
      <EmptyState
        icon={Box}
        title="还没有生成任务"
        description="开始创建您的第一个 3D 模型吧！"
        action={
          <Button onClick={() => window.location.href = '/tripo/generate'}>
            开始生成
          </Button>
        }
      />
    );
  }

  return (
    <ErrorBoundary>
      <div className="space-y-4">
        {/* 操作栏 */}
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-medium">
            任务列表 ({tasks.length})
          </h3>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRefresh}
            disabled={refreshing}
          >
            {refreshing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span className="ml-1">刷新</span>
          </Button>
        </div>

      {/* 任务列表 */}
      <div className="space-y-3">
        {tasks.map((task) => {
          const statusInfo = getStatusInfo(task.status);
          
          return (
            <Card key={task.task_id} className="overflow-hidden">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  {/* 左侧：缩略图和信息 */}
                  <div className="flex items-center space-x-4">
                    {/* 缩略图 */}
                    <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center overflow-hidden">
                      {task.output_thumbnail_url ? (
                        <img 
                          src={task.output_thumbnail_url} 
                          alt="3D模型缩略图"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Box className="h-8 w-8 text-muted-foreground" />
                      )}
                    </div>
                    
                    {/* 任务信息 */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <Badge variant={statusInfo.variant} className="flex items-center space-x-1">
                          {statusInfo.icon}
                          <span>{statusInfo.label}</span>
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {task.credits_used} 积分
                        </Badge>
                      </div>
                      
                      <p className="font-medium text-sm truncate">
                        {task.prompt || `${task.type} 任务`}
                      </p>
                      
                      <p className="text-xs text-muted-foreground">
                        创建于 {formatTime(task.created_at)}
                      </p>
                      
                      {/* 进度条 */}
                      {(task.status === 'running' || task.status === 'queued') && (
                        <div className="mt-2">
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span>进度</span>
                            <span>{task.progress}%</span>
                          </div>
                          <Progress value={task.progress} className="h-1" />
                        </div>
                      )}
                      
                      {/* 错误信息 */}
                      {task.status === 'failed' && task.error_message && (
                        <p className="text-xs text-destructive mt-1">
                          {task.error_message}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* 右侧：操作按钮 */}
                  <div className="flex items-center space-x-2">
                    {task.status === 'success' && (
                      <>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handlePreview(task)}
                        >
                          <Eye className="h-4 w-4" />
                          <span className="ml-1 hidden sm:inline">预览</span>
                        </Button>
                        <Button 
                          size="sm" 
                          onClick={() => handleDownload(task)}
                        >
                          <Download className="h-4 w-4" />
                          <span className="ml-1 hidden sm:inline">下载</span>
                        </Button>
                      </>
                    )}
                    
                    {(task.status === 'running' || task.status === 'queued') && (
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => refreshTaskStatus(task.task_id)}
                      >
                        <RefreshCw className="h-4 w-4" />
                        <span className="ml-1 hidden sm:inline">刷新</span>
                      </Button>
                    )}

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem 
                          onClick={() => refreshTaskStatus(task.task_id)}
                        >
                          刷新状态
                        </DropdownMenuItem>
                        {task.status === 'success' && (
                          <>
                            <DropdownMenuItem 
                              onClick={() => handlePreview(task)}
                            >
                              预览模型
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleDownload(task)}
                            >
                              下载模型
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleShare(task)}
                            >
                              分享模型
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 3D模型预览对话框 */}
      <Dialog open={!!previewTask} onOpenChange={() => setPreviewTask(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>3D 模型预览</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPreviewTask(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>
          
          {previewTask && (
            <ModelPreview
              task={previewTask}
              onDownload={handleDownload}
              onShare={handleShare}
            />
          )}
        </DialogContent>
      </Dialog>
      </div>
    </ErrorBoundary>
  );
}