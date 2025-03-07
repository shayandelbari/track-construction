'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, useAuth, useClerk } from '@clerk/nextjs';
import { 
  Button, 
  Spinner, 
  Badge,
  Modal,
  TextInput,
  Dropdown
} from 'flowbite-react';
import { 
  PencilIcon, 
  TrashIcon, 
  ExclamationCircleIcon,
  FolderIcon,
  PlusIcon,
  ArrowUpTrayIcon,
  ChevronDownIcon,
  MagnifyingGlassIcon,
  UserPlusIcon,
} from '@heroicons/react/24/outline';
import { projectsApi, specsApi, filesApi, permissionsApi } from '@/lib/api';
import { IProject, IProjectSpec, IProjectFile } from '@/types/api-types';
import { useToast } from '@/components/ToastContainer';
import { mapApiErrorToToast, ToastType, createToast } from '@/lib/toasts';
import { ProjectRole } from '@/lib/permissions';
import SpecTable from '@/components/SpecTable';
import SpecPanel from '@/components/SpecPanel';
import ProjectForm from '@/components/ProjectForm';
import FileList from '@/components/FileList';
import { ConfirmationModal } from '@/components';

export default function ProjectPage() {
  const params = useParams();
  const router = useRouter();
  const { isLoaded, isSignedIn, user } = useUser();
  const { getToken } = useAuth();
  const { showToast } = useToast();
  const { client } = useClerk();
  
  const [project, setProject] = useState<IProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<ProjectRole | undefined>(undefined);
  const [specs, setSpecs] = useState<IProjectSpec[]>([]);
  const [selectedSpec, setSelectedSpec] = useState<IProjectSpec | null>(null);
  const [showSpecPanel, setShowSpecPanel] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [files, setFiles] = useState<IProjectFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [selectedRole, setSelectedRole] = useState<ProjectRole>(ProjectRole.VIEWER);
  const [isSearching, setIsSearching] = useState(false);
  const [showRoleSelector, setShowRoleSelector] = useState(false);
  const [showShareConfirmation, setShowShareConfirmation] = useState(false);
  const [showRemoveConfirmation, setShowRemoveConfirmation] = useState(false);
  const [projectUsers, setProjectUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    async function fetchProject() {
      if (isSignedIn && params.id) {
        try {
          setLoading(true);
          const token = await getToken();
          if (!token) {
            throw new Error('Failed to get authentication token');
          }
          const data = await projectsApi.getOne(params.id as string, token);
          setProject(data);
          
          // Fetch user's role for this project
          const role = await permissionsApi.getRole(params.id as string, user?.id || '');
          setUserRole(role as ProjectRole);

          // Fetch specs
          const specsData = await specsApi.getAll(params.id as string, token);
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

  useEffect(() => {
    if (params.id) {
      fetchProjectDetails();
      fetchFiles();
    }
  }, [params.id]);

  const fetchProjectDetails = async () => {
    try {
      setLoading(true);
      const token = await getToken();
      if (!token) {
        throw new Error('Failed to get authentication token');
      }
      const data = await projectsApi.getOne(params.id as string, token);
      setProject(data);
      
      // Fetch user's role for this project
      const role = await permissionsApi.getRole(params.id as string, user?.id ?? '');
      setUserRole(role as ProjectRole);

      // Fetch specs
      const specsData = await specsApi.getAll(params.id as string, token);
      setSpecs(specsData);
    } catch (err: any) {
      showToast(mapApiErrorToToast(err));
      console.error('Error fetching project:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFiles = async () => {
    try {
      setLoadingFiles(true);
      const token = await getToken();
      if (!token) {
        throw new Error('Failed to get authentication token');
      }
      const filesData = await filesApi.getAll(params.id as string, token);
      setFiles(filesData);
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setLoadingFiles(false);
    }
  };

  // Handle project deletion
  const handleDeleteProject = async () => {
    if (!project || !user?.id) return;
    
    try {
      setActionLoading(true);
      const token = await getToken();
      if (!token) {
        throw new Error('Failed to get authentication token');
      }
      await projectsApi.delete(project._id.toString(), token);
      router.push('/dashboard');
      showToast(createToast(ToastType.SUCCESS, 'Project deleted successfully'));
    } catch (err: any) {
      showToast(mapApiErrorToToast(err));
      console.error('Error deleting project:', err);
    } finally {
      setActionLoading(false);
      setShowDeleteModal(false);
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
      const updatedProject = await projectsApi.update(project._id.toString(), formData, token);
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
      await specsApi.delete(project._id.toString(), specId);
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

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      const uploadedFile = await filesApi.upload(params.id as string, file);
      setFiles(prev => [uploadedFile, ...prev]);
      showToast(createToast(ToastType.SUCCESS, 'File uploaded successfully'));
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    try {
      await filesApi.delete(params.id as string, fileId);
      setFiles(prev => prev.filter(file => file._id !== fileId));
      showToast(createToast(ToastType.SUCCESS, 'File deleted successfully'));
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
    }
  };

  const handleSearchUsers = async () => {
    if (!searchQuery.trim()) return;
    
    try {
      setIsSearching(true);
      const response = await fetch(`/api/users/search?query=${encodeURIComponent(searchQuery)}`, {
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to search users');
      }
      
      const data = await response.json();
      setSearchResults(data.users);
    } catch (error) {
      console.error('Error searching users:', error);
      showToast(createToast(ToastType.ERROR, 'Failed to search users'));
    } finally {
      setIsSearching(false);
    }
  };

  const handleUserSelect = (user: any) => {
    setSelectedUser(user);
    setShowRoleSelector(true);
    setSearchQuery('');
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
        throw new Error('Failed to get authentication token');
      }
      
      await projectsApi.share(project._id.toString(), selectedUser.id, selectedRole, token);
      showToast(createToast(ToastType.SUCCESS, 'Project shared successfully'));
      setShowShareModal(false);
      setSearchQuery('');
      setSearchResults([]);
      setSelectedUser(null);
      setSelectedRole(ProjectRole.VIEWER);
      setShowRoleSelector(false);
      setShowShareConfirmation(false);
    } catch (err: any) {
      showToast(mapApiErrorToToast(err));
      console.error('Error sharing project:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const fetchProjectUsers = async () => {
    if (!project) return;
    
    try {
      setLoadingUsers(true);
      const token = await getToken();
      if (!token) {
        throw new Error('Failed to get authentication token');
      }
      const users = await projectsApi.getUsers(project._id.toString(), token);
      setProjectUsers(users);
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleUpdateUserRole = async (userId: string, newRole: ProjectRole) => {
    if (!project) return;
    
    try {
      setActionLoading(true);
      const token = await getToken();
      if (!token) {
        throw new Error('Failed to get authentication token');
      }
      await projectsApi.updateUserRole(project._id.toString(), userId, newRole, token);
      showToast(createToast(ToastType.SUCCESS, 'User role updated successfully'));
      fetchProjectUsers(); // Refresh the users list
    } catch (error: any) {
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
        throw new Error('Failed to get authentication token');
      }
      await projectsApi.removeUser(project._id.toString(), userId, token);
      showToast(createToast(ToastType.SUCCESS, 'User access removed successfully'));
      fetchProjectUsers(); // Refresh the users list
      setShowRemoveConfirmation(false); // Close the confirmation modal
      setSelectedUser(null); // Clear the selected user
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    if (showShareModal) {
      fetchProjectUsers();
    }
  }, [showShareModal]);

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
        <div className="flex-1 mr-4">
          <div className="flex items-center space-x-3 mb-4">
            <FolderIcon className="h-8 w-8 text-blue-500" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                {project.name}
              </h1>
              <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                <span>Created: {formatDate(project.createdAt)}</span>
                <span>Updated: {formatDate(project.updatedAt)}</span>
                <Badge color={getRoleBadgeColor(userRole)}>
                  {userRole ?? 'Member'}
                </Badge>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Project Summary</h2>
            </div>
            <div className="px-6 py-4">
              <div className="prose prose-lg dark:prose-invert max-w-none">
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                  {project.summary}
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="flex space-x-2 flex-shrink-0">
          {userRole === ProjectRole.OWNER && (
            <>
              <Button color="blue" size="sm" onClick={() => setShowEditModal(true)}>
                <PencilIcon className="h-4 w-4" />
              </Button>
              <Button color="red" size="sm" onClick={() => setShowDeleteModal(true)}>
                <TrashIcon className="h-4 w-4" />
              </Button>
              <div className="relative">
                <div
                  className="flex items-center px-4 py-2 text-sm text-white bg-purple-600 hover:bg-purple-700 rounded-lg cursor-pointer"
                  onClick={() => setShowShareModal(!showShareModal)}
                >
                  <UserPlusIcon className="h-4 w-4 mr-1" />
                  Share
                  <ChevronDownIcon className={`h-4 w-4 ml-1 transition-transform ${showShareModal ? 'rotate-180' : ''}`} />
                </div>
                {showShareModal && (
                  <div className="absolute right-0 mt-2 w-96 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50">
                    <div className="p-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Manage Project Access</h3>
                      
                      {/* Existing Users Section */}
                      <div className="mb-6">
                        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Users with Access</h4>
                        <div className="space-y-3 max-h-64 overflow-y-auto">
                          {loadingUsers ? (
                            <div className="flex justify-center py-4">
                              <Spinner size="sm" />
                            </div>
                          ) : projectUsers.length === 0 ? (
                            <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                              No users have access to this project yet.
                            </div>
                          ) : (
                            projectUsers
                              .filter(user => user.role !== ProjectRole.OWNER)
                              .map((user) => (
                                <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                                  <div className="flex items-center space-x-3 min-w-0">
                                    <img
                                      src={user.imageUrl}
                                      alt={user.firstName || user.username}
                                      className="w-8 h-8 rounded-full flex-shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <div className="font-medium text-gray-900 dark:text-white truncate">
                                        {user.firstName} {user.lastName}
                                      </div>
                                      <div className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-[200px]">
                                        {user.emailAddresses[0]?.emailAddress}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-2 ml-4">
                                    <Dropdown
                                      label={
                                        <span className="text-sm text-gray-600 dark:text-gray-300">
                                          {user.role === ProjectRole.EDITOR ? 'Editor' : 'Viewer'}
                                        </span>
                                      }
                                      dismissOnClick={true}
                                    >
                                      <Dropdown.Item onClick={() => handleUpdateUserRole(user.id, ProjectRole.VIEWER)}>
                                        Change to Viewer
                                      </Dropdown.Item>
                                      <Dropdown.Item onClick={() => handleUpdateUserRole(user.id, ProjectRole.EDITOR)}>
                                        Change to Editor
                                      </Dropdown.Item>
                                      <Dropdown.Divider />
                                      <Dropdown.Item onClick={() => {
                                        setSelectedUser(user);
                                        setShowRemoveConfirmation(true);
                                      }} className="text-red-600 dark:text-red-400">
                                        Remove Access
                                      </Dropdown.Item>
                                    </Dropdown>
                                  </div>
                                </div>
                              ))
                          )}
                        </div>
                      </div>

                      {/* Add New User Section */}
                      <div className="border-t dark:border-gray-700 pt-4">
                        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Add New User</h4>
                        <div className="flex items-center gap-2 mb-2">
                          <TextInput
                            type="text"
                            placeholder="Search users by name or email..."
                            value={searchQuery}
                            onChange={(e) => {
                              const value = e.target.value;
                              setSearchQuery(value);
                              if (value.trim()) {
                                handleSearchUsers();
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSearchUsers();
                              }
                            }}
                            className="flex-1 bg-white dark:bg-gray-700"
                            autoFocus
                          />
                          <Button
                            color="blue"
                            size="sm"
                            onClick={handleSearchUsers}
                            disabled={isSearching || !searchQuery.trim()}
                          >
                            {isSearching ? (
                              <Spinner size="sm" />
                            ) : (
                              <MagnifyingGlassIcon className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                        <div className="max-h-64 overflow-y-auto">
                          {searchResults.length === 0 ? (
                            <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                              {isSearching ? (
                                <div className="flex items-center justify-center gap-2">
                                  <Spinner size="sm" />
                                  Searching...
                                </div>
                              ) : (
                                'No users found. Try searching by name or email.'
                              )}
                            </div>
                          ) : (
                            <div className="divide-y divide-gray-200 dark:divide-gray-700">
                              {searchResults.map((user) => (
                                <div
                                  key={user.id}
                                  onClick={() => {
                                    setSelectedUser(user);
                                    setShowRoleSelector(true);
                                  }}
                                  className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors"
                                >
                                  <div className="flex items-center gap-3">
                                    <img
                                      src={user.imageUrl}
                                      alt={user.firstName || user.username}
                                      className="w-8 h-8 rounded-full flex-shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <div className="font-medium text-gray-900 dark:text-white truncate">
                                        {user.firstName} {user.lastName}
                                      </div>
                                      <div className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-[200px]">
                                        {user.emailAddresses[0]?.emailAddress}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Project Content */}
      <div className="space-y-8">
        {/* Files Section */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Files</h2>
            <div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
                accept={[
                  'image/*',
                  '.pdf',
                  '.doc',
                  '.docx',
                  '.xls',
                  '.xlsx',
                  '.txt',
                  '.csv',
                  '.md',
                  '.zip',
                  '.rar',
                  '.7z'
                ].join(',')}
              />
              <Button
                color="blue"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
              >
                {isUploading ? (
                  <>
                    <Spinner size="sm" className="mr-2" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <ArrowUpTrayIcon className="h-4 w-4 mr-2" />
                    Upload File
                  </>
                )}
              </Button>
            </div>
          </div>
          <FileList
            files={files}
            onDelete={userRole !== ProjectRole.VIEWER ? handleDeleteFile : async () => {}}
            canDelete={userRole !== ProjectRole.VIEWER}
            isLoading={loadingFiles}
          />
        </div>

        {/* Specs Table */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Specifications</h2>
            {userRole !== ProjectRole.VIEWER && (
              <Button 
                color="blue" 
                size="sm"
                onClick={() => router.push(`/projects/${project._id}/specs/new`)}
              >
                <PlusIcon className="h-4 w-4 mr-2" />
                New Spec
              </Button>
            )}
          </div>
          <SpecTable
            specs={specs}
            projectId={project._id.toString()}
            onSpecUpdate={userRole !== ProjectRole.VIEWER ? handleEditSpec : () => {}}
            onSpecDelete={userRole !== ProjectRole.VIEWER ? handleDeleteSpec : () => {}}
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
          onSpecUpdate={userRole !== ProjectRole.VIEWER ? handleEditSpec : () => {}}
          onSpecDelete={userRole !== ProjectRole.VIEWER ? handleDeleteSpec : () => {}}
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

      {/* Role Selection Modal */}
      <Modal show={showRoleSelector} onClose={() => setShowRoleSelector(false)} size="sm">
        <Modal.Header>Select Access Level</Modal.Header>
        <Modal.Body>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <img
                src={selectedUser?.imageUrl}
                alt={selectedUser?.firstName || selectedUser?.username}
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
        </Modal.Body>
      </Modal>

      {/* Share Confirmation Modal */}
      <Modal show={showShareConfirmation} onClose={() => setShowShareConfirmation(false)} size="sm">
        <Modal.Header>Confirm Share</Modal.Header>
        <Modal.Body>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <img
                src={selectedUser?.imageUrl}
                alt={selectedUser?.firstName || selectedUser?.username}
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
                Are you sure you want to give {selectedUser?.firstName} {selectedUser?.lastName} {selectedRole.toLowerCase()} access to this project?
              </p>
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button
            color="blue"
            onClick={handleShareProject}
            disabled={actionLoading}
          >
            {actionLoading ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Sharing...
              </>
            ) : (
              'Confirm Share'
            )}
          </Button>
          <Button color="gray" onClick={() => setShowShareConfirmation(false)}>
            Cancel
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Remove Access Confirmation Modal */}
      <Modal show={showRemoveConfirmation} onClose={() => setShowRemoveConfirmation(false)} size="sm">
        <Modal.Header>Remove Access</Modal.Header>
        <Modal.Body>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <img
                src={selectedUser?.imageUrl}
                alt={selectedUser?.firstName || selectedUser?.username}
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
                Are you sure you want to remove {selectedUser?.firstName} {selectedUser?.lastName}'s access to this project?
              </p>
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button
            color="red"
            onClick={() => handleRemoveUser(selectedUser?.id)}
            disabled={actionLoading}
          >
            {actionLoading ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Removing...
              </>
            ) : (
              'Remove Access'
            )}
          </Button>
          <Button color="gray" onClick={() => setShowRemoveConfirmation(false)}>
            Cancel
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
