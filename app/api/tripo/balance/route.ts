import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { checkTripoBalance } from "@/services/tripo";
import { getUserCredits } from "@/services/credit";
import { respData, respErr } from "@/lib/resp";

// 确保这是动态路由
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    console.log('GET /api/tripo/balance called at:', new Date().toISOString());

    // 直接从 Tripo API 获取余额，不需要登录
    const tripoBalance = await checkTripoBalance();

    console.log('Tripo balance result:', tripoBalance);

    return respData({
      balance: tripoBalance?.balance || 0,
      frozen: tripoBalance?.frozen || 0,
    });

  } catch (error: any) {
    console.error('Get balance error:', error);
    return respErr(error.message || "获取余额信息失败");
  }
}