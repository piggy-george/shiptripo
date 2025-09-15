import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { getUserCredits } from "@/services/credit";
import { createTripoGenerationTask, calculateTripoCredits } from "@/services/tripo";
import { respData, respErr } from "@/lib/resp";
import { TripoGenerationParams } from "@/types/tripo";

export async function POST(request: NextRequest) {
  try {
    // 检查用户认证 - 临时跳过以便测试
    const session = await auth();
    // if (!session?.user?.uuid) {
    //   return respErr("未登录，请先登录");
    // }

    const userUuid = session?.user?.uuid || "test-user-uuid"; // 测试用户ID

    // 解析请求参数
    const body = await request.json();
    const {
      type,
      prompt,
      file_token,
      model_version = 'v2.5-20250123',
      texture = true,
      pbr = true,
      face_limit = 10000,
      texture_quality = 'standard',
      style,
      quad = false,
      smart_low_poly = false,
    } = body;

    // 验证必要参数
    if (!type) {
      return respErr("缺少任务类型");
    }

    if (type === 'text_to_model' && !prompt) {
      return respErr("文本生成需要提供描述");
    }

    if (type === 'image_to_model' && !file_token) {
      return respErr("图片生成需要提供文件");
    }

    if (type === 'multiview_to_model' && (!file_token || !Array.isArray(file_token) || file_token.length !== 4)) {
      return respErr("多视图生成需要提供4个文件");
    }

    // 构建生成参数
    const params: TripoGenerationParams = {
      type,
      prompt,
      file_token,
      model_version,
      texture,
      pbr,
      face_limit,
      texture_quality,
      style,
      quad,
      smart_low_poly,
    };

    // 计算所需积分
    const requiredCredits = calculateTripoCredits(params);

    // 暂时跳过积分检查，直接测试API
    // const userCredits = await getUserCredits(userUuid);
    // if (userCredits.amount < requiredCredits) {
    //   return respErr("积分不足", {
    //     required: requiredCredits,
    //     available: userCredits.amount,
    //   });
    // }

    // 创建生成任务
    const task = await createTripoGenerationTask(userUuid, params);

    return respData({
      task_id: task.task_id,
      status: task.status,
      progress: task.progress,
      credits_used: task.credits_used,
      created_at: task.created_at,
    });

  } catch (error: any) {
    console.error('Tripo generation error:', error);
    
    // 处理不同类型的错误
    if (error.message?.includes('Insufficient credits')) {
      return respErr("积分不足，请先充值", { error_code: 'INSUFFICIENT_CREDITS' });
    }
    
    if (error.message?.includes('Rate limit')) {
      return respErr("请求过于频繁，请稍后再试", { error_code: 'RATE_LIMIT' });
    }
    
    if (error.message?.includes('Invalid API key')) {
      return respErr("API 配置错误，请联系管理员", { error_code: 'API_ERROR' });
    }
    
    return respErr(error.message || "生成任务创建失败", { error_code: 'UNKNOWN_ERROR' });
  }
}