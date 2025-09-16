import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { createTripoProvider } from "@/aisdk/tripo";
import { respData, respErr } from "@/lib/resp";
import { getIsoTimestr } from "@/lib/time";
import { getAllTaskIds } from "@/config/tripo-tasks";

export async function GET(request: NextRequest) {
  try {
    // 检查用户认证 - 临时跳过以便测试
    const session = await auth();
    const userUuid = session?.user?.uuid || 'test-user'; // 临时使用测试用户ID

    const { searchParams } = new URL(request.url);

    // 获取参数
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const statusFilter = searchParams.get('status'); // 状态筛选
    const typeFilter = searchParams.get('type'); // 类型筛选
    const searchQuery = searchParams.get('search'); // 搜索查询

    // 验证分页参数
    if (page < 1 || pageSize < 1 || pageSize > 100) {
      return respErr("无效的分页参数");
    }

    // 转换函数
    const formatTime = (timestamp: number | undefined) => {
      if (!timestamp) return null;
      return new Date(timestamp * 1000).toISOString();
    };

    const formatTask = (task: any) => ({
      task_id: task.task_id,
      user_uuid: userUuid,
      type: task.type,
      status: task.status,
      progress: task.progress || 0,
      prompt: task.input?.prompt || '',
      output_model_url: task.output?.model || task.output?.glb_url,
      output_thumbnail_url: task.output?.rendered_image || task.output?.thumbnail_url,
      credits_used: task.credit_cost || 0,
      created_at: formatTime(task.create_time) || getIsoTimestr(),
      completed_at: task.status === 'success' ? formatTime(task.complete_time) : null,
      error_message: task.error || task.error_message,
      error_code: task.error_code,
      metadata: {
        model_version: task.input?.model_version,
        texture: task.input?.texture,
        pbr: task.input?.pbr,
        face_limit: task.input?.face_limit,
        texture_quality: task.input?.texture_quality,
      },
    });

    // 如果是搜索单个任务ID
    if (searchQuery && searchQuery.match(/^[a-f0-9-]{36}$/)) {
      try {
        const provider = createTripoProvider(process.env.TRIPO_API_KEY!);
        const client = provider.getClient();
        const response = await client.getTaskStatus(searchQuery);
        const task = response.data;

        const formattedTask = formatTask(task);
        return respData({
          tasks: [formattedTask],
          pagination: {
            page: 1,
            pageSize: 1,
            hasMore: false,
          }
        });
      } catch (error) {
        console.error('Failed to get single task:', error);
        return respData({
          tasks: [],
          pagination: { page: 1, pageSize: 1, hasMore: false }
        });
      }
    }

    // 获取所有跟踪的任务ID
    const taskIds = getAllTaskIds();
    const provider = createTripoProvider(process.env.TRIPO_API_KEY!);
    const client = provider.getClient();

    // 批量查询所有任务
    const allTasks = [];
    for (const taskId of taskIds) {
      try {
        const response = await client.getTaskStatus(taskId);
        const task = response.data;
        const formattedTask = formatTask(task);
        allTasks.push(formattedTask);
      } catch (error) {
        console.error(`Failed to fetch task ${taskId}:`, error);
      }
    }

    // 应用筛选
    let filteredTasks = [...allTasks];

    // 状态筛选
    if (statusFilter && statusFilter !== 'all') {
      filteredTasks = filteredTasks.filter(task => task.status === statusFilter);
    }

    // 类型筛选
    if (typeFilter && typeFilter !== 'all') {
      filteredTasks = filteredTasks.filter(task => task.type === typeFilter);
    }

    // 搜索筛选（按prompt或task_id）
    if (searchQuery && !searchQuery.match(/^[a-f0-9-]{36}$/)) {
      const query = searchQuery.toLowerCase();
      filteredTasks = filteredTasks.filter(task =>
        task.prompt?.toLowerCase().includes(query) ||
        task.task_id.toLowerCase().includes(query)
      );
    }

    // 按创建时间排序（最新的在前）
    filteredTasks.sort((a, b) => {
      const timeA = new Date(a.created_at).getTime();
      const timeB = new Date(b.created_at).getTime();
      return timeB - timeA;
    });

    // 应用分页
    const offset = (page - 1) * pageSize;
    const paginatedTasks = filteredTasks.slice(offset, offset + pageSize);
    const hasMore = filteredTasks.length > offset + pageSize;

    return respData({
      tasks: paginatedTasks,
      pagination: {
        page,
        pageSize,
        hasMore,
        total: filteredTasks.length,
      },
      summary: {
        total: allTasks.length,
        byStatus: {
          success: allTasks.filter(t => t.status === 'success').length,
          failed: allTasks.filter(t => t.status === 'failed').length,
          running: allTasks.filter(t => t.status === 'running').length,
          queued: allTasks.filter(t => t.status === 'queued').length,
        },
        byType: {
          text_to_model: allTasks.filter(t => t.type === 'text_to_model').length,
          image_to_model: allTasks.filter(t => t.type === 'image_to_model').length,
          multiview_to_model: allTasks.filter(t => t.type === 'multiview_to_model').length,
        },
      }
    });

  } catch (error: any) {
    console.error('Get tasks error:', error);

    // 如果是数据库连接错误，返回空列表而不是报错
    if (error.message?.includes('Failed to get user tasks')) {
      return respData({
        tasks: [],
        pagination: {
          page: 1,
          pageSize: 20,
          hasMore: false,
        }
      });
    }

    return respErr(error.message || "获取任务列表失败");
  }
}