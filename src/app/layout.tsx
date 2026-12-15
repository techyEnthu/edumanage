import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { DataProvider } from "@/lib/data-context";
import { ToastContainer } from "@/components/ui/ToastContainer";

export const metadata: Metadata = {
  title: "EduManage — Institute Management SaaS",
  description:
    "Modern institute management platform for students, faculty, courses, batches, attendance, fees, and notices.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900">
        <AuthProvider>
          <DataProvider>
            {children}
            <ToastContainer />
          </DataProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
