"use client";

import React, { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Loader2, Upload, X, Info, Layers3, CheckCircle, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { TripoTask } from "@/types/tripo";
import { toast } from "sonner";

interface MultiviewTo3DFormProps {
  onTaskCreated: (task: TripoTask) => void;
  disabled?: boolean;
  userCredits: {
    left_credits: number;
    is_recharged?: boolean;
    is_pro?: boolean;
  };
}

interface FormData {
  quality: 'standard' | 'high';
  style: string;
  quad: boolean;
  smartLowPoly: boolean;
}

interface UploadedFile {
  file: File;
  preview: string;
  position: 'front' | 'right' | 'back' | 'left';
  status?: 'pending' | 'uploading' | 'success' | 'error';
  token?: string;
  error?: string;
}

export default function MultiviewTo3DForm({ onTaskCreated, disabled, userCredits }: MultiviewTo3DFormProps) {
  const [loading, setLoading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [estimatedCredits, setEstimatedCredits] = useState(30);
  const [uploadingPositions, setUploadingPositions] = useState<Set<string>>(new Set());
  const fileInputRefs = {
    front: useRef<HTMLInputElement>(null),
    right: useRef<HTMLInputElement>(null),
    back: useRef<HTMLInputElement>(null),
    left: useRef<HTMLInputElement>(null),
  };

  const { handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    defaultValues: {
      quality: 'standard',
      style: 'default',
      quad: false,
      smartLowPoly: false,
    }
  });

  const quality = watch('quality');
  const style = watch('style');
  const quad = watch('quad');
  const smartLowPoly = watch('smartLowPoly');

  // 计算预估积分
  const updateEstimatedCredits = () => {
    let credits = quality === 'standard' ? 30 : 60; // 多视图生成基础积分
    
    if (style !== 'default') {
      credits += 5; // 风格
    }
    
    if (quad) {
      credits += 5; // 四边面
    }
    
    if (smartLowPoly) {
      credits += 10; // 智能低面数
    }

    setEstimatedCredits(credits);
  };

  // 监听参数变化
  React.useEffect(() => {
    updateEstimatedCredits();
  }, [quality, style, quad, smartLowPoly]);

  // 获取特定位置的文件
  const getFileByPosition = (position: 'front' | 'right' | 'back' | 'left') => {
    return uploadedFiles.find(f => f.position === position);
  };

  // 处理文件选择
  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>, position: 'front' | 'right' | 'back' | 'left') => {
    const file = event.target.files?.[0];
    if (!file) return;

    // 验证文件类型
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error("不支持的文件类型，请上传 JPG、PNG 或 WebP 格式的图片");
      return;
    }

    // 验证文件大小 (建议2MB以内，最大20MB)
    const maxSize = 20 * 1024 * 1024;
    const recommendedSize = 2 * 1024 * 1024;

    if (file.size > maxSize) {
      toast.error("文件大小超过限制，请选择小于 20MB 的文件");
      return;
    }

    const fileSizeMB = (file.size / 1024 / 1024).toFixed(2);

    if (file.size > recommendedSize) {
      toast.warning(`文件较大(${fileSizeMB}MB)，建议压缩到2MB以内以获得更好的上传速度`);
    }

    // 显示文件信息
    console.log(`选择文件: ${position} - ${file.name} (${fileSizeMB}MB)`);

    // 移除该位置的旧文件
    const newFiles = uploadedFiles.filter(f => f.position !== position);

    // 创建预览 URL
    const preview = URL.createObjectURL(file);

    // 添加新文件
    const newFile: UploadedFile = {
      file,
      preview,
      position,
      status: 'pending',
    };

    setUploadedFiles([...newFiles, newFile]);

    // 延迟100ms再上传，避免同时触发太多上传
    setTimeout(() => {
      uploadSingleFile(file, position);
    }, uploadingPositions.size * 500); // 根据当前上传数量延迟
  };

  // 上传单个文件
  const uploadSingleFile = async (file: File, position: 'front' | 'right' | 'back' | 'left') => {
    // 更新状态为上传中
    setUploadedFiles(prev => prev.map(f =>
      f.position === position ? { ...f, status: 'uploading' } : f
    ));
    setUploadingPositions(prev => new Set(prev).add(position));

    const positionLabels: Record<string, string> = {
      front: '正面',
      right: '右侧',
      back: '背面',
      left: '左侧'
    };

    const fileSizeMB = (file.size / 1024 / 1024).toFixed(2);
    toast.info(`正在上传${positionLabels[position]}视图 (${fileSizeMB}MB)，请耐心等待...`);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/tripo/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || '上传失败');
      }

      const result = await response.json();

      // 检查响应格式
      if (!result || !result.data) {
        throw new Error('上传响应格式错误');
      }

      const token = result.data.image_token || result.data.file_token;

      if (!token) {
        throw new Error('未返回上传令牌');
      }

      // 更新状态为成功
      setUploadedFiles(prev => prev.map(f =>
        f.position === position ? { ...f, status: 'success', token, error: undefined } : f
      ));

      const positionLabels: Record<string, string> = {
        front: '正面',
        right: '右侧',
        back: '背面',
        left: '左侧'
      };

      toast.success(`${positionLabels[position]} 视图上传成功`);
    } catch (error: any) {
      // 更新状态为错误
      setUploadedFiles(prev => prev.map(f =>
        f.position === position ? { ...f, status: 'error', error: error.message } : f
      ));

      const positionLabels: Record<string, string> = {
        front: '正面',
        right: '右侧',
        back: '背面',
        left: '左侧'
      };
      toast.error(`${positionLabels[position]} 视图上传失败: ${error.message}`);
    } finally {
      setUploadingPositions(prev => {
        const newSet = new Set(prev);
        newSet.delete(position);
        return newSet;
      });
    }
  };

  // 移除特定位置的文件
  const removeFile = (position: 'front' | 'right' | 'back' | 'left') => {
    const fileToRemove = getFileByPosition(position);
    if (fileToRemove) {
      URL.revokeObjectURL(fileToRemove.preview);
    }
    
    setUploadedFiles(files => files.filter(f => f.position !== position));
    
    if (fileInputRefs[position].current) {
      fileInputRefs[position].current!.value = '';
    }
  };

  // 提交表单
  const onSubmit = async (data: FormData) => {
    if (uploadedFiles.length !== 4) {
      toast.error("请上传所有 4 个角度的图片（正面、右侧、背面、左侧）");
      return;
    }

    // 检查是否所有文件都上传成功
    const failedUploads = uploadedFiles.filter(f => f.status !== 'success');
    if (failedUploads.length > 0) {
      const positions = failedUploads.map(f => f.position).join(', ');
      toast.error(`请等待以下视图上传完成: ${positions}`);
      return;
    }

    if (userCredits.left_credits < estimatedCredits) {
      toast.error("积分不足，请先充值");
      return;
    }

    setLoading(true);

    try {
      // 使用已经上传成功的 token，按照 Tripo API 要求的顺序排列（前、右、后、左）
      const orderedTokens = ['front', 'right', 'back', 'left'].map(pos => {
        const file = uploadedFiles.find(f => f.position === pos);
        if (!file || !file.token) throw new Error(`${pos} 视图未上传成功`);
        return file.token;
      });

      // 创建生成任务
      const generateResponse = await fetch('/api/tripo/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'multiview_to_model',
          file_token: orderedTokens, // 多视图需要传递数组
          model_version: 'v2.5-20250123',
          texture: true,
          pbr: true,
          face_limit: quality === 'standard' ? 10000 : 30000,
          texture_quality: quality === 'standard' ? 'standard' : 'detailed',
          style: data.style === 'default' ? undefined : data.style,
          quad: data.quad,
          smart_low_poly: data.smartLowPoly,
        }),
      });

      const result = await generateResponse.json();

      if (!generateResponse.ok) {
        throw new Error(result.message || '生成失败');
      }

      onTaskCreated(result.data);
      toast.success('任务创建成功，正在生成中...');
      
      // 重置表单
      uploadedFiles.forEach(file => URL.revokeObjectURL(file.preview));
      setUploadedFiles([]);
      Object.values(fileInputRefs).forEach(ref => {
        if (ref.current) ref.current.value = '';
      });
      
    } catch (error: any) {
      console.error('Generate error:', error);
      toast.error(error.message || '生成失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  // 渲染单个视图上传框
  const renderViewUpload = (position: 'front' | 'right' | 'back' | 'left', label: string) => {
    const file = getFileByPosition(position);
    const positionLabels = {
      front: '正面',
      right: '右侧',
      back: '背面',
      left: '左侧'
    };

    return (
      <div className="space-y-2">
        <Label className="text-sm font-medium">{positionLabels[position]}</Label>
        {!file ? (
          <div
            className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-4 text-center hover:border-muted-foreground/50 transition-colors cursor-pointer h-32 flex flex-col items-center justify-center"
            onClick={() => fileInputRefs[position].current?.click()}
          >
            <Upload className="h-6 w-6 mb-2 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">点击上传</p>
            <input
              ref={fileInputRefs[position]}
              type="file"
              accept="image/*"
              onChange={(e) => handleFileSelect(e, position)}
              className="hidden"
            />
          </div>
        ) : (
          <div className="relative">
            <div className={`border rounded-lg p-2 ${
              file.status === 'error' ? 'border-red-500' :
              file.status === 'success' ? 'border-green-500' :
              file.status === 'uploading' ? 'border-blue-500 animate-pulse' : ''
            }`}>
              <img
                src={file.preview}
                alt={`${positionLabels[position]}视图`}
                className="w-full h-24 object-cover rounded"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => removeFile(position)}
                className="absolute top-1 right-1 h-6 w-6 p-0"
                disabled={file.status === 'uploading'}
              >
                <X className="h-3 w-3" />
              </Button>

              {/* 状态指示器 */}
              {file.status === 'uploading' && (
                <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                  <Loader2 className="h-6 w-6 text-white animate-spin" />
                </div>
              )}
              {file.status === 'success' && (
                <div className="absolute bottom-1 left-1">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                </div>
              )}
              {file.status === 'error' && (
                <div className="absolute bottom-1 left-1">
                  <AlertCircle className="h-5 w-5 text-red-500" />
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1 truncate">
              {file.status === 'error' ? file.error : file.file.name}
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* 多视图上传说明 */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          请上传物体的 4 个角度图片：正面、右侧、背面、左侧。确保每个角度的拍摄距离和光照条件尽量一致，以获得最佳的重建效果。
        </AlertDescription>
      </Alert>

      {/* 文件上传区域 */}
      <div className="space-y-4">
        <Label>上传多视图图片 * (需要4张)</Label>
        
        <div className="grid grid-cols-2 gap-4">
          {renderViewUpload('front', '正面')}
          {renderViewUpload('right', '右侧')}
          {renderViewUpload('back', '背面')}
          {renderViewUpload('left', '左侧')}
        </div>

        {/* 上传进度指示 */}
        <div className="flex justify-center space-x-4">
          <Badge variant={uploadedFiles.length === 4 ? "default" : "secondary"}>
            已选择: {uploadedFiles.length}/4 张图片
          </Badge>
          {uploadedFiles.length > 0 && (
            <Badge variant={
              uploadedFiles.every(f => f.status === 'success') ? "default" :
              uploadedFiles.some(f => f.status === 'error') ? "destructive" : "secondary"
            }>
              成功上传: {uploadedFiles.filter(f => f.status === 'success').length}/4
            </Badge>
          )}
        </div>
      </div>

      {/* 质量选择 */}
      <div className="space-y-4">
        <Label>模型质量</Label>
        <RadioGroup 
          value={quality} 
          onValueChange={(value) => setValue('quality', value as 'standard' | 'high')}
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="standard" id="mv-standard" />
            <Label htmlFor="mv-standard" className="flex items-center space-x-2">
              <span>标准质量</span>
              <Badge variant="secondary">30积分</Badge>
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="high" id="mv-high" />
            <Label htmlFor="mv-high" className="flex items-center space-x-2">
              <span>高质量</span>
              <Badge variant="default">60积分</Badge>
              <Badge variant="outline" className="text-xs">更多细节</Badge>
            </Label>
          </div>
        </RadioGroup>
      </div>

      {/* 高级选项 */}
      <Accordion type="single" collapsible>
        <AccordionItem value="advanced">
          <AccordionTrigger>高级选项</AccordionTrigger>
          <AccordionContent className="space-y-4">
            {/* 风格选择 */}
            <div className="space-y-2">
              <Label>风格预设</Label>
              <Select value={style} onValueChange={(value) => setValue('style', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="选择风格" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">默认风格</SelectItem>
                  <SelectItem value="person:person2cartoon">卡通人物 (+5积分)</SelectItem>
                  <SelectItem value="object:clay">粘土风格 (+5积分)</SelectItem>
                  <SelectItem value="object:steampunk">蒸汽朋克 (+5积分)</SelectItem>
                  <SelectItem value="gold">黄金材质 (+5积分)</SelectItem>
                  <SelectItem value="ancient_bronze">古铜材质 (+5积分)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* 高级功能开关 */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label htmlFor="mv-quad">四边面拓扑</Label>
                  <p className="text-sm text-muted-foreground">生成四边形网格，适合后期编辑</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="mv-quad"
                    checked={quad}
                    onCheckedChange={(checked) => setValue('quad', checked)}
                  />
                  {quad && <Badge variant="outline" className="text-xs">+5积分</Badge>}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label htmlFor="mv-smartLowPoly">智能低面数</Label>
                  <p className="text-sm text-muted-foreground">优化面数，保持质量的同时减少多边形数量</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="mv-smartLowPoly"
                    checked={smartLowPoly}
                    onCheckedChange={(checked) => setValue('smartLowPoly', checked)}
                  />
                  {smartLowPoly && <Badge variant="outline" className="text-xs">+10积分</Badge>}
                </div>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* 积分预估 */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <div className="flex items-center justify-between">
            <span>预估消耗积分：<strong>{estimatedCredits}</strong></span>
            <span>您的余额：<strong>{userCredits.left_credits}</strong></span>
          </div>
        </AlertDescription>
      </Alert>

      {/* 提交按钮 */}
      <div className="flex justify-end">
        <Button 
          type="submit" 
          disabled={loading || disabled || uploadedFiles.length !== 4 || userCredits.left_credits < estimatedCredits}
          size="lg"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              生成中...
            </>
          ) : (
            <>
              <Layers3 className="mr-2 h-4 w-4" />
              开始生成 ({estimatedCredits} 积分)
            </>
          )}
        </Button>
      </div>
    </form>
  );
}