"use client";

import React, { Suspense, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Download, 
  Share2, 
  Eye,
  Clock,
  FileText,
  Box
} from "lucide-react";
import { TripoTask } from "@/types/tripo";
import { toast } from "sonner";
import ModelViewer3D from "./model-viewer-3d";

interface ModelPreviewProps {
  task: TripoTask;
  onDownload?: (task: TripoTask) => void;
  onShare?: (task: TripoTask) => void;
}

export default function ModelPreview({ task, onDownload, onShare }: ModelPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // 状态颜色映射
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-500';
      case 'running':
        return 'bg-blue-500';
      case 'queued':
        return 'bg-yellow-500';
      case 'failed':
        return 'bg-red-500';
      case 'cancelled':
        return 'bg-gray-500';
      default:
        return 'bg-gray-500';
    }
  };

  // 状态文本映射
  const getStatusText = (status: string) => {
    switch (status) {
      case 'success':
        return '生成成功';
      case 'running':
        return '生成中';
      case 'queued':
        return '排队中';
      case 'failed':
        return '生成失败';
      case 'cancelled':
        return '已取消';
      default:
        return status;
    }
  };

  // 任务类型文本映射
  const getTypeText = (type: string) => {
    switch (type) {
      case 'text_to_model':
        return '文本生成';
      case 'image_to_model':
        return '图片生成';
      case 'multiview_to_model':
        return '多视图生成';
      default:
        return type;
    }
  };

  // 处理下载
  const handleDownload = () => {
    if (task.status !== 'success' || !task.output_model_url) {
      toast.error('模型还未生成完成或生成失败');
      return;
    }
    onDownload?.(task);
  };

  // 处理分享
  const handleShare = () => {
    if (task.status !== 'success') {
      toast.error('只能分享已成功生成的模型');
      return;
    }
    onShare?.(task);
  };

  // 渲染3D预览
  const render3DPreview = () => {
    const isLoading = task.status === 'running' || task.status === 'queued';
    const hasError = task.status === 'failed';
    const isSuccess = task.status === 'success' && task.output_model_url;

    return (
      <ModelViewer3D
        modelUrl={isSuccess ? task.output_model_url : undefined}
        posterUrl={task.output_thumbnail_url}
        loading={isLoading}
        error={hasError ? task.error_message || '模型生成失败' : undefined}
        className="w-full"
      />
    );
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center space-x-2">
            <Box className="h-5 w-5" />
            <span>3D 模型预览</span>
          </CardTitle>
          <div className="flex items-center space-x-2">
            <Badge variant="outline" className="text-xs">
              {getTypeText(task.type)}
            </Badge>
            <div className="flex items-center space-x-1">
              <div className={`w-2 h-2 rounded-full ${getStatusColor(task.status)}`} />
              <span className="text-sm text-muted-foreground">{getStatusText(task.status)}</span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* 3D模型预览区域 */}
        <div className="space-y-2">
          {render3DPreview()}
        </div>

        {/* 模型信息 */}
        <div className="space-y-3">
          <Separator />
          
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>创建时间</span>
              </div>
              <p className="text-sm">
                {new Date(task.created_at).toLocaleString('zh-CN')}
              </p>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-muted-foreground">
                <Eye className="h-4 w-4" />
                <span>积分消耗</span>
              </div>
              <p className="text-sm font-medium">
                {task.credits_used} 积分
              </p>
            </div>
          </div>

          {/* 提示词或描述 */}
          {task.prompt && (
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-muted-foreground">
                <FileText className="h-4 w-4" />
                <span>生成描述</span>
              </div>
              <p className="text-sm bg-muted/50 p-2 rounded text-muted-foreground">
                {task.prompt}
              </p>
            </div>
          )}

          {/* 错误信息 */}
          {task.status === 'failed' && task.error_message && (
            <div className="space-y-2">
              <div className="text-red-600 text-sm font-medium">错误信息</div>
              <p className="text-sm text-red-600 bg-red-50 p-2 rounded">
                {task.error_message}
              </p>
            </div>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="flex justify-between items-center pt-2">
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              disabled={task.status !== 'success'}
              className="flex items-center space-x-1"
            >
              <Download className="h-4 w-4" />
              <span>下载</span>
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleShare}
              disabled={task.status !== 'success'}
              className="flex items-center space-x-1"
            >
              <Share2 className="h-4 w-4" />
              <span>分享</span>
            </Button>
          </div>

          {/* 进度条（仅在运行时显示） */}
          {(task.status === 'running' || task.status === 'queued') && (
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${task.progress}%` }}
                />
              </div>
              <span>{task.progress}%</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}