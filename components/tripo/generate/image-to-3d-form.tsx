"use client";

import React, { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Loader2, Upload, X, Info, Image as ImageIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { TripoTask } from "@/types/tripo";
import { toast } from "sonner";

interface ImageTo3DFormProps {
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

export default function ImageTo3DForm({ onTaskCreated, disabled, userCredits }: ImageTo3DFormProps) {
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [estimatedCredits, setEstimatedCredits] = useState(30);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    let credits = quality === 'standard' ? 30 : 60; // 图片生成基础积分更高
    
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

  // 处理文件选择
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // 验证文件类型
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error("不支持的文件类型，请上传 JPG、PNG 或 WebP 格式的图片");
      return;
    }

    // 验证文件大小 (20MB)
    const maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error("文件大小超过限制，请选择小于 20MB 的文件");
      return;
    }

    setSelectedFile(file);

    // 创建预览 URL
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  // 移除文件
  const removeFile = () => {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 提交表单
  const onSubmit = async (data: FormData) => {
    if (!selectedFile) {
      toast.error("请选择要上传的图片");
      return;
    }

    if (userCredits.left_credits < estimatedCredits) {
      toast.error("积分不足，请先充值");
      return;
    }

    setLoading(true);

    try {
      // 首先上传文件
      const formData = new FormData();
      formData.append('file', selectedFile);

      const uploadResponse = await fetch('/api/tripo/upload', {
        method: 'POST',
        body: formData,
      });

      if (!uploadResponse.ok) {
        const uploadError = await uploadResponse.json();
        throw new Error(uploadError.message || '文件上传失败');
      }

      const uploadResult = await uploadResponse.json();

      // 然后创建生成任务
      const generateResponse = await fetch('/api/tripo/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'image_to_model',
          file_token: uploadResult.data.file_token || uploadResult.data.image_token,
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
      removeFile();
      
    } catch (error: any) {
      console.error('Generate error:', error);
      toast.error(error.message || '生成失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* 文件上传区域 */}
      <div className="space-y-4">
        <Label>上传图片 *</Label>
        
        {!selectedFile ? (
          <div
            className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center hover:border-muted-foreground/50 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-8 w-8 mx-auto mb-4 text-muted-foreground" />
            <p className="text-sm text-muted-foreground mb-2">
              点击上传图片或拖拽文件到此处
            </p>
            <p className="text-xs text-muted-foreground">
              支持 JPG、PNG、WebP 格式，最大 20MB
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
        ) : (
          <div className="relative">
            <div className="border rounded-lg p-4 flex items-center space-x-4">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-20 h-20 object-cover rounded"
                />
              )}
              <div className="flex-1">
                <p className="font-medium">{selectedFile.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={removeFile}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* 质量选择 */}
      <div className="space-y-4">
        <Label>模型质量</Label>
        <RadioGroup 
          value={quality} 
          onValueChange={(value) => setValue('quality', value as 'standard' | 'high')}
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="standard" id="img-standard" />
            <Label htmlFor="img-standard" className="flex items-center space-x-2">
              <span>标准质量</span>
              <Badge variant="secondary">30积分</Badge>
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="high" id="img-high" />
            <Label htmlFor="img-high" className="flex items-center space-x-2">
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
                  <Label htmlFor="img-quad">四边面拓扑</Label>
                  <p className="text-sm text-muted-foreground">生成四边形网格，适合后期编辑</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="img-quad"
                    checked={quad}
                    onCheckedChange={(checked) => setValue('quad', checked)}
                  />
                  {quad && <Badge variant="outline" className="text-xs">+5积分</Badge>}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label htmlFor="img-smartLowPoly">智能低面数</Label>
                  <p className="text-sm text-muted-foreground">优化面数，保持质量的同时减少多边形数量</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="img-smartLowPoly"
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
          disabled={loading || disabled || !selectedFile || userCredits.left_credits < estimatedCredits}
          size="lg"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              生成中...
            </>
          ) : (
            <>
              <ImageIcon className="mr-2 h-4 w-4" />
              开始生成 ({estimatedCredits} 积分)
            </>
          )}
        </Button>
      </div>
    </form>
  );
}