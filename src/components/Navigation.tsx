"use client";

import { UserButton, useUser } from "@clerk/nextjs";
import Link from "next/link";
import { FolderIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import { useState, useEffect } from "react";
import { projectsApi } from "@/lib/api";
import { IProject } from "@/types/api-types";
import { DarkThemeToggle } from "flowbite-react";

export default function Navigation() {
  const { isSignedIn } = useUser();
  const [projects, setProjects] = useState<IProject[]>([]);
  const [showProjectsDropdown, setShowProjectsDropdown] = useState(true);

  useEffect(() => {
    async function fetchProjects() {
      if (isSignedIn) {
        try {
          const data = await projectsApi.getAll();
          setProjects(data);
        } catch (err) {
          console.error("Error fetching projects:", err);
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
      <div className="flex-1 overflow-y-auto">
        <nav className="space-y-1">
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
              <ChevronDownIcon
                className={`h-4 w-4 transition-transform ${
                  showProjectsDropdown ? "transform rotate-180" : ""
                }`}
              />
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
        </nav>
      </div>

      {/* Bottom Section - Theme Toggle and User Button */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <DarkThemeToggle />
          <UserButton afterSignOutUrl="/" />
        </div>
      </div>
    </div>
  );
}
