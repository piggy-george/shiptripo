"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Box, Plus, History, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  {
    href: "/tripo",
    label: "概览",
    icon: Box,
    description: "查看功能介绍和快速开始",
  },
  {
    href: "/tripo/generate",
    label: "生成模型",
    icon: Plus,
    description: "创建新的 3D 模型",
    highlight: true,
  },
  {
    href: "/tripo/history",
    label: "历史记录",
    icon: History,
    description: "查看所有生成记录",
  },
];

export default function TripoNav() {
  const pathname = usePathname();

  return (
    <div className="border-b bg-card">
      <div className="flex items-center space-x-1 p-1">
        {/* Logo/Brand */}
        <div className="flex items-center space-x-2 px-3 py-2">
          <div className="flex items-center space-x-2">
            <Sparkles className="h-6 w-6 text-primary" />
            <span className="font-bold text-lg bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
              Tripo AI
            </span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex items-center space-x-1 flex-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={isActive ? "default" : "ghost"}
                  size="sm"
                  className={cn(
                    "flex items-center space-x-2 px-3 py-2 h-auto",
                    isActive && "shadow-sm",
                    item.highlight && !isActive && "border border-dashed border-primary/50 hover:border-primary"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span className="font-medium">{item.label}</span>
                  {item.highlight && !isActive && (
                    <Badge variant="secondary" className="ml-1 text-xs">
                      热门
                    </Badge>
                  )}
                </Button>
              </Link>
            );
          })}
        </nav>

        {/* Right side actions */}
        <div className="flex items-center space-x-2 px-2">
          <Link href="/tripo/generate">
            <Button size="sm" className="hidden sm:flex">
              <Plus className="h-4 w-4 mr-1" />
              新建模型
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}