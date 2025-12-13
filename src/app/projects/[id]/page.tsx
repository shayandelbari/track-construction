"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useUser, useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Loader2, Pencil, Trash2, AlertCircle, Folder, Plus, ChevronDown, UserPlus, FolderPlus } from "lucide-react";
import { projectsApi, specsApi, filesApi, permissionsApi } from "@/lib/api";
import { IProject, IProjectSpec, IProjectFile } from "@/types/api-types";
import { useToast } from "@/components/ToastContainer";
import { mapApiErrorToToast, ToastType, createToast } from "@/lib/toasts";
import { ProjectRole } from "@/lib/permissions";
import SpecTable from "@/components/SpecTable";
import SpecPanel from "@/components/SpecPanel";
import ProjectForm from "@/components/ProjectForm";
import FilesPopup from "@/components/FilesPopup";
import { ConfirmationModal } from "@/components";
import Image from "next/image";

interface SearchUser {
  id: string;
  firstName?: string;
  lastName?: string;
  username?: string;
  imageUrl: string;
  emailAddresses: Array<{ emailAddress: string }>;
  role: ProjectRole;
}

export default function ProjectPage() {
  const params = useParams();
  const router = useRouter();
  const { isLoaded, isSignedIn, user } = useUser();
  const { getToken } = useAuth();
  const { showToast } = useToast();

  const [project, setProject] = useState<IProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<ProjectRole | undefined>(undefined);
  const [specs, setSpecs] = useState<IProjectSpec[]>([]);
  const [selectedSpec, setSelectedSpec] = useState<IProjectSpec | null>(null);
  const [showSpecPanel, setShowSpecPanel] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showFilesPopup, setShowFilesPopup] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [files, setFiles] = useState<IProjectFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [showShareModal, setShowShareModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [selectedUser, setSelectedUser] = useState<SearchUser | null>(null);
  const [selectedRole, setSelectedRole] = useState<ProjectRole>(
    ProjectRole.VIEWER
  );
  const [isSearching, setIsSearching] = useState(false);
  const [showRoleSelector, setShowRoleSelector] = useState(false);
  const [showShareConfirmation, setShowShareConfirmation] = useState(false);
  const [showRemoveConfirmation, setShowRemoveConfirmation] = useState(false);
  const [projectUsers, setProjectUsers] = useState<SearchUser[]>([]);
  const [, setLoadingUsers] = useState(false);

  useEffect(() => {
    async function fetchProject() {
      if (isSignedIn && params.id) {
        try {
          setLoading(true);
          const token = await getToken();
          if (!token) {
            throw new Error("Failed to get authentication token");
          }
          const data = await projectsApi.getOne(params.id as string, token);
          setProject(data);

          // Fetch user's role for this project
          const role = await permissionsApi.getRole(
            params.id as string,
            user?.id || ""
          );
          setUserRole(role as ProjectRole);

          // Fetch specs
          const specsData = await specsApi.getAll(params.id as string, token);
          setSpecs(specsData);
        } catch (err: unknown) {
          showToast(mapApiErrorToToast(err));
          console.error("Error fetching project:", err);
        } finally {
          setLoading(false);
        }
      }
    }

    if (isLoaded) {
      fetchProject();
    }
  }, [isLoaded, isSignedIn, params.id, showToast, user?.id, getToken]);

  const fetchProjectDetails = useCallback(async () => {
    try {
      setLoading(true);
      const token = await getToken();
      if (!token) {
        throw new Error("Failed to get authentication token");
      }
      const data = await projectsApi.getOne(params.id as string, token);
      setProject(data);

      // Fetch user's role for this project
      const role = await permissionsApi.getRole(
        params.id as string,
        user?.id ?? ""
      );
      setUserRole(role as ProjectRole);

      // Fetch specs
      const specsData = await specsApi.getAll(params.id as string, token);
      setSpecs(specsData);
    } catch (err: unknown) {
      showToast(mapApiErrorToToast(err));
      console.error("Error fetching project:", err);
    } finally {
      setLoading(false);
    }
  }, [params.id, getToken, user?.id, showToast]);

  const fetchFiles = useCallback(async () => {
    try {
      setLoadingFiles(true);
      const token = await getToken();
      if (!token) {
        throw new Error("Failed to get authentication token");
      }
      const filesData = await filesApi.getAll(params.id as string, token);
      setFiles(filesData);
    } catch (error: unknown) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setLoadingFiles(false);
    }
  }, [params.id, getToken, showToast]);

  // Handle project deletion
  const handleDeleteProject = async () => {
    if (!project || !user?.id) return;

    try {
      setActionLoading(true);
      const token = await getToken();
      if (!token) {
        throw new Error("Failed to get authentication token");
      }
      await projectsApi.delete(project._id.toString(), token);
      router.push("/dashboard");
      showToast(createToast(ToastType.SUCCESS, "Project deleted successfully"));
    } catch (err: unknown) {
      showToast(mapApiErrorToToast(err));
      console.error("Error deleting project:", err);
    } finally {
      setActionLoading(false);
      setShowDeleteModal(false);
    }
  };

  // Handle project update
  const handleUpdateProject = async (formData: {
    name: string;
    summary: string;
  }) => {
    if (!project) return;

    try {
      const token = await getToken();
      if (!token) {
        throw new Error("Failed to get authentication token");
      }
      const updatedProject = await projectsApi.update(
        project._id.toString(),
        formData,
        token
      );
      setProject(updatedProject);
      setShowEditModal(false);
      showToast(createToast(ToastType.SUCCESS, "Project updated successfully"));
    } catch (err: unknown) {
      showToast(mapApiErrorToToast(err));
      console.error("Error updating project:", err);
    }
  };

  // Handle spec selection
  const handleSpecSelect = (spec: IProjectSpec) => {
    // Blur the button to remove focus
    (document.activeElement as HTMLElement)?.blur();
    setSelectedSpec(spec);
    setShowSpecPanel(true);
  };

  // Handle spec panel close
  const handleSpecPanelClose = () => {
    setShowSpecPanel(false);
    setSelectedSpec(null);
  };

  // Handle spec deletion
  const handleDeleteSpec = async (specId: string) => {
    if (!project) return;

    try {
      await specsApi.delete(project._id.toString(), specId);
      setSpecs(specs.filter((spec) => spec._id !== specId));
      showToast(createToast(ToastType.SUCCESS, "Spec deleted successfully"));
    } catch (err: unknown) {
      showToast(mapApiErrorToToast(err));
      console.error("Error deleting spec:", err);
    }
  };

  // Handle spec edit
  const handleEditSpec = (specId: string) => {
    if (!project) return;
    router.push(`/projects/${project._id}/specs/edit?specId=${specId}`);
  };

  // Determine badge color based on role
  const getRoleBadgeVariant = (role?: ProjectRole) => {
    switch (role) {
      case ProjectRole.OWNER:
        return "default";
      case ProjectRole.EDITOR:
        return "secondary";
      case ProjectRole.VIEWER:
        return "outline";
      default:
        return "outline";
    }
  };

  // Format date for display
  const formatDate = (dateString: string | Date) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const handleFileUpload = async (file: File) => {
    try {
      const uploadedFile = await filesApi.upload(params.id as string, file);
      setFiles((prev) => [uploadedFile, ...prev]);
      showToast(createToast(ToastType.SUCCESS, "File uploaded successfully"));
    } catch (error: unknown) {
      showToast(mapApiErrorToToast(error));
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    try {
      await filesApi.delete(params.id as string, fileId);
      setFiles((prev) => prev.filter((file) => file._id !== fileId));
      showToast(createToast(ToastType.SUCCESS, "File deleted successfully"));
    } catch (error: unknown) {
      showToast(mapApiErrorToToast(error));
    }
  };

  const handleSearchUsers = async () => {
    if (!searchQuery.trim()) return;

    try {
      setIsSearching(true);
      const response = await fetch(
        `/api/users/search?query=${encodeURIComponent(searchQuery)}`,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to search users");
      }

      const data = await response.json();

      // Filter out users who already have access to the project and the current user
      const filteredUsers = data.users.filter(
        (searchUser: SearchUser) =>
          !projectUsers.some(
            (projectUser) => projectUser.id === searchUser.id
          ) && searchUser.id !== user?.id
      );

      setSearchResults(filteredUsers);
    } catch (error) {
      console.error("Error searching users:", error);
      showToast(createToast(ToastType.ERROR, "Failed to search users"));
    } finally {
      setIsSearching(false);
    }
  };

  const handleUserSelect = (user: SearchUser) => {
    setSelectedUser(user);
    setShowRoleSelector(true);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleRoleSelect = (role: ProjectRole) => {
    setSelectedRole(role);
    setShowShareConfirmation(true);
  };

  const handleShareProject = async () => {
    if (!selectedUser || !project) return;

    try {
      setActionLoading(true);
      const token = await getToken();
      if (!token) {
        throw new Error("Failed to get authentication token");
      }

      await projectsApi.share(
        project._id.toString(),
        selectedUser.id,
        selectedRole,
        token
      );
      showToast(createToast(ToastType.SUCCESS, "Project shared successfully"));
      setShowShareModal(false);
      setSearchQuery("");
      setSearchResults([]);
      setSelectedUser(null);
      setSelectedRole(ProjectRole.VIEWER);
      setShowRoleSelector(false);
      setShowShareConfirmation(false);
    } catch (err: unknown) {
      showToast(mapApiErrorToToast(err));
      console.error("Error sharing project:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const fetchProjectUsers = useCallback(async () => {
    if (!project) return;

    try {
      setLoadingUsers(true);
      const token = await getToken();
      if (!token) {
        throw new Error("Failed to get authentication token");
      }
      const users = await projectsApi.getUsers(project._id.toString(), token);
      setProjectUsers(users);
    } catch (error: unknown) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setLoadingUsers(false);
    }
  }, [project, getToken, showToast]);

  useEffect(() => {
    if (params.id) {
      fetchProjectDetails();
      fetchFiles();
    }
  }, [params.id, fetchFiles, fetchProjectDetails]);

  const handleUpdateUserRole = async (userId: string, newRole: ProjectRole) => {
    if (!project) return;

    try {
      setActionLoading(true);
      const token = await getToken();
      if (!token) {
        throw new Error("Failed to get authentication token");
      }
      await projectsApi.updateUserRole(
        project._id.toString(),
        userId,
        newRole,
        token
      );
      showToast(
        createToast(ToastType.SUCCESS, "User role updated successfully")
      );
      fetchProjectUsers(); // Refresh the users list
    } catch (error: unknown) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveUser = async (userId: string) => {
    if (!project) return;

    try {
      setActionLoading(true);
      const token = await getToken();
      if (!token) {
        throw new Error("Failed to get authentication token");
      }
      await projectsApi.removeUser(project._id.toString(), userId, token);
      showToast(
        createToast(ToastType.SUCCESS, "User access removed successfully")
      );
      fetchProjectUsers(); // Refresh the users list
      setShowRemoveConfirmation(false); // Close the confirmation modal
      setSelectedUser(null); // Clear the selected user
    } catch (error: unknown) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    if (showShareModal) {
      fetchProjectUsers();
    }
  }, [showShareModal, fetchProjectUsers]);

  if (!isLoaded) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="bg-yellow-50 dark:bg-yellow-900 border border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200 p-4 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 mr-2" />
          <p>Please sign in to view project details.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 p-4 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 mr-2" />
          <p>Project not found or you don&apos;t have access to it.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Project Header */}
      <div className="flex justify-between items-start mb-8">
        <div className="flex-1 mr-4">
          <div className="flex items-center space-x-3">
            <Folder className="h-8 w-8 text-blue-500" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                {project.name}
              </h1>
              <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                <span>Created: {formatDate(project.createdAt)}</span>
                <span>Updated: {formatDate(project.updatedAt)}</span>
                <Badge variant={getRoleBadgeVariant(userRole)}>
                  {userRole ?? "Member"}
                </Badge>
              </div>
            </div>
          </div>
        </div>
        <div className="flex space-x-2 flex-shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilesPopup(true)}
          >
            <FolderPlus className="h-4 w-4" />
          </Button>
          {userRole === ProjectRole.OWNER && (
            <>
              <Button
                size="sm"
                onClick={() => setShowEditModal(true)}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setShowDeleteModal(true)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
              <div className="relative">
                <div
                  className="flex items-center px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                  onClick={() => setShowShareModal(!showShareModal)}
                >
                  <UserPlus className="h-4 w-4 mr-1" />
                  Share
                  <ChevronDown
                    className={`h-4 w-4 ml-1 transition-transform ${
                      showShareModal ? "rotate-180" : ""
                    }`}
                  />
                </div>
                {showShareModal && (
                  <div className="absolute right-0 mt-2 w-96 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50">
                    <div className="p-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                        Share Project
                      </h3>

                      {/* search input */}
                      <Input
                        type="text"
                        placeholder="Add people by name or email..."
                        value={searchQuery}
                        onChange={(e) => {
                          const value = e.target.value;
                          setSearchQuery(value);
                          if (value.trim()) {
                            handleSearchUsers();
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleSearchUsers();
                          }
                        }}
                        className="w-full mb-4 rounded-full bg-white dark:bg-gray-700"
                        autoFocus
                      />

                      {/* Content Area - Conditionally show search results or current users */}
                      <div className="max-h-96 overflow-y-auto">
                        {searchQuery ? (
                          // Search Results
                          <div className="space-y-2">
                            {isSearching ? (
                              <div className="flex items-center justify-center py-4">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span className="ml-2 text-gray-500">
                                  Searching...
                                </span>
                              </div>
                            ) : searchResults.length === 0 ? (
                              <div className="text-center py-4 text-gray-500">
                                No users found. Try a different search.
                              </div>
                            ) : (
                              searchResults.map((user) => (
                                <div
                                  key={user.id}
                                  onClick={() => handleUserSelect(user)}
                                  className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors rounded-lg"
                                >
                                  <div className="flex items-center gap-3">
                                    <Image
                                      src={user.imageUrl}
                                      alt={
                                        user.firstName ||
                                        user.username ||
                                        "User"
                                      }
                                      width={32}
                                      height={32}
                                      className="w-8 h-8 rounded-full flex-shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <div className="font-medium text-gray-900 dark:text-white truncate">
                                        {user.firstName} {user.lastName}
                                      </div>
                                      <div className="text-sm text-gray-500 dark:text-gray-400 truncate">
                                        {user.emailAddresses[0]?.emailAddress}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        ) : (
                          // Current Users List
                          <div className="space-y-2">
                            {/* Current User (Always show first) */}
                            {user && (
                              <div className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3 min-w-0">
                                    <Image
                                      src={user.imageUrl}
                                      alt={
                                        user.fullName || user.username || "User"
                                      }
                                      width={32}
                                      height={32}
                                      className="w-8 h-8 rounded-full flex-shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <div className="font-medium text-gray-900 dark:text-white truncate">
                                        {user.fullName}{" "}
                                        <span className="text-gray-500">
                                          (you)
                                        </span>
                                      </div>
                                      <div className="text-sm text-gray-500 dark:text-gray-400 truncate">
                                        {user.primaryEmailAddress
                                          ?.emailAddress || ""}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center">
                                    <span className="text-sm font-medium text-purple-600 dark:text-purple-400">
                                      Owner
                                    </span>
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Other Project Users */}
                            {projectUsers
                              .filter(
                                (projectUser) => projectUser.id !== user?.id
                              )
                              .map((projectUser) => (
                                <div
                                  key={projectUser.id}
                                  className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3 min-w-0">
                                      <Image
                                        src={projectUser.imageUrl}
                                        alt={
                                          projectUser.firstName ||
                                          projectUser.username ||
                                          "User"
                                        }
                                        width={32}
                                        height={32}
                                        className="w-8 h-8 rounded-full flex-shrink-0"
                                      />
                                      <div className="min-w-0">
                                        <div className="font-medium text-gray-900 dark:text-white truncate">
                                          {projectUser.firstName}{" "}
                                          {projectUser.lastName}
                                        </div>
                                        <div className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-[200px]">
                                          {
                                            projectUser.emailAddresses[0]
                                              ?.emailAddress
                                          }
                                        </div>
                                      </div>
                                    </div>
                                    <div className="flex items-center space-x-2 ml-4">
                                      {projectUser.role ===
                                      ProjectRole.OWNER ? (
                                        <span className="text-sm font-medium text-purple-600 dark:text-purple-400">
                                          Owner
                                        </span>
                                      ) : (
                                        <DropdownMenu>
                                          <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" className="h-auto p-0 text-sm text-gray-600 dark:text-gray-300">
                                              {projectUser.role ===
                                              ProjectRole.EDITOR
                                                ? "Editor"
                                                : "Viewer"}
                                              <ChevronDown className="ml-1 h-3 w-3" />
                                            </Button>
                                          </DropdownMenuTrigger>
                                          <DropdownMenuContent>
                                            <DropdownMenuItem
                                              onClick={() =>
                                                handleUpdateUserRole(
                                                  projectUser.id,
                                                  ProjectRole.VIEWER
                                                )
                                              }
                                            >
                                              Change to Viewer
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                              onClick={() =>
                                                handleUpdateUserRole(
                                                  projectUser.id,
                                                  ProjectRole.EDITOR
                                                )
                                              }
                                            >
                                              Change to Editor
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                              onClick={() => {
                                                setSelectedUser(projectUser);
                                                setShowRemoveConfirmation(true);
                                              }}
                                              className="text-red-600 dark:text-red-400"
                                            >
                                              Remove Access
                                            </DropdownMenuItem>
                                          </DropdownMenuContent>
                                        </DropdownMenu>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Project Summary */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden mb-8">
        <div className="px-6 py-4">
          <div className="prose prose-lg dark:prose-invert max-w-none">
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              {project.summary}
            </p>
          </div>
        </div>
      </div>

      {/* Project Content */}
      <div className="space-y-8">
        {/* Specs Table */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Specifications
            </h2>
            {userRole !== ProjectRole.VIEWER && (
              <Button
                variant="default"
                size="sm"
                onClick={() =>
                  router.push(`/projects/${project._id}/specs/new`)
                }
              >
                <Plus className="h-4 w-4 mr-2" />
                New Spec
              </Button>
            )}
          </div>
          <SpecTable
            specs={specs}
            projectId={project._id.toString()}
            onSpecUpdate={
              userRole !== ProjectRole.VIEWER ? handleEditSpec : () => {}
            }
            onSpecDelete={
              userRole !== ProjectRole.VIEWER ? handleDeleteSpec : () => {}
            }
            onSpecSelect={handleSpecSelect}
            isViewer={userRole === ProjectRole.VIEWER}
          />
        </div>
      </div>

      {/* Spec Panel */}
      {selectedSpec && (
        <SpecPanel
          spec={selectedSpec}
          projectId={project._id.toString()}
          show={showSpecPanel}
          onClose={handleSpecPanelClose}
          onSpecUpdate={
            userRole !== ProjectRole.VIEWER ? handleEditSpec : () => {}
          }
          onSpecDelete={
            userRole !== ProjectRole.VIEWER ? handleDeleteSpec : () => {}
          }
          isViewer={userRole === ProjectRole.VIEWER}
        />
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        show={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteProject}
        title="Delete Project"
        message={`Are you sure you want to delete "${project.name}"?`}
        submessage="This action cannot be undone. All project data, specs, files, and comments will be permanently removed."
        isLoading={actionLoading}
      />

      {/* Edit Project Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
          </DialogHeader>
          <ProjectForm initialData={project} onSubmit={handleUpdateProject} />
          <DialogFooter>
            <Button form="projectForm" type="submit" variant="default">
              Update Project
            </Button>
            <Button variant="secondary" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Role Selection Modal */}
      <Dialog open={showRoleSelector} onOpenChange={setShowRoleSelector}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Select Access Level</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Image
                src={selectedUser?.imageUrl || "/default-image.png"}
                alt={
                  selectedUser?.firstName || selectedUser?.username || "User"
                }
                width={40}
                height={40}
                className="w-10 h-10 rounded-full"
              />
              <div>
                <div className="font-medium">
                  {selectedUser?.firstName} {selectedUser?.lastName}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {selectedUser?.emailAddresses[0]?.emailAddress}
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Choose Access Level
              </label>
              <div className="space-y-2">
                <div
                  onClick={() => handleRoleSelect(ProjectRole.VIEWER)}
                  className="group p-4 border-2 border-gray-200 dark:border-gray-700 rounded-lg hover:border-blue-500 dark:hover:border-blue-500 cursor-pointer transition-all duration-200 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        Viewer
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        Can view project details, specs, and files
                      </div>
                    </div>
                    <div className="w-5 h-5 border-2 border-gray-300 dark:border-gray-600 rounded-full group-hover:border-blue-500 dark:group-hover:border-blue-500 transition-colors" />
                  </div>
                </div>
                <div
                  onClick={() => handleRoleSelect(ProjectRole.EDITOR)}
                  className="group p-4 border-2 border-gray-200 dark:border-gray-700 rounded-lg hover:border-blue-500 dark:hover:border-blue-500 cursor-pointer transition-all duration-200 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        Editor
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        Can edit specs, add comments, and upload files
                      </div>
                    </div>
                    <div className="w-5 h-5 border-2 border-gray-300 dark:border-gray-600 rounded-full group-hover:border-blue-500 dark:group-hover:border-blue-500 transition-colors" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Confirmation Modal */}
      <Dialog open={showShareConfirmation} onOpenChange={setShowShareConfirmation}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Share</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Image
                src={selectedUser?.imageUrl || "/default-image.png"}
                alt={
                  selectedUser?.firstName || selectedUser?.username || "User"
                }
                width={40}
                height={40}
                className="w-10 h-10 rounded-full"
              />
              <div>
                <div className="font-medium">
                  {selectedUser?.firstName} {selectedUser?.lastName}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {selectedUser?.emailAddresses[0]?.emailAddress}
                </div>
              </div>
            </div>
            <div className="text-center">
              <p className="text-gray-700 dark:text-gray-300">
                Are you sure you want to give {selectedUser?.firstName}{" "}
                {selectedUser?.lastName} {selectedRole.toLowerCase()} access to
                this project?
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="default"
              onClick={handleShareProject}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Sharing...
                </>
              ) : (
                "Confirm Share"
              )}
            </Button>
            <Button variant="secondary" onClick={() => setShowShareConfirmation(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove Access Confirmation Modal */}
      <Dialog open={showRemoveConfirmation} onOpenChange={setShowRemoveConfirmation}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remove Access</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Image
                src={selectedUser?.imageUrl || "/default-image.png"}
                alt={
                  selectedUser?.firstName || selectedUser?.username || "User"
                }
                width={40}
                height={40}
                className="w-10 h-10 rounded-full"
              />
              <div>
                <div className="font-medium">
                  {selectedUser?.firstName} {selectedUser?.lastName}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {selectedUser?.emailAddresses[0]?.emailAddress}
                </div>
              </div>
            </div>
            <div className="text-center">
              <p className="text-gray-700 dark:text-gray-300">
                Are you sure you want to remove {selectedUser?.firstName}{" "}
                {selectedUser?.lastName}&apos;s access to this project?
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="destructive"
              onClick={() =>
                selectedUser?.id && handleRemoveUser(selectedUser.id)
              }
              disabled={actionLoading}
            >
              {actionLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Removing...
                </>
              ) : (
                "Remove Access"
              )}
            </Button>
            <Button variant="secondary" onClick={() => setShowRemoveConfirmation(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Files Popup Modal */}
      <FilesPopup
        show={showFilesPopup}
        onClose={() => setShowFilesPopup(false)}
        files={files}
        userRole={userRole}
        isLoading={loadingFiles}
        onDelete={handleDeleteFile}
        onUpload={handleFileUpload}
      />
    </div>
  );
}
