import { ClerkProvider } from "@clerk/nextjs";
import { Geist, Geist_Mono } from "next/font/google";
import { ToastContainer } from "@/components/ToastContainer";
import "./globals.css";
import { Flowbite } from "flowbite-react";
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
          <Flowbite
            theme={{
              theme: {
                button: {
                  color: {
                    primary: "bg-primary-600 hover:bg-primary-700 text-white",
                    secondary:
                      "bg-secondary-600 hover:bg-secondary-700 text-white",
                  },
                },
                modal: {
                  root: {
                    base: "fixed top-0 right-0 left-0 z-50 h-modal h-screen overflow-y-auto overflow-x-hidden md:inset-0 md:h-full",
                    show: {
                      on: "flex bg-gray-900 bg-opacity-50 dark:bg-opacity-80",
                      off: "hidden",
                    },
                  },
                  content: {
                    base: "relative h-full w-full p-4 md:h-auto",
                    inner:
                      "relative rounded-lg bg-white shadow dark:bg-gray-800",
                  },
                  body: {
                    base: "p-6 flex-1 overflow-auto",
                    popup: "p-6",
                  },
                  header: {
                    base: "flex items-start justify-between rounded-t dark:border-gray-600 border-b p-5",
                    title: "text-xl font-medium text-gray-900 dark:text-white",
                    close: {
                      base: "ml-auto inline-flex items-center rounded-lg bg-transparent p-1.5 text-sm text-gray-400 hover:bg-gray-200 hover:text-gray-900 dark:hover:bg-gray-600 dark:hover:text-white",
                    },
                  },
                },
                dropdown: {
                  floating: {
                    target: "w-fit",
                    base: "z-10 rounded-lg divide-y divide-gray-100 shadow bg-white dark:bg-gray-800 dark:divide-gray-700",
                    content: "py-1 text-sm text-gray-700 dark:text-gray-200",
                    item: {
                      base: "flex items-center justify-start py-2 px-4 text-sm text-gray-700 cursor-pointer w-full hover:bg-gray-100 focus:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-600 focus:outline-none dark:hover:text-white dark:focus:bg-gray-600 dark:focus:text-white",
                    },
                  },
                },
                textInput: {
                  field: {
                    input: {
                      base: "rounded-lg bg-gray-50 border border-gray-300 text-gray-900 focus:border-primary-500 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 dark:focus:border-primary-500 dark:focus:ring-primary-500",
                    },
                  },
                },
                card: {
                  root: {
                    base: "flex rounded-lg border border-gray-200 bg-white shadow-md dark:border-gray-700 dark:bg-gray-800",
                  },
                },
              },
            }}
          >
            <ToastContainer>
              <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
                <SignedIn>
                  <Navigation />
                </SignedIn>
                {/* Main Content Area */}
                <div className="flex-1 overflow-y-auto">{children}</div>
              </div>
            </ToastContainer>
          </Flowbite>
        </body>
      </html>
    </ClerkProvider>
  );
}
