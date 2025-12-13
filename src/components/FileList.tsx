import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Trash2,
  FileText,
  Image as ImageIcon,
  Eye,
  Download,
  User,
  Loader2,
} from "lucide-react";
import { IProjectFile } from "@/types/api-types";
import { usersApi } from "@/lib/api/users";
import ConfirmationModal from "./ConfirmationModal";
import FilePreview from "./FilePreview";
import { formatDistanceToNow } from "date-fns";

interface FileListProps {
  readonly files: IProjectFile[];
  readonly onDelete: (fileId: string) => Promise<void>;
  readonly canDelete: boolean;
  readonly isLoading: boolean;
}

export default function FileList({
  files,
  onDelete,
  canDelete,
  isLoading,
}: FileListProps) {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<IProjectFile | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [previewFile, setPreviewFile] = useState<IProjectFile | null>(null);
  const [userDetails, setUserDetails] = useState<
    Record<string, { fullName: string; imageUrl: string }>
  >({});

  // Filter out files that are associated with specs
  const projectFiles = files.filter((file) => !file.specId);

  useEffect(() => {
    const fetchUserDetails = async () => {
      const userIds = [...new Set(projectFiles.map((file) => file.uploadedBy))];
      if (userIds.length === 0) return;

      try {
        const users = await usersApi.getUsers(userIds);
        const userMap = users.reduce(
          (acc, user) => ({
            ...acc,
            [user.id]: {
              fullName: user.fullName,
              imageUrl: user.imageUrl,
            },
          }),
          {}
        );
        setUserDetails(userMap);
      } catch (error) {
        console.error("Error fetching user details:", error);
      }
    };

    fetchUserDetails();
  }, [projectFiles]);

  const handleDeleteClick = (file: IProjectFile) => {
    setSelectedFile(file);
    setShowDeleteModal(true);
  };

  const handlePreviewClick = (file: IProjectFile) => {
    setPreviewFile(file);
  };

  const handleDownload = async (fileUrl: string, fileName: string) => {
    try {
      const response = await fetch(fileUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Error downloading file:", error);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedFile) return;

    try {
      setIsDeleting(true);
      await onDelete(selectedFile._id);
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
      setSelectedFile(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="ml-3 text-gray-500">Loading files...</span>
      </div>
    );
  }

  if (projectFiles.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
        No files uploaded yet
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projectFiles.map((file) => {
          const user = userDetails[file.uploadedBy];
          return (
            <div
              key={file._id}
              className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden"
            >
              <div className="p-4">
                {/* File Info Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    {file.fileType?.startsWith("image/") ? (
                      <ImageIcon className="h-6 w-6 text-blue-500" aria-hidden="true"/>
                    ) : (
                      <FileText className="h-6 w-6 text-gray-500" aria-hidden="true"/>
                    )}
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 dark:text-white break-all">
                        {file.fileName}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {formatFileSize(file.fileSize)} • {file.fileType}
                      </p>
                    </div>
                  </div>
                </div>

                {/* File Preview */}
                <div className="mb-4">
                  <FilePreview file={file} className="w-full" />
                </div>

                {/* Upload Info */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    {user ? (
                      <>
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={user.imageUrl} alt={user.fullName} />
                          <AvatarFallback>
                            <User className="h-3 w-3" />
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm text-gray-600 dark:text-gray-300">
                          {user.fullName}
                        </span>
                      </>
                    ) : (
                      <>
                        <User className="h-6 w-6 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-300">
                          Unknown User
                        </span>
                      </>
                    )}
                  </div>
                  <span className="text-xs text-gray-500">
                    {formatDistanceToNow(new Date(file.uploadedAt), {
                      addSuffix: true,
                    })}
                  </span>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownload(file.fileUrl, file.fileName)}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePreviewClick(file)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  {canDelete && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteClick(file)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {previewFile && (
        <FilePreview
          file={previewFile}
          showPreview={true}
          onClose={() => setPreviewFile(null)}
        />
      )}

      <ConfirmationModal
        show={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleConfirmDelete}
        title="Delete File"
        message={`Are you sure you want to delete "${selectedFile?.fileName}"?`}
        submessage="This action cannot be undone. The file will be permanently removed."
        isLoading={isDeleting}
      />
    </>
  );
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
