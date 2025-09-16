import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { createTripoProvider } from "@/aisdk/tripo";
import { respData, respErr } from "@/lib/resp";

export async function POST(request: NextRequest) {
  try {
    // 检查用户认证 - 临时跳过以便测试
    const session = await auth();
    // if (!session?.user?.uuid) {
    //   return respErr("未登录，请先登录");
    // }

    // 检查是否有文件
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return respErr("请选择要上传的文件");
    }

    // 验证文件类型和大小
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return respErr("不支持的文件类型，请上传 JPG、PNG 或 WebP 格式的图片");
    }

    const maxSize = 20 * 1024 * 1024; // 20MB
    if (file.size > maxSize) {
      return respErr("文件大小超过限制，请选择小于 20MB 的文件");
    }

    // 获取 Tripo Provider
    const provider = createTripoProvider(process.env.TRIPO_API_KEY!);
    const client = provider.getClient();

    // 尝试使用新的STS上传方法
    let imageToken;
    try {
      // 使用STS方式上传（更稳定）
      imageToken = await client.uploadFileWithSTS(file);
      console.log('File uploaded successfully with STS:', imageToken);
    } catch (stsError: any) {
      console.error('STS upload failed, falling back to direct upload:', stsError);
      // 如果STS失败，回退到直接上传
      imageToken = await client.uploadFile(file);
    }

    return respData({
      image_token: imageToken,  // 使用 image_token
      file_token: imageToken,    // 保留 file_token 以兼容旧代码
      file_name: file.name,
      file_size: file.size,
      file_type: file.type,
    });

  } catch (error: any) {
    console.error('File upload error:', error);

    // 处理不同类型的错误
    if (error.message?.includes('超时')) {
      return respErr(error.message);
    }

    if (error.message?.includes('File size')) {
      return respErr("文件大小超过限制");
    }

    if (error.message?.includes('File format')) {
      return respErr("不支持的文件格式");
    }

    if (error.message?.includes('Rate limit')) {
      return respErr("上传请求过于频繁，请稍后再试");
    }

    return respErr(error.message || "文件上传失败");
  }
}