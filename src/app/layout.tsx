import { type Metadata } from "next";
import {
  ClerkProvider,
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from "@clerk/nextjs";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { ToastContainer } from "@/components/ToastContainer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Track Construction - Project Management",
  description: "Manage construction projects efficiently with real-time tracking and collaboration",
};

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
          <ToastContainer>
            <header className="flex justify-between items-center p-4 gap-4 h-16 border-b">
              <div>
                <Link href="/" className="text-xl font-bold">
                  Track Construction
                </Link>
              </div>
              <div className="flex items-center gap-4">
                <SignedIn>
                  <Link href="/dashboard" className="mr-4">
                    Dashboard
                  </Link>
                  <UserButton afterSignOutUrl="/" />
                </SignedIn>
                <SignedOut>
                  <SignInButton />
                  <SignUpButton />
                </SignedOut>
              </div>
            </header>
            {children}
          </ToastContainer>
        </body>
      </html>
    </ClerkProvider>
  );
}
