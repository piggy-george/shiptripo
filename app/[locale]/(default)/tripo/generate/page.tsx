import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getUserCredits } from "@/services/credit";
import { getTranslations } from "next-intl/server";
import TripoGenerateClient from "@/components/tripo/generate/tripo-generate-client";

export default async function TripoGeneratePage() {
  const session = await auth();
  const t = await getTranslations();

  // 临时跳过登录检查以便测试
  // if (!session?.user) {
  //   redirect("/auth/signin");
  // }

  // 获取用户积分信息 - 如果未登录显示0
  const userCredits = session?.user
    ? await getUserCredits(session.user.uuid!)
    : { amount: 0, is_recharged: false, is_pro: false }; // 未登录显示0积分

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">3D 模型生成</h1>
          <p className="text-muted-foreground mt-1">
            使用 AI 技术创建您的专属 3D 模型
          </p>
        </div>
        
        {/* 积分显示 */}
        <div className="text-right">
          <p className="text-sm text-muted-foreground">可用积分</p>
          <p className="text-2xl font-bold text-primary">{userCredits.amount}</p>
        </div>
      </div>

      <Suspense fallback={
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      }>
        <TripoGenerateClient userCredits={userCredits} />
      </Suspense>
    </div>
  );
}