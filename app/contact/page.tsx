"use client";

import { FormEvent, useState } from "react";
import { PixelSeparator } from "@/components/pixel-separator";
import { Button } from "@/components/ui/button";
import { MailIcon, MessageSquareIcon, SendIcon, UserIcon } from "lucide-react";
import { siteConfig } from "@/lib/site-config";

export default function ContactPage() {
  // 保存表单输入与校验提示。
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // 校验必填项后，通过 mailto 唤起用户的本地邮件客户端。
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError("请填写姓名、邮箱和留言内容。");
      return;
    }

    setError("");
    const mailSubject = encodeURIComponent(subject.trim() || `来自 ${name} 的网站留言`);
    const mailBody = encodeURIComponent(`姓名：${name}\n回复邮箱：${email}\n\n${message}`);
    window.location.href = `mailto:${siteConfig.social.email}?subject=${mailSubject}&body=${mailBody}`;
  }

  return (
    <div className="pixel-grid min-h-screen">
      <section className="container mx-auto px-4 py-16">
        {/* 页面标题 */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">联系我</h1>
          <p className="text-xl max-w-2xl mx-auto">想交流游戏开发、Web 学习或项目创意？欢迎发来邮件。</p>
        </div>

        <PixelSeparator />

        <div className="max-w-2xl mx-auto mt-12">
          <div className="pixel-card p-6 md:p-8">
            {/* 提醒用户表单不会上传到服务器 */}
            <div className="mb-6 border-2 border-border bg-primary/10 p-4">
              <p>当前为纯前端版本，提交后会打开你的本地邮件客户端，不会把内容上传到服务器。</p>
            </div>
            {/* 联系信息表单 */}
            <form onSubmit={handleSubmit} className="space-y-6">
              <Field htmlFor="name" label="你的名字" icon={<UserIcon className="h-5 w-5" />}>
                <input id="name" value={name} onChange={(event) => setName(event.target.value)} className="pixel-input" placeholder="如何称呼你" autoComplete="name" />
              </Field>
              <Field htmlFor="email" label="邮箱地址" icon={<MailIcon className="h-5 w-5" />}>
                <input type="email" id="email" value={email} onChange={(event) => setEmail(event.target.value)} className="pixel-input" placeholder="name@example.com" autoComplete="email" />
              </Field>
              <Field htmlFor="subject" label="主题（可选）" icon={<MessageSquareIcon className="h-5 w-5" />}>
                <input id="subject" value={subject} onChange={(event) => setSubject(event.target.value)} className="pixel-input" placeholder="这封邮件关于什么？" />
              </Field>
              <div>
                <label htmlFor="message" className="block text-lg font-bold mb-2">留言内容</label>
                <textarea id="message" value={message} onChange={(event) => setMessage(event.target.value)} rows={6} className="pixel-input resize-none" placeholder="写下你想说的话……" />
              </div>

              {/* 必填项缺失时显示错误信息 */}
              {error && <p role="alert" className="border-2 border-pixel-outline bg-destructive text-destructive-foreground p-3 font-bold">{error}</p>}

              <Button type="submit" className="pixel-button w-full text-lg py-6 rounded-none flex items-center justify-center">
                打开邮件客户端<SendIcon className="ml-2 h-5 w-5" />
              </Button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}

// 统一输入项的标签、图标和布局。
function Field({ htmlFor, label, icon, children }: { htmlFor: string; label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="flex items-center gap-2 text-lg font-bold mb-2">{icon}{label}</label>
      {children}
    </div>
  );
}
