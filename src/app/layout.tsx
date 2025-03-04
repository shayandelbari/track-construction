'use client';

import {
  ClerkProvider,
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
  useUser,
} from "@clerk/nextjs";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { ToastContainer } from "@/components/ToastContainer";
import "./globals.css";
import { FolderIcon, HomeIcon, Cog6ToothIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import { useState, useEffect } from 'react';
import { projectsApi } from '@/lib/api';
import { IProject } from '@/types/api-types';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

function Navigation() {
  const { isSignedIn, user } = useUser();
  const [projects, setProjects] = useState<IProject[]>([]);
  const [showProjectsDropdown, setShowProjectsDropdown] = useState(false);

  useEffect(() => {
    async function fetchProjects() {
      if (isSignedIn) {
        try {
          const data = await projectsApi.getProjects();
          setProjects(data);
        } catch (err) {
          console.error('Error fetching projects:', err);
        }
      }
    }

    fetchProjects();
  }, [isSignedIn]);

  return (
    <div className="w-64 flex flex-col bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700">
      {/* Top Section - Logo */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <Link href="/" className="flex items-center space-x-2">
          <FolderIcon className="h-6 w-6 text-blue-500" />
          <span className="text-xl font-bold text-gray-900 dark:text-white">
            Track Construction
          </span>
        </Link>
      </div>

      {/* Middle Section - Navigation */}
      <div className="flex-1 overflow-y-auto p-4">
        <nav className="space-y-1">
          <Link 
            href="/dashboard" 
            className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <HomeIcon className="h-5 w-5" />
            <span>Dashboard</span>
          </Link>

          {/* Projects Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowProjectsDropdown(!showProjectsDropdown)}
              className="w-full flex items-center justify-between px-3 py-2 text-sm text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <div className="flex items-center space-x-2">
                <FolderIcon className="h-5 w-5" />
                <span>Projects</span>
              </div>
              <ChevronDownIcon className={`h-4 w-4 transition-transform ${showProjectsDropdown ? 'transform rotate-180' : ''}`} />
            </button>
            
            {showProjectsDropdown && (
              <div className="mt-1 ml-4 space-y-1">
                {projects.map((project) => (
                  <Link
                    key={project._id.toString()}
                    href={`/projects/${project._id}`}
                    className="block px-3 py-2 text-sm text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 truncate"
                  >
                    {project.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Settings Button */}
          <button
            onClick={() => window.location.href = '/user-profile'}
            className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <Cog6ToothIcon className="h-5 w-5" />
            <span>Settings</span>
          </button>
        </nav>
      </div>

      {/* Bottom Section - Auth */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <SignedIn>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
          <SignedOut>
            <div className="flex items-center gap-2">
              <SignInButton mode="modal">
                <button className="text-sm text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
                  Sign In
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button className="text-sm text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
                  Sign Up
                </button>
              </SignUpButton>
            </div>
          </SignedOut>
        </div>
      </div>
    </div>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" className="dark">
        <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
          <ToastContainer>
            <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
              <Navigation />
              {/* Main Content Area */}
              <div className="flex-1 overflow-y-auto">
                {children}
              </div>
            </div>
          </ToastContainer>
        </body>
      </html>
    </ClerkProvider>
  );
}
