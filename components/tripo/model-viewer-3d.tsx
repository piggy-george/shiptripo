"use client";

import React, { useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  RotateCcw, 
  ZoomIn, 
  ZoomOut, 
  Maximize2,
  Box,
  Loader2,
  AlertTriangle
} from "lucide-react";

interface ModelViewer3DProps {
  modelUrl?: string;
  posterUrl?: string;
  loading?: boolean;
  error?: string;
  className?: string;
}

// 扩展 HTMLElement 类型以支持 model-viewer
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        src?: string;
        poster?: string;
        alt?: string;
        'auto-rotate'?: boolean;
        'camera-controls'?: boolean;
        'disable-zoom'?: boolean;
        'shadow-intensity'?: string;
        'shadow-softness'?: string;
        'environment-image'?: string;
        'exposure'?: string;
        loading?: 'auto' | 'lazy' | 'eager';
        reveal?: 'auto' | 'interaction' | 'manual';
        ar?: boolean;
        'ar-modes'?: string;
        style?: React.CSSProperties;
      };
    }
  }
}

export default function ModelViewer3D({ 
  modelUrl, 
  posterUrl, 
  loading = false, 
  error, 
  className = "" 
}: ModelViewer3DProps) {
  const viewerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    // 动态导入 model-viewer 以避免 SSR 问题
    const loadModelViewer = async () => {
      if (typeof window !== 'undefined') {
        await import('@google/model-viewer');
      }
    };

    loadModelViewer();
  }, []);

  // 重置相机视角
  const resetCamera = () => {
    if (viewerRef.current) {
      // model-viewer 的方法需要类型断言
      (viewerRef.current as any).resetTurntableRotation?.();
    }
  };

  // 放大
  const zoomIn = () => {
    if (viewerRef.current) {
      const viewer = viewerRef.current as any;
      const currentFieldOfView = viewer.getCameraOrbit?.()?.radius || 1;
      viewer.cameraOrbit = `auto auto ${Math.max(currentFieldOfView * 0.8, 0.1)}m`;
    }
  };

  // 缩小
  const zoomOut = () => {
    if (viewerRef.current) {
      const viewer = viewerRef.current as any;
      const currentFieldOfView = viewer.getCameraOrbit?.()?.radius || 1;
      viewer.cameraOrbit = `auto auto ${currentFieldOfView * 1.2}m`;
    }
  };

  // 全屏查看
  const toggleFullscreen = () => {
    if (viewerRef.current) {
      const viewer = viewerRef.current as any;
      if (viewer.requestFullscreen) {
        viewer.requestFullscreen();
      }
    }
  };

  if (loading) {
    return (
      <Card className={`w-full ${className}`}>
        <CardContent className="p-6">
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <Loader2 className="h-12 w-12 mb-4 animate-spin" />
            <p className="text-sm font-medium">正在加载3D模型...</p>
            <p className="text-xs text-muted-foreground mt-1">这可能需要几秒钟</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={`w-full ${className}`}>
        <CardContent className="p-6">
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <AlertTriangle className="h-12 w-12 mb-4 text-red-500" />
            <p className="text-sm font-medium text-red-600">加载失败</p>
            <p className="text-xs text-muted-foreground mt-1 text-center">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!modelUrl) {
    return (
      <Card className={`w-full ${className}`}>
        <CardContent className="p-6">
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <Box className="h-12 w-12 mb-4" />
            <p className="text-sm font-medium">暂无3D模型</p>
            <p className="text-xs text-muted-foreground mt-1">模型正在生成中或尚未开始</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`w-full ${className}`}>
      <CardContent className="p-0 relative">
        {/* 3D模型查看器 */}
        <model-viewer
          ref={viewerRef}
          src={modelUrl}
          poster={posterUrl}
          alt="3D Model"
          auto-rotate={true}
          camera-controls={true}
          shadow-intensity="1"
          shadow-softness="0.5"
          environment-image="neutral"
          exposure="1"
          loading="auto"
          reveal="auto"
          ar={true}
          ar-modes="webxr scene-viewer quick-look"
          style={{
            width: '100%',
            height: '400px',
            backgroundColor: '#f8f9fa',
            borderRadius: '0.5rem',
          }}
        />

        {/* 控制按钮 */}
        <div className="absolute top-3 right-3 flex flex-col space-y-1">
          <Button
            size="sm"
            variant="secondary"
            className="h-8 w-8 p-0 bg-white/80 backdrop-blur-sm hover:bg-white/90"
            onClick={resetCamera}
            title="重置视角"
          >
            <RotateCcw className="h-3 w-3" />
          </Button>
          
          <Button
            size="sm"
            variant="secondary"
            className="h-8 w-8 p-0 bg-white/80 backdrop-blur-sm hover:bg-white/90"
            onClick={zoomIn}
            title="放大"
          >
            <ZoomIn className="h-3 w-3" />
          </Button>
          
          <Button
            size="sm"
            variant="secondary"
            className="h-8 w-8 p-0 bg-white/80 backdrop-blur-sm hover:bg-white/90"
            onClick={zoomOut}
            title="缩小"
          >
            <ZoomOut className="h-3 w-3" />
          </Button>
          
          <Button
            size="sm"
            variant="secondary"
            className="h-8 w-8 p-0 bg-white/80 backdrop-blur-sm hover:bg-white/90"
            onClick={toggleFullscreen}
            title="全屏"
          >
            <Maximize2 className="h-3 w-3" />
          </Button>
        </div>

        {/* AR 提示 */}
        <div className="absolute bottom-3 left-3">
          <Badge variant="secondary" className="bg-white/80 backdrop-blur-sm text-xs">
            支持AR查看
          </Badge>
        </div>

        {/* 操作提示 */}
        <div className="absolute bottom-3 right-3">
          <div className="bg-black/70 text-white text-xs px-2 py-1 rounded backdrop-blur-sm">
            拖拽旋转 • 滚轮缩放
          </div>
        </div>
      </CardContent>
    </Card>
  );
}