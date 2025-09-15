import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Box, Image, Type, Layers3, Sparkles, Zap } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function TripoPage() {
  const t = await getTranslations();
  
  return (
    <div className="space-y-8">
      {/* 页面标题 */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center space-x-2">
          <Box className="h-8 w-8 text-primary" />
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
            Tripo 3D 模型生成
          </h1>
        </div>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          使用先进的 AI 技术，将您的创意瞬间转化为高质量的 3D 模型
        </p>
      </div>

      {/* 功能介绍卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link href="/tripo/generate?tab=text">
          <Card className="relative overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <div className="flex items-center space-x-2">
                <Type className="h-6 w-6 text-blue-500" />
                <CardTitle>文本生成 3D</CardTitle>
              </div>
              <CardDescription>
                输入文字描述，AI 为您创建对应的 3D 模型
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">消耗积分：</p>
                <div className="flex space-x-2">
                  <Badge variant="secondary">无纹理: 10积分</Badge>
                  <Badge variant="default">标准纹理: 20积分</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/tripo/generate?tab=image">
          <Card className="relative overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <div className="flex items-center space-x-2">
                <Image className="h-6 w-6 text-green-500" />
                <CardTitle>图片生成 3D</CardTitle>
              </div>
              <CardDescription>
                上传图片，AI 将其转换为立体的 3D 模型
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">消耗积分：</p>
                <div className="flex space-x-2">
                  <Badge variant="secondary">无纹理: 20积分</Badge>
                  <Badge variant="default">标准纹理: 30积分</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/tripo/generate?tab=multiview">
          <Card className="relative overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <div className="flex items-center space-x-2">
                <Layers3 className="h-6 w-6 text-purple-500" />
                <CardTitle>多视图生成</CardTitle>
              </div>
              <CardDescription>
                使用多角度图片生成更精确的 3D 模型
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">消耗积分：</p>
                <div className="flex space-x-2">
                  <Badge variant="secondary">无纹理: 20积分</Badge>
                  <Badge variant="default">标准纹理: 30积分</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* 快速开始按钮 */}
      <div className="text-center">
        <Link href="/tripo/generate">
          <Button size="lg" className="px-8">
            <Sparkles className="mr-2 h-5 w-5" />
            开始生成 3D 模型
          </Button>
        </Link>
      </div>

      {/* 特性说明 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Zap className="h-6 w-6" />
            <span>产品特性</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="font-semibold">支持多种输入方式</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>• 文字描述生成</li>
                <li>• 单图片转换</li>
                <li>• 多视图重建</li>
                <li>• 批量处理（即将推出）</li>
              </ul>
            </div>
            <div className="space-y-4">
              <h3 className="font-semibold">高质量输出</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>• PBR 材质支持</li>
                <li>• 多种格式导出</li>
                <li>• 可调节面数</li>
                <li>• 实时预览</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}