"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Type, Image, Layers3, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import TextTo3DForm from "./text-to-3d-form";
import ImageTo3DForm from "./image-to-3d-form";
import MultiviewTo3DForm from "./multiview-to-3d-form";
import TaskList from "./task-list";
import { TripoTask } from "@/types/tripo";
import { useRealtimeTasks } from "@/hooks/use-realtime-tasks";

interface TripoGenerateClientProps {
  userCredits: {
    left_credits: number;
    is_recharged?: boolean;
    is_pro?: boolean;
  };
}

export default function TripoGenerateClient({ userCredits }: TripoGenerateClientProps) {
  const { addTask } = useRealtimeTasks();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState("text");

  // 根据URL参数设置默认Tab
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab && ["text", "image", "multiview"].includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  const handleTaskCreated = (task: TripoTask) => {
    addTask(task);
  };

  const handleTaskUpdated = (updatedTask: TripoTask) => {
    // 任务更新现在由 useRealtimeTasks hook 自动处理
  };

  // 检查积分是否足够
  const hasInsufficientCredits = userCredits.left_credits < 10;

  return (
    <div className="space-y-6">
      {/* 积分不足提醒 */}
      {hasInsufficientCredits && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            积分不足！生成 3D 模型至少需要 10 积分。
            <a href="/#pricing" className="ml-2 underline">
              立即充值
            </a>
          </AlertDescription>
        </Alert>
      )}

      {/* 生成方式选择 */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="text" className="flex items-center space-x-2">
            <Type className="h-4 w-4" />
            <span>文本生成</span>
          </TabsTrigger>
          <TabsTrigger value="image" className="flex items-center space-x-2">
            <Image className="h-4 w-4" />
            <span>图片生成</span>
          </TabsTrigger>
          <TabsTrigger value="multiview" className="flex items-center space-x-2">
            <Layers3 className="h-4 w-4" />
            <span>多视图生成</span>
          </TabsTrigger>
        </TabsList>

        {/* 文本生成 3D */}
        <TabsContent value="text" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>文本描述生成 3D 模型</span>
                <div className="flex space-x-2">
                  <Badge variant="secondary">无纹理: 10积分</Badge>
                  <Badge variant="default">标准纹理: 20积分</Badge>
                </div>
              </CardTitle>
              <CardDescription>
                输入详细的文字描述，AI 将为您生成对应的 3D 模型
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TextTo3DForm 
                onTaskCreated={handleTaskCreated}
                disabled={hasInsufficientCredits}
                userCredits={userCredits}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* 图片生成 3D */}
        <TabsContent value="image" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>图片转换 3D 模型</span>
                <div className="flex space-x-2">
                  <Badge variant="secondary">无纹理: 20积分</Badge>
                  <Badge variant="default">标准纹理: 30积分</Badge>
                </div>
              </CardTitle>
              <CardDescription>
                上传一张图片，AI 将其转换为立体的 3D 模型
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ImageTo3DForm 
                onTaskCreated={handleTaskCreated}
                disabled={hasInsufficientCredits}
                userCredits={userCredits}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* 多视图生成 3D */}
        <TabsContent value="multiview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>多视图重建 3D 模型</span>
                <div className="flex space-x-2">
                  <Badge variant="secondary">无纹理: 20积分</Badge>
                  <Badge variant="default">标准纹理: 30积分</Badge>
                </div>
              </CardTitle>
              <CardDescription>
                上传 4 张不同角度的图片（前、左、后、右），生成更精确的 3D 模型
              </CardDescription>
            </CardHeader>
            <CardContent>
              <MultiviewTo3DForm 
                onTaskCreated={handleTaskCreated}
                disabled={hasInsufficientCredits}
                userCredits={userCredits}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 任务列表 */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">生成任务</h2>
        <TaskList 
          onTaskUpdate={handleTaskUpdated}
        />
      </div>
    </div>
  );
}