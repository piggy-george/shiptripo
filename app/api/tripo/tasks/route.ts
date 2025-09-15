import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { createTripoProvider } from "@/aisdk/tripo";
import { respData, respErr } from "@/lib/resp";

export async function GET(request: NextRequest) {
  try {
    // 检查用户认证 - 临时跳过以便测试
    const session = await auth();
    // if (!session?.user?.uuid) {
    //   return respErr("未登录，请先登录");
    // }

    const { searchParams } = new URL(request.url);

    // 获取分页参数
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const status = searchParams.get('status') || undefined; // 可选的状态过滤

    // 验证分页参数
    if (page < 1 || pageSize < 1 || pageSize > 100) {
      return respErr("无效的分页参数");
    }

    // 直接调用 Tripo API 获取任务列表
    const provider = createTripoProvider(process.env.TRIPO_API_KEY!);
    const client = provider.getClient();

    try {
      const response = await client.getTaskList({
        page,
        pageSize,
        status
      });

      // 处理响应数据
      const tasks = response.data?.items || [];

      return respData({
        tasks: tasks.map((task: any) => ({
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
        })),
        pagination: {
          page,
          pageSize,
          hasMore: tasks.length === pageSize,
        }
      });
    } catch (apiError: any) {
      // 如果Tripo API返回错误或没有任务，返回空列表
      console.log('Tripo API tasks response:', apiError);

      return respData({
        tasks: [],
        pagination: {
          page,
          pageSize,
          hasMore: false,
        }
      });
    }

  } catch (error: any) {
    console.error('Get tasks error:', error);
    return respErr(error.message || "获取任务列表失败");
  }
}