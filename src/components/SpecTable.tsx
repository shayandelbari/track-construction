"use client";

import { useState } from "react";
import { Table, Button, Badge, Spinner } from "flowbite-react";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/outline";
import { IProjectSpec } from "@/types/api-types";
import { useToast } from "./ToastContainer";
import { mapApiErrorToToast, ToastType, createToast } from "@/lib/toasts";
import { specsApi } from "@/lib/api";
import { ConfirmationModal } from "@/components";

interface SpecTableProps {
  readonly specs: IProjectSpec[];
  readonly projectId: string;
  readonly onSpecUpdate: (specId: string) => void;
  readonly onSpecDelete: (specId: string) => void;
  readonly onSpecSelect: (spec: IProjectSpec) => void;
  readonly isViewer?: boolean;
}

export default function SpecTable({
  specs,
  projectId,
  onSpecUpdate,
  onSpecDelete,
  onSpecSelect,
  isViewer = false,
}: SpecTableProps) {
  const { showToast } = useToast();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [specToDelete, setSpecToDelete] = useState<IProjectSpec | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const handleDeleteClick = (e: React.MouseEvent, spec: IProjectSpec) => {
    e.stopPropagation();
    setSpecToDelete(spec);
    setShowDeleteModal(true);
  };

  const handleEditClick = async (e: React.MouseEvent, spec: IProjectSpec) => {
    e.stopPropagation();
    setIsEditing(true);
    try {
      onSpecUpdate(spec._id);
    } catch (error) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setIsEditing(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!specToDelete) return;

    try {
      await specsApi.delete(projectId, specToDelete._id);
      onSpecDelete(specToDelete._id);
      showToast(createToast(ToastType.SUCCESS, "Spec deleted successfully"));
    } catch (error) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setShowDeleteModal(false);
      setSpecToDelete(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "success";
      case "in_progress":
        return "info";
      case "blocked":
        return "failure";
      default:
        return "warning";
    }
  };

  const formatStatus = (status: string) => {
    return status
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  };

  const getCategoryColor = (tag: string) => {
    // Create a consistent color based on the tag string
    const colors = {
      infrastructure: "blue",
      design: "purple",
      planning: "indigo",
      maintenance: "cyan",
      repair: "orange",
      safety: "red",
      environmental: "green",
      other: "gray",
    } as const;

    return colors[tag.toLowerCase() as keyof typeof colors] || "gray";
  };

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <Table hoverable>
            <Table.Head className="bg-gray-50 dark:bg-gray-800">
              <Table.HeadCell className="w-1/5">Name</Table.HeadCell>
              <Table.HeadCell className="w-1/6">Location</Table.HeadCell>
              <Table.HeadCell className="w-1/4">Decison</Table.HeadCell>
              <Table.HeadCell className="w-1/8">Category</Table.HeadCell>
              <Table.HeadCell className="w-1/8">Status</Table.HeadCell>
              <Table.HeadCell className="w-1/8">Due Date</Table.HeadCell>
              {!isViewer && (
                <Table.HeadCell className="w-1/8">Actions</Table.HeadCell>
              )}
            </Table.Head>
            <Table.Body>
              {specs.map((spec) => (
                <Table.Row
                  key={spec._id}
                  className="cursor-pointer"
                  onClick={() => onSpecSelect(spec)}
                >
                  <Table.Cell>{spec.name}</Table.Cell>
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
                    {spec.dueDate
                      ? new Date(spec.dueDate).toLocaleDateString()
                      : "-"}
                  </Table.Cell>
                  {!isViewer && (
                    <Table.Cell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          color="gray"
                          onClick={(e) => handleEditClick(e, spec)}
                          disabled={isEditing}
                        >
                          {isEditing ? (
                            <Spinner size="sm" />
                          ) : (
                            <PencilIcon className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          color="failure"
                          onClick={(e) => handleDeleteClick(e, spec)}
                        >
                          <TrashIcon className="h-4 w-4" />
                        </Button>
                      </div>
                    </Table.Cell>
                  )}
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        </div>
      </div>

      <ConfirmationModal
        show={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSpecToDelete(null);
        }}
        onConfirm={handleDeleteConfirm}
        title="Delete Specification"
        message="Are you sure you want to delete this specification? This action cannot be undone."
      />
    </>
  );
}
