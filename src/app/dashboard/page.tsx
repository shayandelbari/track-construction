"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser, useAuth } from "@clerk/nextjs";
import { Button, Spinner, Badge, Modal, Card } from "flowbite-react";
import {
  PencilIcon,
  TrashIcon,
  EyeIcon,
  PlusCircleIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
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

  // Fetch projects function
  const fetchProjects = async () => {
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
  };

  // Fetch projects when component mounts
  useEffect(() => {
    if (isLoaded) {
      fetchProjects();
    }
  }, [isLoaded, isSignedIn, showToast, getToken]);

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

  // Check if user can perform an action based on their role
  const canPerformAction = async (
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
  const getRoleBadgeColor = (role?: string) => {
    switch (role) {
      case ProjectRole.OWNER:
        return "purple";
      case ProjectRole.EDITOR:
        return "blue";
      case ProjectRole.VIEWER:
        return "gray";
      default:
        return "gray";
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
        <Spinner size="xl" />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="bg-yellow-50 dark:bg-yellow-900/50 border border-yellow-200 dark:border-yellow-700 text-yellow-700 dark:text-yellow-100 p-4 rounded-lg flex items-center">
          <ExclamationCircleIcon className="h-5 w-5 mr-2" />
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
            color="blue"
            onClick={() => setIsPopupOpen(true)}
          >
            <PlusCircleIcon className="h-5 w-5 mr-2" />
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
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-lg font-medium text-gray-800 dark:text-white">
                {project.name}
              </h3>
              <Badge color={getRoleBadgeColor(project.role)}>
                {project.role ??
                  (project.creatorId === user?.id ? "Owner" : "Member")}
              </Badge>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
              {project.summary}
            </p>
            <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <p>Created: {formatDate(project.createdAt)}</p>
              <p>Last Updated: {formatDate(project.updatedAt)}</p>
            </div>
            <div className="mt-4 flex gap-2">
              <Button
                color="gray"
                size="xs"
                onClick={(e) => {
                  e.stopPropagation();
                  handleViewProject(project);
                }}
              >
                <EyeIcon className="h-4 w-4 mr-1" />
                View
              </Button>
              {projectPermissions[project._id.toString()]?.canEdit && (
                <Button
                  color="blue"
                  size="xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditProject(project);
                  }}
                  disabled={loading || actionLoading}
                >
                  <PencilIcon className="h-4 w-4 mr-1" />
                  Edit
                </Button>
              )}
              {projectPermissions[project._id.toString()]?.canDelete && (
                <Button
                  color="red"
                  size="xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    openDeleteModal(project);
                  }}
                  disabled={loading || actionLoading}
                >
                  <TrashIcon className="h-4 w-4 mr-1" />
                  Delete
                </Button>
              )}
            </div>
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
          <Button color="blue" onClick={() => setIsPopupOpen(true)}>
            <PlusCircleIcon className="h-5 w-5 mr-2" />
            New Project
          </Button>
        </div>

        {loading && projects.length === 0 ? (
          <div className="flex justify-center items-center h-80">
            <Spinner size="xl" />
          </div>
        ) : (
          showProjectsGrid()
        )}
      </div>

      {/* Create Project Modal */}
      <Modal show={showCreateModal} onClose={() => setShowCreateModal(false)}>
        <Modal.Header>Create New Project</Modal.Header>
        <Modal.Body>
          <ProjectForm onSubmit={handleCreateProject} />
        </Modal.Body>
        <Modal.Footer>
          <Button form="projectForm" type="submit" disabled={actionLoading}>
            {actionLoading ? (
              <Spinner size="sm" className="mr-2" />
            ) : (
              <PlusCircleIcon className="h-5 w-5 mr-2" />
            )}
            Create Project
          </Button>
          <Button color="gray" onClick={() => setShowCreateModal(false)}>
            Cancel
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit Project Modal */}
      <Modal show={showEditModal} onClose={() => setShowEditModal(false)}>
        <Modal.Header>Edit Project</Modal.Header>
        <Modal.Body>
          <ProjectForm
            initialData={selectedProject || undefined}
            onSubmit={handleUpdateProject}
          />
        </Modal.Body>
        <Modal.Footer>
          <Button form="projectForm" type="submit" disabled={actionLoading}>
            {actionLoading ? (
              <Spinner size="sm" className="mr-2" />
            ) : (
              <PencilIcon className="h-5 w-5 mr-2" />
            )}
            Update Project
          </Button>
          <Button color="gray" onClick={() => setShowEditModal(false)}>
            Cancel
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        show={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        size="md"
      >
        <Modal.Header>Confirm Deletion</Modal.Header>
        <Modal.Body>
          <div className="text-center">
            <ExclamationCircleIcon className="h-16 w-16 text-red-600 dark:text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-800 dark:text-white mb-2">
              Are you sure you want to delete this project?
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              This action cannot be undone. All project data, specs, files, and
              comments will be permanently removed.
            </p>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button
            color="red"
            onClick={handleDeleteProject}
            disabled={actionLoading}
          >
            {actionLoading ? (
              <Spinner size="sm" className="mr-2" />
            ) : (
              <TrashIcon className="h-5 w-5 mr-2" />
            )}
            Delete
          </Button>
          <Button color="gray" onClick={() => setShowDeleteModal(false)}>
            Cancel
          </Button>
        </Modal.Footer>
      </Modal>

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
