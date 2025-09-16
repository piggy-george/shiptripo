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

      // 转换Unix时间戳为ISO字符串
      const formatTime = (timestamp: number | undefined) => {
        if (!timestamp) return null;
        return new Date(timestamp * 1000).toISOString();
      };

      // 根据官方API文档映射字段
      return respData({
        task_id: task.task_id,
        type: task.type,
        status: task.status,
        progress: task.progress || 0,
        prompt: task.input?.prompt || task.prompt,
        // 根据官方文档，output 包含 model, base_model, pbr_model, rendered_image
        output_model_url: task.output?.model || task.output?.glb_url,
        output_thumbnail_url: task.output?.rendered_image || task.output?.thumbnail_url,
        credits_used: task.credit_cost || 0,
        created_at: formatTime(task.create_time) || task.created_at,
        completed_at: formatTime(task.complete_time) || task.completed_at,
        error_message: task.error,
        // 添加额外的输出字段
        output: task.output ? {
          model: task.output.model,
          base_model: task.output.base_model,
          pbr_model: task.output.pbr_model,
          rendered_image: task.output.rendered_image
        } : null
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