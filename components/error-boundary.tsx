"use client";

import React, { Component, ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, RefreshCw, Home, Bug } from "lucide-react";
import { toast } from "sonner";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  showDetails?: boolean;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({
      error,
      errorInfo,
    });

    // 记录错误到控制台
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    // 可以在这里发送错误到错误监控服务
    // reportError(error, errorInfo);
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  handleReportError = () => {
    const { error, errorInfo } = this.state;
    
    // 复制错误信息到剪贴板
    const errorText = `
错误信息: ${error?.message || '未知错误'}
错误堆栈: ${error?.stack || '无堆栈信息'}
组件堆栈: ${errorInfo?.componentStack || '无组件堆栈'}
时间: ${new Date().toISOString()}
用户代理: ${navigator.userAgent}
    `.trim();

    navigator.clipboard.writeText(errorText).then(() => {
      toast.success('错误信息已复制到剪贴板，请联系技术支持');
    }).catch(() => {
      toast.error('复制失败，请手动复制错误信息');
    });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-[400px] flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-red-600">
                <AlertTriangle className="h-6 w-6" />
                <span>应用程序出现错误</span>
              </CardTitle>
            </CardHeader>
            
            <CardContent className="space-y-4">
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  抱歉，页面发生了意外错误。请尝试刷新页面或联系技术支持。
                </AlertDescription>
              </Alert>

              {this.props.showDetails && this.state.error && (
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">错误详情:</h4>
                  <div className="bg-muted p-3 rounded-md text-sm font-mono overflow-auto max-h-40">
                    <div className="text-red-600 font-medium mb-2">
                      {this.state.error.message}
                    </div>
                    <details className="text-muted-foreground">
                      <summary className="cursor-pointer hover:text-foreground">
                        查看堆栈信息
                      </summary>
                      <pre className="mt-2 text-xs whitespace-pre-wrap">
                        {this.state.error.stack}
                      </pre>
                    </details>
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-2 pt-2">
                <Button onClick={this.handleRetry} className="flex items-center space-x-2">
                  <RefreshCw className="h-4 w-4" />
                  <span>重试</span>
                </Button>
                
                <Button
                  variant="outline"
                  onClick={() => window.location.href = '/'}
                  className="flex items-center space-x-2"
                >
                  <Home className="h-4 w-4" />
                  <span>返回首页</span>
                </Button>
                
                {this.props.showDetails && (
                  <Button
                    variant="outline"
                    onClick={this.handleReportError}
                    className="flex items-center space-x-2"
                  >
                    <Bug className="h-4 w-4" />
                    <span>复制错误信息</span>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

// 简化版本的错误边界，用于小组件
export function SimpleErrorBoundary({ 
  children, 
  fallback = <div className="text-red-500 text-sm p-2">加载失败</div> 
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  return (
    <ErrorBoundary fallback={fallback}>
      {children}
    </ErrorBoundary>
  );
}