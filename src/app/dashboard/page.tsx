"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useUser, useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2, Pencil, Trash2, Eye, PlusCircle, AlertCircle } from "lucide-react";
import { projectsApi, permissionsApi } from "@/lib/api";
import { IProject } from "@/types/api-types";
import { useToast } from "@/components/ToastContainer";
import { ProjectRole } from "@/lib/permissions";
import { mapApiErrorToToast } from "@/lib/toasts";
import ProjectForm from "@/components/ProjectForm";
import NewProjectPopup from "@/components/NewProjectPopup";

// Interface for project with role information
interface ProjectWithRole extends IProject {
  role?: string;
}

export default function Dashboard() {
  const { isLoaded, isSignedIn, user } = useUser();
  const { getToken } = useAuth();
  const router = useRouter();
  const { showToast, showSuccessToast, showErrorToast } = useToast();

  const [projects, setProjects] = useState<ProjectWithRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [projectPermissions, setProjectPermissions] = useState<
    Record<string, { canEdit: boolean; canDelete: boolean }>
  >({});

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedProject, setSelectedProject] =
    useState<ProjectWithRole | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);

  const [isPopupOpen, setIsPopupOpen] = useState(false);

  // Check if user can perform an action based on their role
  const canPerformAction = useCallback(async (
    project: ProjectWithRole,
    requiredRole: ProjectRole
  ): Promise<boolean> => {
    if (!user?.id) return false;

    try {
      // First check the project's role property
      if (project.role) {
        const roleValues = {
          [ProjectRole.OWNER]: 3,
          [ProjectRole.EDITOR]: 2,
          [ProjectRole.VIEWER]: 1,
        };

        const userRoleValue = roleValues[project.role as ProjectRole] || 0;
        const requiredRoleValue = roleValues[requiredRole] || 0;

        return userRoleValue >= requiredRoleValue;
      }

      // Fallback to API call if role is not in project object
      const userRole = await permissionsApi.getRole(
        project._id.toString(),
        user.id
      );
      if (!userRole) return false;

      const roleValues = {
        [ProjectRole.OWNER]: 3,
        [ProjectRole.EDITOR]: 2,
        [ProjectRole.VIEWER]: 1,
      };

      const userRoleValue = roleValues[userRole as ProjectRole] || 0;
      const requiredRoleValue = roleValues[requiredRole] || 0;

      return userRoleValue >= requiredRoleValue;
    } catch (err) {
      console.error("Error checking user role:", err);
      return false;
    }
  }, [user?.id]);

  // Fetch projects function
  const fetchProjects = useCallback(async () => {
    if (isSignedIn) {
      try {
        setLoading(true);
        const token = await getToken();
        if (!token) {
          throw new Error("Failed to get authentication token");
        }
        const data = await projectsApi.getAll(token);

        // Get role for each project
        const projectsWithRoles = await Promise.all(
          data.map(async (project) => {
            const role = await permissionsApi.getRole(
              project._id.toString(),
              user?.id || ""
            );
            // Convert null to undefined to match ProjectWithRole type
            return { ...project, role: role || undefined };
          })
        );
        setProjects(projectsWithRoles);

        // Fetch permissions for each project
        const permissions: Record<
          string,
          { canEdit: boolean; canDelete: boolean }
        > = {};
        for (const project of projectsWithRoles) {
          const [canEdit, canDelete] = await Promise.all([
            canPerformAction(project, ProjectRole.EDITOR),
            canPerformAction(project, ProjectRole.OWNER),
          ]);
          permissions[project._id.toString()] = { canEdit, canDelete };
        }
        setProjectPermissions(permissions);
      } catch (err: unknown) {
        showToast(mapApiErrorToToast(err));
        console.error("Error fetching projects:", err);
      } finally {
        setLoading(false);
      }
    }
  }, [isSignedIn, getToken, user?.id, showToast, canPerformAction]);

  // Fetch projects when component mounts
  useEffect(() => {
    if (isLoaded) {
      fetchProjects();
    }
  }, [isLoaded, fetchProjects]);

  // Create new project
  const handleCreateProject = async (formData: {
    name: string;
    summary: string;
  }) => {
    try {
      setActionLoading(true);
      const token = await getToken();
      if (!token) {
        throw new Error("Failed to get authentication token");
      }
      const newProject = await projectsApi.create(
        formData.name,
        formData.summary,
        token
      );

      // Add owner role to the new project for display
      const projectWithRole = {
        ...newProject,
        role: ProjectRole.OWNER,
      };

      setProjects([...projects, projectWithRole]);
      setShowCreateModal(false);
      showSuccessToast("Project created successfully");
    } catch (err: unknown) {
      showToast(mapApiErrorToToast(err));
      console.error("Error creating project:", err);
    } finally {
      setActionLoading(false);
    }
  };

  // Delete project
  const handleDeleteProject = async () => {
    if (!selectedProject) return;

    try {
      setActionLoading(true);
      const token = await getToken();
      if (!token) {
        throw new Error("Failed to get authentication token");
      }

      // Check if user has permission to delete
      if (selectedProject.role !== ProjectRole.OWNER) {
        showErrorToast("Only project owners can delete projects");
        setShowDeleteModal(false);
        return;
      }

      await projectsApi.delete(selectedProject._id.toString(), token);
      setProjects(projects.filter((p) => p._id !== selectedProject._id));
      setShowDeleteModal(false);
      setSelectedProject(null);

      showSuccessToast("Project deleted successfully");
    } catch (err: unknown) {
      showToast(mapApiErrorToToast(err));
      console.error("Error deleting project:", err);
    } finally {
      setActionLoading(false);
    }
  };

  // View project details
  const handleViewProject = (project: ProjectWithRole) => {
    router.push(`/projects/${project._id}`);
  };

  // Edit project
  const handleEditProject = async (project: ProjectWithRole) => {
    if (!user?.id) return;

    try {
      const canEdit = await canPerformAction(project, ProjectRole.OWNER);
      if (!canEdit) {
        showErrorToast("Only project owners can edit project details");
        return;
      }

      setSelectedProject(project);
      setShowEditModal(true);
    } catch (err) {
      console.error("Error checking edit permission:", err);
      showErrorToast("Failed to check edit permission");
    }
  };

  // Handle project update
  const handleUpdateProject = async (formData: {
    name: string;
    summary: string;
  }) => {
    if (!selectedProject) return;

    try {
      setActionLoading(true);
      const token = await getToken();
      if (!token) {
        throw new Error("Failed to get authentication token");
      }

      const updatedProject = await projectsApi.update(
        selectedProject._id.toString(),
        formData,
        token
      );

      // Update the projects list with the updated project
      setProjects(
        projects.map((p) =>
          p._id === selectedProject._id
            ? { ...updatedProject, role: selectedProject.role }
            : p
        )
      );

      setShowEditModal(false);
      setSelectedProject(null);
      showSuccessToast("Project updated successfully");
    } catch (err: unknown) {
      showToast(mapApiErrorToToast(err));
      console.error("Error updating project:", err);
    } finally {
      setActionLoading(false);
    }
  };

  // Open delete confirmation modal
  const openDeleteModal = async (project: ProjectWithRole) => {
    if (!user?.id) return;

    try {
      const canDelete = await canPerformAction(project, ProjectRole.OWNER);
      if (!canDelete) {
        showErrorToast("Only project owners can delete projects");
        return;
      }

      setSelectedProject(project);
      setShowDeleteModal(true);
    } catch (err) {
      console.error("Error checking delete permission:", err);
      showErrorToast("Failed to check delete permission");
    }
  };

  // Determine badge color based on role
  const getRoleBadgeVariant = (role?: string) => {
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
        <div className="bg-yellow-50 dark:bg-yellow-900/50 border border-yellow-200 dark:border-yellow-700 text-yellow-700 dark:text-yellow-100 p-4 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 mr-2" />
          <p>Please sign in to access your projects.</p>
        </div>
      </div>
    );
  }

  function showProjectsGrid() {
    if (projects.length === 0) {
      return (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-8 rounded-lg text-center">
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            You don&apos;t have any projects yet.
          </p>
          <Button
            className="m-auto"
            onClick={() => setIsPopupOpen(true)}
          >
            <PlusCircle className="h-5 w-5 mr-2" />
            Create your first project
          </Button>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project) => (
          <Card
            key={project._id.toString()}
            className="h-full cursor-pointer hover:shadow-lg transition-shadow duration-200"
            onClick={() => handleViewProject(project)}
          >
            <CardHeader>
              <div className="flex justify-between items-start">
                <CardTitle className="text-lg">
                  {project.name}
                </CardTitle>
                <Badge variant={getRoleBadgeVariant(project.role)}>
                  {project.role ??
                    (project.creatorId === user?.id ? "Owner" : "Member")}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <CardDescription className="mb-4 line-clamp-2">
                {project.summary}
              </CardDescription>
              <div className="space-y-2 text-sm text-muted-foreground mb-4">
                <p>Created: {formatDate(project.createdAt)}</p>
                <p>Last Updated: {formatDate(project.updatedAt)}</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleViewProject(project);
                  }}
                >
                  <Eye className="h-4 w-4 mr-1" />
                  View
                </Button>
                {projectPermissions[project._id.toString()]?.canEdit && (
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditProject(project);
                    }}
                    disabled={loading || actionLoading}
                  >
                    <Pencil className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                )}
                {projectPermissions[project._id.toString()]?.canDelete && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      openDeleteModal(project);
                    }}
                    disabled={loading || actionLoading}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="h-full bg-gray-50 dark:bg-gray-900">
      {/* Main Content Area */}
      <div className="p-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
            All Projects
          </h2>
          <Button onClick={() => setIsPopupOpen(true)}>
            <PlusCircle className="h-5 w-5 mr-2" />
            New Project
          </Button>
        </div>

        {loading && projects.length === 0 ? (
          <div className="flex justify-center items-center h-80">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          showProjectsGrid()
        )}
      </div>

      {/* Create Project Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Project</DialogTitle>
          </DialogHeader>
          <ProjectForm onSubmit={handleCreateProject} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateModal(false)}>
              Cancel
            </Button>
            <Button form="projectForm" type="submit" disabled={actionLoading}>
              {actionLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <PlusCircle className="h-5 w-5 mr-2" />
                  Create Project
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Project Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
          </DialogHeader>
          <ProjectForm
            initialData={selectedProject || undefined}
            onSubmit={handleUpdateProject}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
            <Button form="projectForm" type="submit" disabled={actionLoading}>
              {actionLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Pencil className="h-5 w-5 mr-2" />
                  Update Project
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
          </DialogHeader>
          <div className="text-center">
            <AlertCircle className="h-16 w-16 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">
              Are you sure you want to delete this project?
            </h3>
            <p className="text-sm text-muted-foreground">
              This action cannot be undone. All project data, specs, files, and
              comments will be permanently removed.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteModal(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteProject}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-5 w-5 mr-2" />
                  Delete
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Project Popup */}
      {isPopupOpen && (
        <NewProjectPopup
          onClose={() => setIsPopupOpen(false)}
          onProjectCreated={() => {
            // Refresh the projects list
            fetchProjects();
          }}
        />
      )}
    </div>
  );
}
