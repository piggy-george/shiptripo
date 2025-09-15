"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, Box, Sparkles, Zap } from "lucide-react";

// 通用加载器
export function LoadingSpinner({ size = "md", text }: { size?: "sm" | "md" | "lg"; text?: string }) {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-6 w-6", 
    lg: "h-8 w-8"
  };

  return (
    <div className="flex items-center justify-center space-x-2">
      <Loader2 className={`${sizeClasses[size]} animate-spin text-primary`} />
      {text && <span className="text-sm text-muted-foreground">{text}</span>}
    </div>
  );
}

// 页面级加载
export function PageLoading({ message = "加载中..." }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
      <div className="relative">
        <div className="absolute inset-0 animate-ping">
          <Sparkles className="h-8 w-8 text-primary/50" />
        </div>
        <Sparkles className="h-8 w-8 text-primary" />
      </div>
      <div className="text-center space-y-2">
        <h3 className="font-medium">{message}</h3>
        <p className="text-sm text-muted-foreground">请稍候片刻...</p>
      </div>
    </div>
  );
}

// 任务列表骨架屏
export function TaskListSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-4">
            <div className="flex items-center space-x-4">
              <Skeleton className="w-16 h-16 rounded-lg" />
              <div className="flex-1 space-y-2">
                <div className="flex items-center space-x-2">
                  <Skeleton className="w-16 h-5" />
                  <Skeleton className="w-12 h-5" />
                </div>
                <Skeleton className="w-3/4 h-4" />
                <Skeleton className="w-1/2 h-3" />
              </div>
              <div className="flex space-x-2">
                <Skeleton className="w-16 h-8" />
                <Skeleton className="w-16 h-8" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// 模型卡片骨架屏（网格视图）
export function ModelCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <Skeleton className="aspect-square w-full" />
      <CardContent className="p-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Skeleton className="w-16 h-5" />
            <Skeleton className="w-12 h-4" />
          </div>
          <Skeleton className="w-full h-4" />
          <div className="flex items-center justify-between">
            <Skeleton className="w-20 h-3" />
            <Skeleton className="w-16 h-3" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// 表单加载状态
export function FormLoading({ message = "处理中" }: { message?: string }) {
  return (
    <div className="flex items-center justify-center py-8">
      <div className="text-center space-y-3">
        <div className="relative mx-auto w-12 h-12">
          <div className="absolute inset-0 animate-spin">
            <Zap className="h-12 w-12 text-primary" />
          </div>
        </div>
        <div className="space-y-1">
          <p className="font-medium">{message}</p>
          <p className="text-sm text-muted-foreground">正在处理您的请求...</p>
        </div>
      </div>
    </div>
  );
}

// 3D模型加载状态
export function ModelLoading({ progress }: { progress?: number }) {
  return (
    <div className="flex flex-col items-center justify-center h-64 text-muted-foreground bg-gradient-to-br from-blue-50 to-indigo-100 rounded-lg">
      <div className="relative mb-4">
        <div className="absolute inset-0 animate-pulse">
          <Box className="h-12 w-12 text-primary/30" />
        </div>
        <Box className="h-12 w-12 text-primary animate-bounce" />
      </div>
      
      <div className="text-center space-y-2">
        <p className="font-medium">生成中</p>
        {progress !== undefined ? (
          <div className="space-y-1">
            <p className="text-sm">进度: {progress}%</p>
            <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <p className="text-sm">正在处理您的模型...</p>
        )}
      </div>
    </div>
  );
}

// 文件上传加载状态
export function FileUploadLoading({ fileName, progress }: { fileName?: string; progress?: number }) {
  return (
    <div className="border-2 border-dashed border-primary/50 rounded-lg p-6 text-center">
      <div className="space-y-3">
        <div className="mx-auto w-8 h-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
        
        <div className="space-y-1">
          <p className="font-medium">上传中</p>
          {fileName && (
            <p className="text-sm text-muted-foreground truncate max-w-48">
              {fileName}
            </p>
          )}
        </div>

        {progress !== undefined && (
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">{progress}%</p>
            <div className="w-full h-1 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// 空状态组件
export function EmptyState({ 
  icon: Icon = Box, 
  title = "暂无数据", 
  description,
  action 
}: {
  icon?: any;
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-4 p-3 bg-muted/50 rounded-full">
        <Icon className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="font-medium text-lg mb-2">{title}</h3>
      {description && (
        <p className="text-muted-foreground text-sm mb-4 max-w-sm">
          {description}
        </p>
      )}
      {action}
    </div>
  );
}