'use client';

import { useState } from 'react';
import { Table, Button, Badge } from 'flowbite-react';
import { PencilIcon, TrashIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { IProjectSpec } from '@/types/api-types';
import { useToast } from './ToastContainer';
import { mapApiErrorToToast, ToastType, createToast } from '@/lib/toasts';
import { specsApi } from '@/lib/api';

interface SpecTableProps {
  specs: IProjectSpec[];
  projectId: string;
  onSpecUpdate: (specId: string) => void;
  onSpecDelete: (specId: string) => void;
  onSpecSelect: (spec: IProjectSpec) => void;
}

export default function SpecTable({ 
  specs, 
  projectId, 
  onSpecUpdate, 
  onSpecDelete,
  onSpecSelect 
}: SpecTableProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const { showToast } = useToast();

  const handleDelete = async (specId: string) => {
    if (!confirm('Are you sure you want to delete this spec?')) return;

    try {
      setLoading(specId);
      await specsApi.deleteSpec(projectId, specId);
      showToast(createToast(ToastType.SUCCESS, 'Spec deleted successfully'));
      onSpecDelete(specId);
    } catch (error: any) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setLoading(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'approved':
        return 'success';
      case 'pending':
        return 'warning';
      case 'rejected':
        return 'failure';
      default:
        return 'gray';
    }
  };

  return (
    <div className="overflow-x-auto">
      <Table hoverable>
        <Table.Head>
          <Table.HeadCell>Name</Table.HeadCell>
          <Table.HeadCell>Location</Table.HeadCell>
          <Table.HeadCell>Description</Table.HeadCell>
          <Table.HeadCell>Tag</Table.HeadCell>
          <Table.HeadCell>Status</Table.HeadCell>
          <Table.HeadCell>Decision Date</Table.HeadCell>
          <Table.HeadCell>Actions</Table.HeadCell>
        </Table.Head>
        <Table.Body>
          {specs.map((spec) => (
            <Table.Row key={spec._id} className="bg-white dark:border-gray-700 dark:bg-gray-800">
              <Table.Cell className="whitespace-nowrap font-medium text-gray-900 dark:text-white">
                {spec.name}
              </Table.Cell>
              <Table.Cell>{spec.location}</Table.Cell>
              <Table.Cell className="max-w-xs truncate">{spec.description}</Table.Cell>
              <Table.Cell>{spec.tag}</Table.Cell>
              <Table.Cell>
                <Badge color={getStatusColor(spec.status)}>
                  {spec.status}
                </Badge>
              </Table.Cell>
              <Table.Cell>
                {new Date(spec.dueDate).toLocaleDateString()}
              </Table.Cell>
              <Table.Cell>
                <div className="flex items-center gap-2">
                  <Button
                    color="blue"
                    size="xs"
                    onClick={() => onSpecSelect(spec)}
                  >
                    <ChevronRightIcon className="h-4 w-4" />
                  </Button>
                  <Button
                    color="blue"
                    size="xs"
                    onClick={() => onSpecUpdate(spec._id)}
                  >
                    <PencilIcon className="h-4 w-4" />
                  </Button>
                  <Button
                    color="red"
                    size="xs"
                    onClick={() => handleDelete(spec._id)}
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
  );
} 