"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SiGithub, SiGoogle } from "react-icons/si";
import { Mail, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

export default function SignForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const t = useTranslations();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email) {
      toast.error("请输入邮箱地址");
      return;
    }

    setIsLoading(true);
    try {
      const result = await signIn("resend", {
        email,
        redirect: false,
      });

      if (result?.error) {
        toast.error("发送登录链接失败，请重试");
      } else {
        setEmailSent(true);
        toast.success("登录链接已发送到您的邮箱，请查收！");
      }
    } catch (error) {
      toast.error("发送失败，请稍后重试");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">
            {t("sign_modal.sign_in_title")}
          </CardTitle>
          <CardDescription>
            {t("sign_modal.sign_in_description")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6">
            {/* 邮箱登录表单 */}
            {!emailSent ? (
              <form onSubmit={handleEmailSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">{t("sign_modal.email_title")}</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder={t("sign_modal.email_placeholder")}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isLoading}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      发送中...
                    </>
                  ) : (
                    <>
                      <Mail className="mr-2 h-4 w-4" />
                      {t("sign_modal.email_sign_in")}
                    </>
                  )}
                </Button>
              </form>
            ) : (
              <div className="text-center space-y-4 py-4">
                <div className="flex justify-center">
                  <div className="rounded-full bg-green-100 p-3">
                    <Mail className="h-6 w-6 text-green-600" />
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="font-medium">邮件已发送！</p>
                  <p className="text-sm text-muted-foreground">
                    我们已向 <strong>{email}</strong> 发送了登录链接
                  </p>
                  <p className="text-sm text-muted-foreground">
                    请查看您的邮箱并点击链接完成登录
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    setEmailSent(false);
                    setEmail("");
                  }}
                  className="w-full"
                >
                  使用其他邮箱
                </Button>
              </div>
            )}

            {/* 分隔线 */}
            {!emailSent && (
              <>
                <div className="relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t after:border-border">
                  <span className="relative z-10 bg-background px-2 text-muted-foreground">
                    {t("sign_modal.or")}
                  </span>
                </div>

                {/* 社交登录按钮 - 暂时显示，未配置时会提示错误 */}
                <div className="flex flex-col gap-4">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => signIn("google")}
                    disabled
                  >
                    <SiGoogle className="mr-2 h-4 w-4" />
                    {t("sign_modal.google_sign_in")} (未配置)
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => signIn("github")}
                    disabled
                  >
                    <SiGithub className="mr-2 h-4 w-4" />
                    {t("sign_modal.github_sign_in")} (未配置)
                  </Button>
                </div>
              </>
            )}

          </div>
        </CardContent>
      </Card>
      <div className="text-balance text-center text-xs text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 [&_a]:hover:text-primary  ">
        By clicking continue, you agree to our{" "}
        <a href="/terms-of-service" target="_blank">
          Terms of Service
        </a>{" "}
        and{" "}
        <a href="/privacy-policy" target="_blank">
          Privacy Policy
        </a>
        .
      </div>
    </div>
  );
}
