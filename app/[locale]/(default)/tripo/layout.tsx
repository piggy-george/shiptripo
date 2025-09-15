import { ReactNode } from "react";
import { Metadata } from "next";
import TripoNav from "@/components/tripo/tripo-nav";

export const metadata: Metadata = {
  title: "3D 模型生成 - Tripo AI",
  description: "使用 AI 技术快速生成高质量的 3D 模型，支持文本、图片等多种输入方式",
};

export default function TripoLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-7xl mx-auto py-6">
        <TripoNav />
        <div className="mt-6">
          {children}
        </div>
      </div>
    </div>
  );
}