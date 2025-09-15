import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { createTripoProvider } from "@/aisdk/tripo";
import { respData, respErr } from "@/lib/resp";

export async function GET(
  request: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    // 检查用户认证 - 临时跳过以便测试
    const session = await auth();
    // if (!session?.user?.uuid) {
    //   return respErr("未登录，请先登录");
    // }

    const { taskId } = params;

    if (!taskId) {
      return respErr("缺少任务ID");
    }

    // 直接调用 Tripo API 获取任务状态
    const provider = createTripoProvider(process.env.TRIPO_API_KEY!);
    const client = provider.getClient();

    try {
      const response = await client.getTaskStatus(taskId);
      const task = response.data;

      return respData({
        task_id: task.task_id,
        type: task.type,
        status: task.status,
        progress: task.progress || 0,
        prompt: task.prompt,
        output_model_url: task.output?.model,
        output_thumbnail_url: task.output?.thumbnail,
        credits_used: task.credits || 0,
        created_at: task.created_at,
        completed_at: task.completed_at,
        error_message: task.error,
      });
    } catch (apiError: any) {
      console.error('Tripo API task status error:', apiError);
      return respErr("任务不存在或获取失败");
    }

  } catch (error: any) {
    console.error('Get task status error:', error);
    return respErr(error.message || "获取任务状态失败");
  }
}