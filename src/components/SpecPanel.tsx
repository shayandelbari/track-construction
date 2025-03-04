'use client';

import { useEffect, useState } from 'react';
import { Button, Card, Tabs, Spinner, Badge, Textarea, Avatar, Modal } from 'flowbite-react';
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
  ExclamationCircleIcon
} from '@heroicons/react/24/outline';
import { IProjectSpec, ISpecComment } from '@/types/api-types';
import { useToast } from './ToastContainer';
import { mapApiErrorToToast, ToastType, createToast } from '@/lib/toasts';
import { commentsApi } from '@/lib/api/index';
import { usersApi } from '@/lib/api/users';
import { UserData } from '@/app/api/users/route';
import { useAuth } from '@clerk/nextjs';

interface CommentWithUser extends ISpecComment {
  user?: UserData;
}

interface SpecPanelProps {
  spec: IProjectSpec;
  projectId: string;
  show: boolean;
  onClose: () => void;
}

export default function SpecPanel({ spec, projectId, show, onClose }: SpecPanelProps) {
  const [comments, setComments] = useState<CommentWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editedContent, setEditedContent] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedComment, setSelectedComment] = useState<CommentWithUser | null>(null);
  const { userId } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    if (show) {
      fetchSpecDetails();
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

  if (!show) return null;

  return (
    <>
      {/* Backdrop for closing when clicking outside */}
      <div 
        className={`fixed inset-0 ${isFullScreen ? 'bg-black/20 backdrop-blur-sm' : ''} z-40`}
        onClick={onClose}
      />
      
      {/* Main panel */}
      <div 
        className={`fixed transition-all duration-300 ease-in-out ${
          isFullScreen 
            ? 'inset-4 z-50 rounded-xl flex justify-center' 
            : 'inset-y-4 right-4 w-[600px] rounded-l-xl'
        } bg-white dark:bg-gray-800 shadow-2xl`}
        onClick={e => e.stopPropagation()}
      >
        <div className={`h-full flex flex-col rounded-xl overflow-hidden ${isFullScreen ? 'w-full max-w-5xl' : 'w-full'}`}>
          {/* Header */}
          <div className="flex items-center justify-between px-8 py-6 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
              {spec.name}
            </h2>
            <div className="flex items-center space-x-3">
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
                  {loading ? (
                    <div className="flex justify-center py-8">
                      <Spinner size="lg" />
                      <span className="ml-3 text-gray-500">Loading comments...</span>
                    </div>
                  ) : comments.length > 0 ? (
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
                                alt={comment.user?.fullName || 'User'}
                                rounded
                                size="sm"
                              />
                              <span className="text-base font-medium text-gray-900 dark:text-white">
                                {comment.user?.fullName || 'Anonymous User'}
                              </span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm text-gray-500">
                                {formatDate(comment.createdAt)}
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
                          {editingCommentId === comment._id ? (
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
                          ) : (
                            <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed break-words">
                              {comment.content}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex justify-center items-center py-8">
                      <p className="text-base text-gray-500 dark:text-gray-400">
                        No comments yet. Be the first to comment!
                      </p>
                    </div>
                  )}
                </Tabs.Item>

                <Tabs.Item title="Files">
                  <div className="flex justify-center items-center py-8">
                    <p className="text-base text-gray-500 dark:text-gray-400">
                      File management will be implemented in a future update.
                    </p>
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
    </>
  );
} 