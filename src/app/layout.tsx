import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/auth-provider";
import { Navbar } from "@/components/layout/navbar";

export const metadata: Metadata = {
  title: "Pixora — Image & Motion Studio",
  description:
    "Create images from a prompt and turn captions into animated motion cards.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased selection:bg-accent selection:text-background">
      <body className="min-h-full flex flex-col text-foreground bg-background">
        <AuthProvider>
          <Navbar />
          <div className="pt-16 flex flex-col flex-1">
            {children}
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
