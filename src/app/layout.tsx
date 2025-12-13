import { ClerkProvider } from "@clerk/nextjs";
import { Geist, Geist_Mono } from "next/font/google";
import { ToastContainer } from "@/components/ToastContainer";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";
import Navigation from "@/components/Navigation";
import { SignedIn } from "@clerk/nextjs";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" className="dark">
        <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        >
          <ToastProvider>
            <ToastContainer>
              <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
                <SignedIn>
                  <Navigation />
                </SignedIn>
                {/* Main Content Area */}
                <div className="flex-1 overflow-y-auto">{children}</div>
              </div>
            </ToastContainer>
          </ToastProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
