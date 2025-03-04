'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, useAuth } from '@clerk/nextjs';
import { 
  Button, 
  Spinner, 
  Badge,
  Card,
  Table,
  Modal
} from 'flowbite-react';
import { 
  PencilIcon, 
  TrashIcon, 
  ExclamationCircleIcon,
  FolderIcon,
  PlusIcon
} from '@heroicons/react/24/outline';
import { projectsApi, specsApi } from '@/lib/api';
import { IProject, IProjectSpec } from '@/types/api-types';
import { useToast } from '@/components/ToastContainer';
import { mapApiErrorToToast, ToastType, createToast } from '@/lib/toasts';
import { ProjectRole } from '@/lib/permissions';
import { permissionsApi } from '@/lib/api';
import SpecTable from '@/components/SpecTable';
import SpecPanel from '@/components/SpecPanel';
import ProjectForm from '@/components/ProjectForm';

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

  useEffect(() => {
    async function fetchProject() {
      if (isSignedIn && params.id) {
        try {
          setLoading(true);
          const token = await getToken();
          if (!token) {
            throw new Error('Failed to get authentication token');
          }
          const data = await projectsApi.getProject(params.id as string, token);
          setProject(data);
          
          // Fetch user's role for this project
          const role = await permissionsApi.getRole(params.id as string, user?.id || '');
          setUserRole(role as ProjectRole);

          // Fetch specs
          const specsData = await specsApi.getSpecs(params.id as string);
          setSpecs(specsData);
        } catch (err: any) {
          showToast(mapApiErrorToToast(err));
          console.error('Error fetching project:', err);
        } finally {
          setLoading(false);
        }
      }
    }

    if (isLoaded) {
      fetchProject();
    }
  }, [isLoaded, isSignedIn, params.id, showToast, user?.id, getToken]);

  // Handle project deletion
  const handleDeleteProject = async () => {
    if (!project || !user?.id) return;
    
    try {
      const token = await getToken();
      if (!token) {
        throw new Error('Failed to get authentication token');
      }
      await projectsApi.deleteProject(project._id.toString(), token);
      router.push('/dashboard');
    } catch (err: any) {
      showToast(mapApiErrorToToast(err));
      console.error('Error deleting project:', err);
    }
  };

  // Handle project update
  const handleUpdateProject = async (formData: { name: string; summary: string }) => {
    if (!project) return;
    
    try {
      const token = await getToken();
      if (!token) {
        throw new Error('Failed to get authentication token');
      }
      const updatedProject = await projectsApi.updateProject(project._id.toString(), formData, token);
      setProject(updatedProject);
      setShowEditModal(false);
      showToast(createToast(ToastType.SUCCESS, 'Project updated successfully'));
    } catch (err: any) {
      showToast(mapApiErrorToToast(err));
      console.error('Error updating project:', err);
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
      await specsApi.deleteSpec(project._id.toString(), specId);
      setSpecs(specs.filter(spec => spec._id !== specId));
      showToast(createToast(ToastType.SUCCESS, 'Spec deleted successfully'));
    } catch (err: any) {
      showToast(mapApiErrorToToast(err));
      console.error('Error deleting spec:', err);
    }
  };

  // Handle spec edit
  const handleEditSpec = (specId: string) => {
    if (!project) return;
    router.push(`/projects/${project._id}/specs/edit?specId=${specId}`);
  };

  // Determine badge color based on role
  const getRoleBadgeColor = (role?: ProjectRole) => {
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
        <div className="bg-yellow-50 dark:bg-yellow-900 border border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200 p-4 rounded-lg flex items-center">
          <ExclamationCircleIcon className="h-5 w-5 mr-2" />
          <p>Please sign in to view project details.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Spinner size="xl" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 p-4 rounded-lg flex items-center">
          <ExclamationCircleIcon className="h-5 w-5 mr-2" />
          <p>Project not found or you don't have access to it.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Project Header */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <FolderIcon className="h-8 w-8 text-blue-500" />
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              {project.name}
            </h1>
          </div>
          <p className="text-gray-500 dark:text-gray-400 mb-2">
            {project.summary}
          </p>
          <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
            <span>Created: {formatDate(project.createdAt)}</span>
            <span>Last Updated: {formatDate(project.updatedAt)}</span>
            <Badge color={getRoleBadgeColor(userRole)}>
              {userRole || 'Member'}
            </Badge>
          </div>
        </div>
        <div className="flex space-x-2">
          {userRole === ProjectRole.OWNER && (
            <>
              <Button color="blue" size="sm" onClick={() => setShowEditModal(true)}>
                <PencilIcon className="h-4 w-4 mr-2" />
                Edit Project
              </Button>
              <Button color="red" size="sm" onClick={handleDeleteProject}>
                <TrashIcon className="h-4 w-4 mr-2" />
                Delete Project
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Project Content */}
      <div className="space-y-8">
        {/* Files Section (Placeholder) */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Files</h2>
            <Button color="blue" size="sm" disabled>
              <PlusIcon className="h-4 w-4 mr-2" />
              Upload File
            </Button>
          </div>
          <Card>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              File management will be implemented in a future update.
            </p>
          </Card>
        </div>

        {/* Specs Table */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Specifications</h2>
            <Button 
              color="blue" 
              size="sm"
              onClick={() => router.push(`/projects/${project._id}/specs/new`)}
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              New Spec
            </Button>
          </div>
          <SpecTable
            specs={specs}
            projectId={project._id.toString()}
            onSpecUpdate={handleEditSpec}
            onSpecDelete={handleDeleteSpec}
            onSpecSelect={handleSpecSelect}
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
        />
      )}

      {/* Edit Project Modal */}
      <Modal show={showEditModal} onClose={() => setShowEditModal(false)}>
        <Modal.Header>Edit Project</Modal.Header>
        <Modal.Body>
          <ProjectForm
            initialData={project}
            onSubmit={handleUpdateProject}
          />
        </Modal.Body>
        <Modal.Footer>
          <Button form="projectForm" type="submit" color="blue">
            Update Project
          </Button>
          <Button color="gray" onClick={() => setShowEditModal(false)}>
            Cancel
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
