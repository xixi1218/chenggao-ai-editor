import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "成稿 · 公众号创作实验室",
  description: "让每一次修改都有依据。编辑文章、整理风格、核对来源，并导出公众号正文。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
