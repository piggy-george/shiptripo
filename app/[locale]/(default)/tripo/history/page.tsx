import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getTranslations } from "next-intl/server";
import TripoHistoryClient from "@/components/tripo/history/tripo-history-client";

export default async function TripoHistoryPage() {
  const session = await auth();
  const t = await getTranslations();

  // 临时跳过登录检查以便测试
  // if (!session?.user) {
  //   redirect("/auth/signin");
  // }

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">3D 模型历史</h1>
          <p className="text-muted-foreground mt-1">
            查看和管理您所有的 3D 模型生成记录
          </p>
        </div>
      </div>

      <Suspense fallback={
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      }>
        <TripoHistoryClient />
      </Suspense>
    </div>
  );
}