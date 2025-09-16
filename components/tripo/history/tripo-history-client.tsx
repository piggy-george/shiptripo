"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, 
  Filter, 
  Grid3x3, 
  List, 
  Download, 
  Eye, 
  Trash2,
  Calendar,
  Box,
  Loader2,
  RefreshCw
} from "lucide-react";
import { TripoTask } from "@/types/tripo";
import { toast } from "sonner";
import ModelPreview from "../model-preview";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface TaskFilters {
  status?: string;
  type?: string;
  dateRange?: string;
  search?: string;
}

export default function TripoHistoryClient() {
  const [tasks, setTasks] = useState<TripoTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<any>(null);
  const [filters, setFilters] = useState<TaskFilters>({});
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [previewTask, setPreviewTask] = useState<TripoTask | null>(null);

  // 获取任务列表
  const fetchTasks = async (pageNum = 1, resetList = false) => {
    if (pageNum === 1) setLoading(true);

    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        pageSize: '20',
      });

      // 添加过滤参数
      if (filters.status) params.append('status', filters.status);
      if (filters.type) params.append('type', filters.type);
      if (filters.search) params.append('search', filters.search);


      const response = await fetch(`/api/tripo/tasks?${params}`);
      const result = await response.json();

      if (response.ok) {
        const newTasks = result.data.tasks;

        if (resetList || pageNum === 1) {
          setTasks(newTasks);
        } else {
          setTasks(prev => [...prev, ...newTasks]);
        }

        setHasMore(result.data.pagination.hasMore);
        setTotal(result.data.pagination.total || newTasks.length);
        setSummary(result.data.summary || null);
        setPage(pageNum);
      } else {
        throw new Error(result.message || '获取历史记录失败');
      }
    } catch (error: any) {
      console.error('Fetch tasks error:', error);
      toast.error(error.message || '获取历史记录失败');
    } finally {
      setLoading(false);
    }
  };

  // 加载更多
  const loadMore = () => {
    if (hasMore && !loading) {
      fetchTasks(page + 1);
    }
  };

  // 搜索和过滤
  const handleSearch = () => {
    setPage(1);
    fetchTasks(1, true);
  };

  // 下载模型
  const handleDownload = async (task: TripoTask) => {
    if (!task.output_model_url) {
      toast.error('模型文件不可用');
      return;
    }

    try {
      const link = document.createElement('a');
      link.href = task.output_model_url;
      link.download = `model_${task.task_id}.glb`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('模型下载开始');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('下载失败');
    }
  };

  // 预览模型
  const handlePreview = (task: TripoTask) => {
    setPreviewTask(task);
  };

  // 分享模型
  const handleShare = async (task: TripoTask) => {
    if (!task.output_model_url) {
      toast.error('模型文件不可用');
      return;
    }

    try {
      if (navigator.share) {
        await navigator.share({
          title: `3D 模型 - ${task.prompt || task.task_id}`,
          text: '查看这个AI生成的3D模型',
          url: task.output_model_url,
        });
      } else {
        await navigator.clipboard.writeText(task.output_model_url);
        toast.success('模型链接已复制到剪贴板');
      }
    } catch (error) {
      console.error('Share error:', error);
      toast.error('分享失败');
    }
  };

  // 删除任务（标记为删除）
  const handleDelete = async (taskId: string) => {
    if (!confirm('确定要删除这个任务吗？此操作无法撤销。')) {
      return;
    }

    try {
      const response = await fetch(`/api/tripo/task/${taskId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setTasks(prev => prev.filter(task => task.task_id !== taskId));
        toast.success('任务已删除');
      } else {
        throw new Error('删除失败');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('删除失败');
    }
  };

  // 获取状态显示信息
  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'success':
        return { label: '已完成', variant: 'default' as const, color: 'text-green-600' };
      case 'running':
        return { label: '生成中', variant: 'default' as const, color: 'text-blue-600' };
      case 'queued':
        return { label: '排队中', variant: 'secondary' as const, color: 'text-yellow-600' };
      case 'failed':
        return { label: '失败', variant: 'destructive' as const, color: 'text-red-600' };
      case 'cancelled':
        return { label: '已取消', variant: 'secondary' as const, color: 'text-gray-600' };
      default:
        return { label: status, variant: 'secondary' as const, color: 'text-gray-600' };
    }
  };

  // 获取类型显示信息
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

  // 格式化时间
  const formatTime = (timeStr: string) => {
    const date = new Date(timeStr);
    return date.toLocaleDateString('zh-CN');
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  return (
    <div className="space-y-6">
      {/* 统计信息 */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{summary.total}</div>
              <p className="text-xs text-muted-foreground">总任务数</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-green-600">{summary.byStatus?.success || 0}</div>
              <p className="text-xs text-muted-foreground">成功</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-red-600">{summary.byStatus?.failed || 0}</div>
              <p className="text-xs text-muted-foreground">失败</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-blue-600">{summary.byStatus?.running || 0}</div>
              <p className="text-xs text-muted-foreground">进行中</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 搜索和过滤器 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="h-5 w-5" />
            <span>筛选和搜索</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* 搜索框 */}
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索描述或任务ID..."
                value={filters.search || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                className="pl-10"
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>

            {/* 状态过滤 */}
            <Select
              value={filters.status || 'all'}
              onValueChange={(value) => setFilters(prev => ({ ...prev, status: value === 'all' ? undefined : value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="选择状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="success">已完成</SelectItem>
                <SelectItem value="running">生成中</SelectItem>
                <SelectItem value="queued">排队中</SelectItem>
                <SelectItem value="failed">失败</SelectItem>
                <SelectItem value="cancelled">已取消</SelectItem>
              </SelectContent>
            </Select>

            {/* 类型过滤 */}
            <Select
              value={filters.type || 'all'}
              onValueChange={(value) => setFilters(prev => ({ ...prev, type: value === 'all' ? undefined : value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="选择类型" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部类型</SelectItem>
                <SelectItem value="text_to_model">文本生成</SelectItem>
                <SelectItem value="image_to_model">图片生成</SelectItem>
                <SelectItem value="multiview_to_model">多视图生成</SelectItem>
              </SelectContent>
            </Select>

            {/* 搜索按钮 */}
            <Button onClick={handleSearch} className="w-full">
              <Search className="h-4 w-4 mr-2" />
              搜索
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 工具栏 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-sm text-muted-foreground">
            显示 {tasks.length} / {total || tasks.length} 个任务
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchTasks(1, true)}
          >
            <RefreshCw className="h-4 w-4 mr-1" />
            刷新
          </Button>
        </div>

        {/* 视图切换 */}
        <div className="flex items-center space-x-1 border rounded-lg p-1">
          <Button
            variant={viewMode === 'grid' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('grid')}
          >
            <Grid3x3 className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* 任务列表 */}
      {loading && tasks.length === 0 ? (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span className="ml-2">加载中...</span>
        </div>
      ) : tasks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center h-32 text-muted-foreground">
            <Box className="h-8 w-8 mb-2" />
            <p>还没有生成记录</p>
            <p className="text-sm">开始创建您的第一个 3D 模型吧！</p>
          </CardContent>
        </Card>
      ) : (
        <div className={
          viewMode === 'grid' 
            ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" 
            : "space-y-4"
        }>
          {tasks.map((task) => {
            const statusInfo = getStatusInfo(task.status);
            
            return viewMode === 'grid' ? (
              // 网格视图
              <Card key={task.task_id} className="overflow-hidden">
                <div className="aspect-square bg-muted relative group">
                  {task.output_thumbnail_url ? (
                    <img 
                      src={task.output_thumbnail_url} 
                      alt="3D模型缩略图"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <Box className="h-12 w-12 text-muted-foreground" />
                    </div>
                  )}
                  
                  {/* 悬浮操作按钮 */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handlePreview(task)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    {task.status === 'success' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleDownload(task)}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
                
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant={statusInfo.variant} className="text-xs">
                        {statusInfo.label}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatTime(task.created_at)}
                      </span>
                    </div>
                    
                    <p className="font-medium text-sm truncate">
                      {task.prompt || `${getTypeText(task.type)} 任务`}
                    </p>
                    
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{getTypeText(task.type)}</span>
                      <span>{task.credits_used} 积分</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              // 列表视图
              <Card key={task.task_id}>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-4">
                    {/* 缩略图 */}
                    <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0">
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
                        <Badge variant={statusInfo.variant} className="text-xs">
                          {statusInfo.label}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {getTypeText(task.type)}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {task.credits_used} 积分
                        </span>
                      </div>
                      
                      <p className="font-medium text-sm truncate">
                        {task.prompt || `${getTypeText(task.type)} 任务`}
                      </p>
                      
                      <p className="text-xs text-muted-foreground">
                        创建于 {formatTime(task.created_at)}
                      </p>
                    </div>

                    {/* 操作按钮 */}
                    <div className="flex items-center space-x-2 flex-shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handlePreview(task)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {task.status === 'success' && (
                        <Button
                          size="sm"
                          onClick={() => handleDownload(task)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* 加载更多按钮 */}
      {hasMore && !loading && tasks.length > 0 && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={loadMore}>
            加载更多
          </Button>
        </div>
      )}

      {/* 3D模型预览对话框 */}
      <Dialog open={!!previewTask} onOpenChange={() => setPreviewTask(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>3D 模型预览</DialogTitle>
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
  );
}