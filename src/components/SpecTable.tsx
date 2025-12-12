"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Pencil, Trash2, Loader2 } from "lucide-react";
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

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "completed":
        return "default";
      case "in_progress":
        return "secondary";
      case "blocked":
        return "destructive";
      default:
        return "outline";
    }
  };

  const formatStatus = (status: string) => {
    return status
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  };

  const getCategoryVariant = (tag: string) => {
    // Create a consistent variant based on the tag string
    const variants = {
      infrastructure: "default",
      design: "secondary",
      planning: "outline",
      maintenance: "secondary",
      repair: "outline",
      safety: "destructive",
      environmental: "default",
      other: "outline",
    } as const;

    return variants[tag.toLowerCase() as keyof typeof variants] || "outline";
  };

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-gray-50 dark:bg-gray-800">
              <TableRow>
                <TableHead className="w-1/5">Name</TableHead>
                <TableHead className="w-1/6">Location</TableHead>
                <TableHead className="w-1/4">Decision</TableHead>
                <TableHead className="w-1/8">Category</TableHead>
                <TableHead className="w-1/8">Status</TableHead>
                <TableHead className="w-1/8">Due Date</TableHead>
                {!isViewer && (
                  <TableHead className="w-1/8">Actions</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {specs.map((spec) => (
                <TableRow
                  key={spec._id}
                  className="cursor-pointer"
                  onClick={() => onSpecSelect(spec)}
                >
                  <TableCell>{spec.name}</TableCell>
                  <TableCell>{spec.location}</TableCell>
                  <TableCell>
                    <div className="max-w-xs truncate">{spec.description}</div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={getCategoryVariant(spec.tag)}
                      className="font-medium"
                    >
                      {spec.tag}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={getStatusVariant(spec.status)}
                      className="font-medium"
                    >
                      {formatStatus(spec.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {spec.dueDate
                      ? new Date(spec.dueDate).toLocaleDateString()
                      : "-"}
                  </TableCell>
                  {!isViewer && (
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => handleEditClick(e, spec)}
                          disabled={isEditing}
                        >
                          {isEditing ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Pencil className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => handleDeleteClick(e, spec)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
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
