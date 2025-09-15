import { NextRequest } from "next/server";
import { getTripoTaskDetail } from "@/services/tripo";
import { respData, respErr } from "@/lib/resp";

export async function GET(
  request: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    const { taskId } = params;

    if (!taskId) {
      return respErr("缺少任务ID");
    }

    // 直接从 Tripo API 获取任务详情
    const task = await getTripoTaskDetail(taskId);

    if (!task) {
      return respErr("任务不存在");
    }

    return respData(task);

  } catch (error: any) {
    console.error('Get task detail error:', error);

    if (error.message?.includes('not found')) {
      return respErr("任务不存在");
    }

    return respErr(error.message || "获取任务详情失败");
  }
}