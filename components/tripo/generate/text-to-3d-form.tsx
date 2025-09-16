"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Loader2, Sparkles, Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { TripoTask } from "@/types/tripo";
import { toast } from "sonner";

interface TextTo3DFormProps {
  onTaskCreated: (task: TripoTask) => void;
  disabled?: boolean;
  userCredits: {
    left_credits: number;
    is_recharged?: boolean;
    is_pro?: boolean;
  };
}

interface FormData {
  prompt: string;
  quality: 'standard' | 'high';
  style: string;
  enableAdvanced: boolean;
  quad: boolean;
  smartLowPoly: boolean;
}

export default function TextTo3DForm({ onTaskCreated, disabled, userCredits }: TextTo3DFormProps) {
  const [loading, setLoading] = useState(false);
  const [estimatedCredits, setEstimatedCredits] = useState(20);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    defaultValues: {
      prompt: "",
      quality: 'standard',
      style: 'default',
      enableAdvanced: false,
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
    let credits = quality === 'standard' ? 20 : 50; // 基础积分
    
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

  const onSubmit = async (data: FormData) => {
    if (!data.prompt.trim()) {
      toast.error("请输入模型描述");
      return;
    }

    if (userCredits.left_credits < estimatedCredits) {
      toast.error("积分不足，请先充值");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/tripo/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'text_to_model',
          prompt: data.prompt.trim(),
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

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || '生成失败');
      }

      onTaskCreated(result.data);
      toast.success('任务创建成功，正在生成中...');
      
      // 重置表单
      setValue('prompt', '');
      
    } catch (error: any) {
      console.error('Generate error:', error);
      toast.error(error.message || '生成失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* 提示词输入 */}
      <div className="space-y-2">
        <Label htmlFor="prompt">模型描述 *</Label>
        <Textarea
          id="prompt"
          placeholder="例如：一只可爱的卡通猫咪，蓝色的毛发，大眼睛，坐着的姿势"
          className="min-h-[100px]"
          maxLength={1024}
          {...register('prompt', { 
            required: '请输入模型描述',
            maxLength: { value: 1024, message: '描述不能超过1024个字符' }
          })}
        />
        <div className="flex justify-between items-center text-sm text-muted-foreground">
          <span>详细的描述有助于生成更准确的模型</span>
          <span>{watch('prompt')?.length || 0}/1024</span>
        </div>
        {errors.prompt && (
          <p className="text-sm text-destructive">{errors.prompt.message}</p>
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
            <RadioGroupItem value="standard" id="standard" />
            <Label htmlFor="standard" className="flex items-center space-x-2">
              <span>标准质量</span>
              <Badge variant="secondary">20积分</Badge>
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="high" id="high" />
            <Label htmlFor="high" className="flex items-center space-x-2">
              <span>高质量</span>
              <Badge variant="default">50积分</Badge>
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
                  <SelectItem value="animal:venom">毒液风格 (+5积分)</SelectItem>
                  <SelectItem value="object:clay">粘土风格 (+5积分)</SelectItem>
                  <SelectItem value="object:steampunk">蒸汽朋克 (+5积分)</SelectItem>
                  <SelectItem value="object:christmas">圣诞风格 (+5积分)</SelectItem>
                  <SelectItem value="object:barbie">芭比风格 (+5积分)</SelectItem>
                  <SelectItem value="gold">黄金材质 (+5积分)</SelectItem>
                  <SelectItem value="ancient_bronze">古铜材质 (+5积分)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* 高级功能开关 */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label htmlFor="quad">四边面拓扑</Label>
                  <p className="text-sm text-muted-foreground">生成四边形网格，适合后期编辑</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="quad"
                    checked={quad}
                    onCheckedChange={(checked) => setValue('quad', checked)}
                  />
                  {quad && <Badge variant="outline" className="text-xs">+5积分</Badge>}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label htmlFor="smartLowPoly">智能低面数</Label>
                  <p className="text-sm text-muted-foreground">优化面数，保持质量的同时减少多边形数量</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="smartLowPoly"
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
          disabled={loading || disabled || userCredits.left_credits < estimatedCredits}
          size="lg"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              生成中...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              开始生成 ({estimatedCredits} 积分)
            </>
          )}
        </Button>
      </div>
    </form>
  );
}