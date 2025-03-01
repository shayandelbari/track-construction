'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { 
  Table, 
  Button, 
  Spinner, 
  Badge,
  Modal,
  Label,
  TextInput,
  Textarea,
  Tooltip
} from 'flowbite-react';
import { 
  PencilIcon, 
  TrashIcon, 
  EyeIcon, 
  PlusCircleIcon,
  ExclamationCircleIcon,
  LockClosedIcon
} from '@heroicons/react/24/outline';
import { projectsApi } from '@/lib/api';
import { IProject } from '@/types/api-types';
import { useToast } from '@/components/ToastContainer';
import { ProjectRole } from '@/lib/permissions';
import { mapApiErrorToToast } from '@/lib/toasts';

// Interface for project with role information
interface ProjectWithRole extends IProject {
  role?: string;
}

export default function Dashboard() {
  const { isLoaded, isSignedIn, user } = useUser();
  const router = useRouter();
  const { showToast, showSuccessToast, showErrorToast } = useToast();
  
  const [projects, setProjects] = useState<ProjectWithRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectWithRole | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    summary: ''
  });

  // Fetch projects when component mounts
  useEffect(() => {
    async function fetchProjects() {
      if (isSignedIn) {
        try {
          setLoading(true);
          const data = await projectsApi.getProjects();
          setProjects(data);
        } catch (err: any) {
          showToast(mapApiErrorToToast(err));
          console.error('Error fetching projects:', err);
        } finally {
          setLoading(false);
        }
      }
    }

    if (isLoaded) {
      fetchProjects();
    }
  }, [isLoaded, isSignedIn, showToast]);

  // Handle form input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  // Create new project
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.summary) {
      showErrorToast('Name and summary are required.');
      return;
    }
    
    try {
      setActionLoading(true);
      const newProject = await projectsApi.createProject(formData.name, formData.summary);
      
      // Add owner role to the new project for display
      const projectWithRole = { 
        ...newProject, 
        role: ProjectRole.OWNER 
      };
      
      setProjects([...projects, projectWithRole]);
      setShowCreateModal(false);
      setFormData({ name: '', summary: '' });
      
      showSuccessToast('Project created successfully');
    } catch (err: any) {
      showToast(mapApiErrorToToast(err));
      console.error('Error creating project:', err);
    } finally {
      setActionLoading(false);
    }
  };

  // Delete project
  const handleDeleteProject = async () => {
    if (!selectedProject) return;
    
    try {
      setActionLoading(true);
      
      // Check if user has permission to delete
      if (selectedProject.role !== ProjectRole.OWNER) {
        showErrorToast('Only project owners can delete projects');
        setShowDeleteModal(false);
        return;
      }
      
      await projectsApi.deleteProject(selectedProject._id.toString());
      setProjects(projects.filter(p => p._id !== selectedProject._id));
      setShowDeleteModal(false);
      setSelectedProject(null);
      
      showSuccessToast('Project deleted successfully');
    } catch (err: any) {
      showToast(mapApiErrorToToast(err));
      console.error('Error deleting project:', err);
    } finally {
      setActionLoading(false);
    }
  };

  // View project details
  const handleViewProject = (project: ProjectWithRole) => {
    router.push(`/projects/${project._id}`);
  };

  // Edit project
  const handleEditProject = (project: ProjectWithRole) => {
    // Only owners can edit projects
    if (project.role !== ProjectRole.OWNER) {
      showErrorToast('Only project owners can edit project details');
      return;
    }
    
    router.push(`/projects/${project._id}/edit`);
  };

  // Open delete confirmation modal
  const openDeleteModal = (project: ProjectWithRole) => {
    // Only owners can delete projects
    if (project.role !== ProjectRole.OWNER) {
      showErrorToast('Only project owners can delete projects');
      return;
    }
    
    setSelectedProject(project);
    setShowDeleteModal(true);
  };

  // Determine badge color based on role
  const getRoleBadgeColor = (role?: string) => {
    switch (role) {
      case ProjectRole.OWNER:
        return 'purple';
      case ProjectRole.EDITOR:
        return 'blue';
      case ProjectRole.VIEWER:
        return 'gray';
      default:
        return 'gray';
    }
  };

  // Format date for display
  const formatDate = (dateString: string | Date) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Check if user can perform an action
  const canPerformAction = (project: ProjectWithRole, requiredRole: ProjectRole) => {
    if (!project.role) return false;
    
    const roleValues = {
      [ProjectRole.OWNER]: 3,
      [ProjectRole.EDITOR]: 2,
      [ProjectRole.VIEWER]: 1
    };
    
    const userRoleValue = roleValues[project.role as ProjectRole] || 0;
    const requiredRoleValue = roleValues[requiredRole] || 0;
    
    return userRoleValue >= requiredRoleValue;
  };

  if (!isLoaded) {
    return (
      <div className="flex justify-center items-center h-96">
        <Spinner size="xl" />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="bg-yellow-50 dark:bg-yellow-900 border border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200 p-4 rounded-lg flex items-center">
          <ExclamationCircleIcon className="h-5 w-5 mr-2" />
          <p>Please sign in to access your projects.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">My Projects</h1>
        <Button color="blue" onClick={() => setShowCreateModal(true)}>
          <PlusCircleIcon className="h-5 w-5 mr-2" />
          Create Project
        </Button>
      </div>

      {loading && projects.length === 0 ? (
        <div className="flex justify-center items-center h-80">
          <Spinner size="xl" />
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-8 rounded-lg text-center">
          <p className="text-gray-500 dark:text-gray-400 mb-4">You don't have any projects yet.</p>
          <Button color="blue" onClick={() => setShowCreateModal(true)}>
            <PlusCircleIcon className="h-5 w-5 mr-2" />
            Create your first project
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table hoverable striped>
            <Table.Head>
              <Table.HeadCell>Name</Table.HeadCell>
              <Table.HeadCell>Summary</Table.HeadCell>
              <Table.HeadCell>Created</Table.HeadCell>
              <Table.HeadCell>Last Updated</Table.HeadCell>
              <Table.HeadCell>Your Role</Table.HeadCell>
              <Table.HeadCell>Actions</Table.HeadCell>
            </Table.Head>
            <Table.Body>
              {projects.map((project) => (
                <Table.Row key={project._id.toString()} className="bg-white dark:bg-gray-800 dark:border-gray-700">
                  <Table.Cell className="font-medium text-gray-900 dark:text-white">
                    {project.name}
                  </Table.Cell>
                  <Table.Cell className="max-w-md truncate">
                    {project.summary}
                  </Table.Cell>
                  <Table.Cell>
                    {formatDate(project.createdAt)}
                  </Table.Cell>
                  <Table.Cell>
                    {formatDate(project.updatedAt)}
                  </Table.Cell>
                  <Table.Cell>
                    <Badge color={getRoleBadgeColor(project.role)}>
                      {project.role || (project.creatorId === user?.id ? 'Owner' : 'Member')}
                    </Badge>
                  </Table.Cell>
                  <Table.Cell>
                    <div className="flex gap-2">
                      <Button color="gray" size="xs" onClick={() => handleViewProject(project)}>
                        <EyeIcon className="h-4 w-4" />
                      </Button>
                      
                      {canPerformAction(project, ProjectRole.OWNER) ? (
                        <Button color="blue" size="xs" onClick={() => handleEditProject(project)}>
                          <PencilIcon className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Tooltip content="Only owners can edit projects">
                          <Button color="blue" size="xs" disabled>
                            <LockClosedIcon className="h-4 w-4" />
                          </Button>
                        </Tooltip>
                      )}
                      
                      {canPerformAction(project, ProjectRole.OWNER) ? (
                        <Button color="red" size="xs" onClick={() => openDeleteModal(project)}>
                          <TrashIcon className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Tooltip content="Only owners can delete projects">
                          <Button color="red" size="xs" disabled>
                            <LockClosedIcon className="h-4 w-4" />
                          </Button>
                        </Tooltip>
                      )}
                    </div>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        </div>
      )}

      {/* Create Project Modal */}
      <Modal show={showCreateModal} onClose={() => setShowCreateModal(false)}>
        <Modal.Header>Create New Project</Modal.Header>
        <Modal.Body>
          <form id="createProjectForm" className="space-y-4" onSubmit={handleCreateProject}>
            <div>
              <Label htmlFor="name" value="Project Name" />
              <TextInput
                id="name"
                name="name"
                placeholder="Enter project name"
                required
                value={formData.name}
                onChange={handleInputChange}
              />
            </div>
            <div>
              <Label htmlFor="summary" value="Summary" />
              <Textarea
                id="summary"
                name="summary"
                placeholder="Brief description of the project"
                required
                rows={4}
                value={formData.summary}
                onChange={handleInputChange}
              />
            </div>
          </form>
        </Modal.Body>
        <Modal.Footer>
          <Button form="createProjectForm" type="submit" disabled={actionLoading}>
            {actionLoading ? <Spinner size="sm" className="mr-2" /> : <PlusCircleIcon className="h-5 w-5 mr-2" />}
            Create Project
          </Button>
          <Button color="gray" onClick={() => setShowCreateModal(false)}>
            Cancel
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal show={showDeleteModal} onClose={() => setShowDeleteModal(false)} size="md">
        <Modal.Header>Confirm Deletion</Modal.Header>
        <Modal.Body>
          <div className="text-center">
            <ExclamationCircleIcon className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Are you sure you want to delete this project?
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              This action cannot be undone. All project data, specs, files, and comments will be permanently removed.
            </p>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button color="red" onClick={handleDeleteProject} disabled={actionLoading}>
            {actionLoading ? <Spinner size="sm" className="mr-2" /> : <TrashIcon className="h-5 w-5 mr-2" />}
            Delete
          </Button>
          <Button color="gray" onClick={() => setShowDeleteModal(false)}>
            Cancel
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}