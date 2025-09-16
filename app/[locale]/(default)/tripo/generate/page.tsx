import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getUserCredits } from "@/services/credit";
import { checkTripoBalance } from "@/services/tripo";
import { getTranslations } from "next-intl/server";
import TripoGenerateClient from "@/components/tripo/generate/tripo-generate-client";

export default async function TripoGeneratePage() {
  const session = await auth();
  const t = await getTranslations();

  // 临时跳过登录检查以便测试
  // if (!session?.user) {
  //   redirect("/auth/signin");
  // }

  // 从 Tripo API 获取积分余额
  let tripoBalance = { balance: 0, frozen: 0 };
  try {
    tripoBalance = await checkTripoBalance();
  } catch (error) {
    console.error('Failed to get Tripo balance:', error);
  }

  // 构造用户积分对象
  const userCredits = {
    left_credits: tripoBalance.balance || 0,
    is_recharged: tripoBalance.balance > 0,
    is_pro: tripoBalance.balance > 0
  };

  // 使用正确的属性名 left_credits
  const creditsAmount = userCredits.left_credits || 0;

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
          <p className="text-2xl font-bold text-primary">{creditsAmount}</p>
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