'use client';

import { useState } from 'react';
import { Table, Button, Badge, Modal, Spinner } from 'flowbite-react';
import { PencilIcon, TrashIcon, EyeIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { IProjectSpec } from '@/types/api-types';
import { useToast } from './ToastContainer';
import { mapApiErrorToToast, ToastType, createToast } from '@/lib/toasts';
import { specsApi } from '@/lib/api';

interface SpecTableProps {
  readonly specs: IProjectSpec[];
  readonly projectId: string;
  readonly onSpecUpdate: (specId: string) => void;
  readonly onSpecDelete: (specId: string) => void;
  readonly onSpecSelect: (spec: IProjectSpec) => void;
}

export default function SpecTable({ 
  specs, 
  projectId, 
  onSpecUpdate, 
  onSpecDelete,
  onSpecSelect 
}: SpecTableProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [specToDelete, setSpecToDelete] = useState<IProjectSpec | null>(null);
  const { showToast } = useToast();

  const handleDelete = (spec: IProjectSpec) => {
    setSpecToDelete(spec);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!specToDelete) return;

    try {
      setLoading(specToDelete._id);
      await specsApi.delete(projectId, specToDelete._id);
      showToast(createToast(ToastType.SUCCESS, 'Spec deleted successfully'));
      onSpecDelete(specToDelete._id);
      setShowDeleteModal(false);
      setSpecToDelete(null);
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setLoading(null);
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
        return 'gray';
    }
  };

  const formatStatus = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ');
  };

  const getCategoryColor = (tag: string) => {
    // Create a consistent color based on the tag string
    const colors = {
      'infrastructure': 'blue',
      'design': 'purple',
      'planning': 'indigo',
      'maintenance': 'cyan',
      'repair': 'orange',
      'safety': 'red',
      'environmental': 'green',
      'other': 'gray'
    } as const;

    return colors[tag.toLowerCase() as keyof typeof colors] || 'gray';
  };

  return (
    <>
      <div className="overflow-x-auto">
        <Table hoverable>
          <Table.Head>
            <Table.HeadCell className="w-1/5">Name</Table.HeadCell>
            <Table.HeadCell className="w-1/6">Location</Table.HeadCell>
            <Table.HeadCell className="w-1/4">Description</Table.HeadCell>
            <Table.HeadCell className="w-1/8">Category</Table.HeadCell>
            <Table.HeadCell className="w-1/8">Status</Table.HeadCell>
            <Table.HeadCell className="w-1/8">Due Date</Table.HeadCell>
            <Table.HeadCell className="w-1/8">Actions</Table.HeadCell>
          </Table.Head>
          <Table.Body>
            {specs.map((spec) => (
              <Table.Row key={spec._id} className="bg-white dark:border-gray-700 dark:bg-gray-800">
                <Table.Cell className="font-medium text-gray-900 dark:text-white">
                  {spec.name}
                </Table.Cell>
                <Table.Cell>{spec.location}</Table.Cell>
                <Table.Cell>
                  <div className="max-w-xs truncate">{spec.description}</div>
                </Table.Cell>
                <Table.Cell>
                  <Badge 
                    color={getCategoryColor(spec.tag)}
                    className="font-medium"
                    size="sm"
                  >
                    {spec.tag}
                  </Badge>
                </Table.Cell>
                <Table.Cell>
                  <Badge 
                    color={getStatusColor(spec.status)}
                    className="font-medium"
                    size="sm"
                  >
                    {formatStatus(spec.status)}
                  </Badge>
                </Table.Cell>
                <Table.Cell>
                  {spec.dueDate ? new Date(spec.dueDate).toLocaleDateString() : 'N/A'}
                </Table.Cell>
                <Table.Cell>
                  <div className="flex items-center gap-2">
                    <Button
                      color="blue"
                      size="xs"
                      onClick={() => onSpecSelect(spec)}
                    >
                      <EyeIcon className="h-4 w-4" />
                    </Button>
                    <Button
                      color="blue"
                      size="xs"
                      onClick={() => onSpecUpdate(spec._id)}
                    >
                      <PencilIcon className="h-4 w-4" />
                    </Button>
                    <Button
                      color="failure"
                      size="xs"
                      onClick={() => handleDelete(spec)}
                      disabled={loading === spec._id}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        show={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSpecToDelete(null);
        }}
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
              Are you sure you want to delete <span className="font-semibold text-gray-900 dark:text-white">{specToDelete?.name}</span>?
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
              onClick={() => {
                setShowDeleteModal(false);
                setSpecToDelete(null);
              }}
            >
              Cancel
            </Button>
            <Button
              color="failure"
              onClick={confirmDelete}
              disabled={loading !== null}
            >
              {loading ? (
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