'use client';

import { useEffect, useState, useRef } from 'react';
import { Button, Tabs, Spinner, Badge, Textarea, Avatar, Modal } from 'flowbite-react';
import { 
  XMarkIcon, 
  TagIcon, 
  MapPinIcon, 
  CalendarIcon,
  ArrowsPointingInIcon,
  ArrowsPointingOutIcon,
  ClipboardDocumentCheckIcon,
  PaperAirplaneIcon,
  PencilIcon,
  TrashIcon,
  ExclamationCircleIcon,
  ExclamationTriangleIcon,
  ArrowUpTrayIcon
} from '@heroicons/react/24/outline';
import { IProjectSpec, ISpecComment, IProjectFile } from '@/types/api-types';
import { useToast } from './ToastContainer';
import { mapApiErrorToToast, ToastType, createToast } from '@/lib/toasts';
import { commentsApi } from '@/lib/api/index';
import { specsApi, filesApi } from '@/lib/api';
import { usersApi } from '@/lib/api/users';
import { UserData } from '@/app/api/users/route';
import { useAuth } from '@clerk/nextjs';
import { formatDistanceToNow, format, isAfter, subDays } from 'date-fns';
import FileList from './FileList';
import { useRouter } from 'next/navigation';

interface CommentWithUser extends ISpecComment {
  user?: UserData;
}

interface SpecPanelProps {
  readonly spec: IProjectSpec;
  readonly projectId: string;
  readonly show: boolean;
  readonly onClose: () => void;
  readonly onSpecUpdate?: (specId: string) => void;
  readonly onSpecDelete?: (specId: string) => void;
}

export default function SpecPanel({ 
  spec, 
  projectId, 
  show, 
  onClose,
  onSpecUpdate,
  onSpecDelete 
}: SpecPanelProps) {
  const [comments, setComments] = useState<CommentWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editedContent, setEditedContent] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedComment, setSelectedComment] = useState<CommentWithUser | null>(null);
  const [showSpecDeleteModal, setShowSpecDeleteModal] = useState(false);
  const { userId } = useAuth();
  const { showToast } = useToast();
  const [files, setFiles] = useState<IProjectFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (show) {
      fetchSpecDetails();
      fetchFiles();
    }
  }, [show, spec._id]);

  const fetchSpecDetails = async () => {
    try {
      setLoading(true);
      const commentsData = await commentsApi.getComments(spec._id);
      
      // Get unique user IDs from comments
      const userIds = [...new Set(commentsData.map(comment => comment.userId))];
      
      // Fetch user data for all users at once
      const users = await usersApi.getUsers(userIds);
      
      // Map users to comments
      const commentsWithUsers = commentsData.map(comment => ({
        ...comment,
        user: users.find(user => user.id === comment.userId)
      }));
      
      setComments(commentsWithUsers);
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setLoading(false);
    }
  };

  const fetchFiles = async () => {
    try {
      setLoadingFiles(true);
      const filesData = await filesApi.getFiles(projectId, spec._id);
      setFiles(filesData);
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setLoadingFiles(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'success';
      case 'in_progress':
        return 'info';
      case 'blocked':
        return 'failure';
      case 'pending':
        return 'warning';
      default:
        return 'default';
    }
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCommentDate = (date: string | Date) => {
    const commentDate = new Date(date);
    const thirtyDaysAgo = subDays(new Date(), 30);
    
    if (isAfter(commentDate, thirtyDaysAgo)) {
      return formatDistanceToNow(commentDate, { addSuffix: true });
    }
    
    return format(commentDate, 'MMM d, yyyy');
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;

    try {
      setIsSubmitting(true);
      const comment = await commentsApi.addComment(spec._id, newComment.trim());
      
      if (!comment) {
        throw new Error('Failed to add comment');
      }

      // Fetch user data for the new comment
      const userData = await usersApi.getUser(comment.userId);
      const commentWithUser = { ...comment, user: userData };

      setComments(prev => [commentWithUser, ...prev]);
      setNewComment('');
      showToast(createToast(ToastType.SUCCESS, 'Comment added successfully'));
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
      console.error('Error adding comment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditComment = async (commentId: string) => {
    const comment = comments.find(c => c._id === commentId);
    if (!comment) return;
    
    setEditingCommentId(commentId);
    setEditedContent(comment.content);
  };

  const handleSaveEdit = async (commentId: string) => {
    if (!editedContent.trim()) return;

    try {
      setIsSubmitting(true);
      const updatedComment = await commentsApi.updateComment(spec._id, commentId, editedContent.trim());
      
      if (!updatedComment) {
        throw new Error('Failed to update comment');
      }

      setComments(prev => prev.map(comment => 
        comment._id === commentId 
          ? { ...comment, content: editedContent }
          : comment
      ));
      setEditingCommentId(null);
      setEditedContent('');
      showToast(createToast(ToastType.SUCCESS, 'Comment updated successfully'));
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
      console.error('Error updating comment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async () => {
    if (!selectedComment) return;

    try {
      setIsSubmitting(true);
      await commentsApi.deleteComment(spec._id, selectedComment._id);
      setComments(prev => prev.filter(comment => comment._id !== selectedComment._id));
      setShowDeleteModal(false);
      setSelectedComment(null);
      showToast(createToast(ToastType.SUCCESS, 'Comment deleted successfully'));
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
      console.error('Error deleting comment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openDeleteModal = (comment: CommentWithUser) => {
    setSelectedComment(comment);
    setShowDeleteModal(true);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      const uploadedFile = await filesApi.uploadFile(projectId, file, spec._id);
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
      await filesApi.deleteFile(projectId, fileId);
      setFiles(prev => prev.filter(file => file._id !== fileId));
      showToast(createToast(ToastType.SUCCESS, 'File deleted successfully'));
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
    }
  };

  const handleEditSpec = () => {
    if (onSpecUpdate) {
      onSpecUpdate(spec._id);
    } else {
      router.push(`/projects/${projectId}/specs/edit?specId=${spec._id}`);
    }
    onClose();
  };

  const handleDeleteSpec = async () => {
    try {
      setIsSubmitting(true);
      await specsApi.deleteSpec(projectId, spec._id);
      showToast(createToast(ToastType.SUCCESS, 'Specification deleted successfully'));
      if (onSpecDelete) {
        onSpecDelete(spec._id);
      }
      setShowSpecDeleteModal(false);
      onClose();
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!show) return null;

  return (
    <>
      {/* Backdrop for closing when clicking outside */}
      <button 
        className={`fixed inset-0 ${isFullScreen ? 'bg-black/20 backdrop-blur-sm' : ''} z-40 border-0 bg-transparent`}
        onClick={onClose}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            onClose();
          }
        }}
        aria-label="Close panel"
      />
      
      {/* Main panel */}
      <div 
        className={`fixed transition-all duration-300 ease-in-out ${
          isFullScreen 
            ? 'inset-4 z-50 rounded-xl flex justify-center' 
            : 'inset-y-4 right-4 w-[600px] rounded-l-xl'
        } bg-white dark:bg-gray-800 shadow-2xl z-50`}
      >
        <div 
          className={`h-full flex flex-col rounded-xl overflow-hidden ${isFullScreen ? 'w-full max-w-5xl' : 'w-full'}`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-8 py-6 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
              {spec.name}
            </h2>
            <div className="flex items-center space-x-3">
              <Button
                color="gray"
                size="sm"
                onClick={handleEditSpec}
                className="px-3"
              >
                <PencilIcon className="h-5 w-5" />
              </Button>
              <Button
                color="failure"
                size="sm"
                onClick={() => setShowSpecDeleteModal(true)}
                className="px-3"
              >
                <TrashIcon className="h-5 w-5" />
              </Button>
              <Button
                color="gray"
                size="sm"
                onClick={() => setIsFullScreen(!isFullScreen)}
                className="px-3"
              >
                {isFullScreen ? (
                  <ArrowsPointingInIcon className="h-5 w-5" />
                ) : (
                  <ArrowsPointingOutIcon className="h-5 w-5" />
                )}
              </Button>
              <Button
                color="gray"
                size="sm"
                onClick={onClose}
                className="px-3"
              >
                <XMarkIcon className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {/* Metadata Section */}
            <div className="px-8 py-6 border-b dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
              {/* Category/Tag Row */}
              <div className="flex items-center space-x-4 py-3">
                <TagIcon className="h-6 w-6 text-gray-400" />
                <div className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-sm font-medium">
                  {spec.tag}
                </div>
              </div>

              {/* Status Row */}
              <div className="flex items-center space-x-4 py-3">
                <ClipboardDocumentCheckIcon className="h-6 w-6 text-gray-400" />
                <Badge 
                  color={getStatusColor(spec.status)} 
                  className="px-4 py-2 text-sm"
                  size="lg"
                >
                  {spec.status.charAt(0).toUpperCase() + spec.status.slice(1).replace('_', ' ')}
                </Badge>
              </div>

              {/* Due Date Row */}
              <div className="flex items-center space-x-4 py-3">
                <CalendarIcon className="h-6 w-6 text-gray-400" />
                <span className="text-sm text-gray-600 dark:text-gray-300">
                  {formatDate(spec.dueDate)}
                </span>
              </div>

              {/* Location Row */}
              <div className="flex items-center space-x-4 py-3">
                <MapPinIcon className="h-6 w-6 text-gray-400" />
                <span className="text-sm text-gray-600 dark:text-gray-300">
                  {spec.location}
                </span>
              </div>
            </div>

            {/* Tabs Content */}
            <div className="px-8 py-6">
              <Tabs>
                <Tabs.Item active title="Details">
                  <div className="space-y-8">
                    <div>
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Description</h3>
                      <div className="text-base text-gray-600 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                        {spec.description}
                      </div>
                    </div>
                    {spec.insights && (
                      <div>
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Insights</h3>
                        <div className="text-base text-gray-600 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                          {spec.insights}
                        </div>
                      </div>
                    )}
                  </div>
                </Tabs.Item>

                <Tabs.Item title="Comments">
                  {/* New Comment Input */}
                  <div className="mb-6">
                    <div className="flex space-x-3">
                      <div className="flex-1">
                        <Textarea
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          placeholder="Write a comment..."
                          rows={3}
                          className="block w-full"
                        />
                      </div>
                      <Button
                        color="blue"
                        size="sm"
                        onClick={handleSubmitComment}
                        disabled={isSubmitting || !newComment.trim()}
                        className="self-end px-4"
                      >
                        {isSubmitting ? (
                          <Spinner size="sm" className="mr-2" />
                        ) : (
                          <PaperAirplaneIcon className="h-5 w-5" />
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Comments List */}
                  {(() => {
                    if (loading) {
                      return (
                        <div className="flex justify-center py-8">
                          <Spinner size="lg" />
                        </div>
                      );
                    }
                    
                    if (comments.length > 0) {
                      return (
                        <div className="space-y-6">
                          {comments.map((comment) => (
                            <div 
                              key={comment._id} 
                              className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
                            >
                              <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center space-x-3">
                                  <Avatar
                                    img={comment.user?.imageUrl}
                                    alt={comment.user?.fullName ?? 'User'}
                                    rounded
                                    size="sm"
                                  />
                                  <span className="text-base font-medium text-gray-900 dark:text-white">
                                    {comment.user?.fullName ?? 'Anonymous User'}
                                  </span>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <span className="text-sm text-gray-500">
                                    {formatCommentDate(comment.createdAt)}
                                  </span>
                                  {userId === comment.userId && (
                                    <div className="flex items-center space-x-1">
                                      <Button
                                        color="gray"
                                        size="xs"
                                        onClick={() => handleEditComment(comment._id)}
                                        disabled={isSubmitting}
                                      >
                                        <PencilIcon className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        color="gray"
                                        size="xs"
                                        onClick={() => openDeleteModal(comment)}
                                        disabled={isSubmitting}
                                      >
                                        <TrashIcon className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              </div>
                              {(() => {
                                if (editingCommentId === comment._id) {
                                  return (
                                    <div className="space-y-2">
                                      <Textarea
                                        value={editedContent}
                                        onChange={(e) => setEditedContent(e.target.value)}
                                        rows={3}
                                        className="block w-full"
                                      />
                                      <div className="flex justify-end space-x-2">
                                        <Button
                                          color="gray"
                                          size="sm"
                                          onClick={() => {
                                            setEditingCommentId(null);
                                            setEditedContent('');
                                          }}
                                          disabled={isSubmitting}
                                        >
                                          Cancel
                                        </Button>
                                        <Button
                                          color="blue"
                                          size="sm"
                                          onClick={() => handleSaveEdit(comment._id)}
                                          disabled={isSubmitting || !editedContent.trim()}
                                        >
                                          {isSubmitting ? (
                                            <Spinner size="sm" className="mr-2" />
                                          ) : (
                                            'Save'
                                          )}
                                        </Button>
                                      </div>
                                    </div>
                                  );
                                } else {
                                  return (
                                    <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed break-words">
                                      {comment.content}
                                    </p>
                                  );
                                }
                              })()}
                            </div>
                          ))}
                        </div>
                      );
                    } else {
                      return (
                        <div className="flex justify-center items-center py-8">
                          <p className="text-base text-gray-500 dark:text-gray-400">
                            No comments yet. Be the first to comment!
                          </p>
                        </div>
                      );
                    }
                  })()}
                </Tabs.Item>

                <Tabs.Item title="Files">
                  <div className="space-y-6">
                    {/* File Upload */}
                    <div className="flex items-center justify-between">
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

                    {/* Files List */}
                    <FileList
                      files={files}
                      onDelete={handleDeleteFile}
                      canDelete={true}
                      isLoading={loadingFiles}
                    />
                  </div>
                </Tabs.Item>
              </Tabs>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Comment Modal */}
      <Modal show={showDeleteModal} onClose={() => setShowDeleteModal(false)} size="md">
        <Modal.Header>Confirm Deletion</Modal.Header>
        <Modal.Body>
          <div className="text-center">
            <ExclamationCircleIcon className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Are you sure you want to delete this comment?
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              This action cannot be undone. The comment will be permanently removed.
            </p>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button color="red" onClick={handleDeleteComment} disabled={isSubmitting}>
            {isSubmitting ? (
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

      {/* Delete Specification Modal */}
      <Modal
        show={showSpecDeleteModal}
        onClose={() => setShowSpecDeleteModal(false)}
        popup
        size="md"
      >
        <Modal.Header className="px-6 pt-6 pb-0 border-none">
          <div className="flex items-center">
            <ExclamationTriangleIcon className="h-6 w-6 text-red-600 mr-2" />
            <span className="text-xl font-semibold text-gray-900 dark:text-white">Delete Specification</span>
          </div>
        </Modal.Header>
        <Modal.Body className="px-6 py-4">
          <div className="space-y-4">
            <p className="text-base text-gray-600 dark:text-gray-300">
              Are you sure you want to delete <span className="font-semibold text-gray-900 dark:text-white">{spec.name}</span>?
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              This action cannot be undone. All associated files and comments will also be deleted.
            </p>
          </div>
        </Modal.Body>
        <Modal.Footer className="px-6 pb-6 pt-0 border-none">
          <div className="flex justify-end gap-3">
            <Button
              color="gray"
              onClick={() => setShowSpecDeleteModal(false)}
            >
              Cancel
            </Button>
            <Button
              color="failure"
              onClick={handleDeleteSpec}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Spinner size="sm" className="mr-2" />
                  Deleting...
                </>
              ) : (
                'Delete'
              )}
            </Button>
          </div>
        </Modal.Footer>
      </Modal>
    </>
  );
}