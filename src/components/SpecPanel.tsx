'use client';

import { useEffect, useState } from 'react';
import { Button, Card, Tabs, Spinner } from 'flowbite-react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { IProjectSpec, ISpecComment } from '@/types/api-types';
import { useToast } from './ToastContainer';
import { mapApiErrorToToast } from '@/lib/toasts';
import { commentsApi } from '@/lib/api';

interface SpecPanelProps {
  spec: IProjectSpec;
  projectId: string;
  show: boolean;
  onClose: () => void;
}

export default function SpecPanel({ spec, projectId, show, onClose }: SpecPanelProps) {
  const [comments, setComments] = useState<ISpecComment[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    if (show) {
      fetchSpecDetails();
    }
  }, [show, spec._id]);

  const fetchSpecDetails = async () => {
    try {
      setLoading(true);
      const commentsData = await commentsApi.getComments(projectId, spec._id);
      setComments(commentsData);
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setLoading(false);
    }
  };

  if (!show) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-96 bg-white dark:bg-gray-800 shadow-lg transform transition-transform duration-300 ease-in-out">
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            {spec.name}
          </h2>
          <Button
            color="gray"
            size="xs"
            onClick={onClose}
            className="p-1"
          >
            <XMarkIcon className="h-5 w-5" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex justify-center items-center h-full">
              <Spinner size="xl" />
            </div>
          ) : (
            <Tabs>
              <Tabs.Item active title="Details">
                <Card>
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Location</h3>
                      <p className="mt-1 text-sm text-gray-900 dark:text-white">{spec.location}</p>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Description</h3>
                      <p className="mt-1 text-sm text-gray-900 dark:text-white">{spec.description}</p>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Status</h3>
                      <p className="mt-1 text-sm text-gray-900 dark:text-white">{spec.status}</p>
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Due Date</h3>
                      <p className="mt-1 text-sm text-gray-900 dark:text-white">
                        {new Date(spec.dueDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </Card>
              </Tabs.Item>

              <Tabs.Item title="Files">
                <Card>
                  <div className="space-y-4">
                    <p className="text-sm text-gray-500 dark:text-gray-400">File management will be implemented here.</p>
                  </div>
                </Card>
              </Tabs.Item>

              <Tabs.Item title="Comments">
                <Card>
                  <div className="space-y-4">
                    {comments.length === 0 ? (
                      <p className="text-sm text-gray-500 dark:text-gray-400">No comments yet</p>
                    ) : (
                      comments.map((comment) => (
                        <div
                          key={comment._id}
                          className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                        >
                          <p className="text-sm text-gray-900 dark:text-white">{comment.content}</p>
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            {new Date(comment.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </Card>
              </Tabs.Item>
            </Tabs>
          )}
        </div>
      </div>
    </div>
  );
} 