import { useState } from 'react';
import { Button, Card, Modal, Spinner } from 'flowbite-react';
import { 
  DocumentIcon, 
  PhotoIcon, 
  ArrowDownTrayIcon,
  TrashIcon,
  EyeIcon,
  XMarkIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { IProjectFile } from '@/types/api-types';

interface FileListProps {
  files: IProjectFile[];
  onDelete: (fileId: string) => Promise<void>;
  canDelete: boolean;
  isLoading?: boolean;
}

export default function FileList({ files, onDelete, canDelete, isLoading }: FileListProps) {
  const [selectedImage, setSelectedImage] = useState<IProjectFile | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [fileToDelete, setFileToDelete] = useState<IProjectFile | null>(null);

  const isImageFile = (fileType: string) => {
    return ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(fileType);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleDelete = (file: IProjectFile) => {
    setFileToDelete(file);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!fileToDelete) return;
    
    try {
      setIsDeleting(fileToDelete._id);
      await onDelete(fileToDelete._id);
    } finally {
      setIsDeleting(null);
      setFileToDelete(null);
      setShowDeleteModal(false);
    }
  };

  const cancelDelete = () => {
    setFileToDelete(null);
    setShowDeleteModal(false);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <Spinner size="lg" />
        <span className="ml-3 text-gray-500">Loading files...</span>
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <Card>
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
          No files uploaded yet.
        </p>
      </Card>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {files.map((file) => (
          <Card key={file._id} className="relative">
            <div className="flex flex-col h-full">
              {/* File Preview */}
              <div className="flex-1 mb-4">
                {isImageFile(file.fileType) ? (
                  <div 
                    className="relative aspect-video bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden cursor-pointer"
                    onClick={() => setSelectedImage(file)}
                  >
                    <img
                      src={file.fileUrl}
                      alt={file.fileName}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-0 hover:bg-opacity-30 transition-opacity">
                      <EyeIcon className="h-8 w-8 text-white opacity-0 group-hover:opacity-100" />
                    </div>
                  </div>
                ) : (
                  <div className="aspect-video bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
                    <DocumentIcon className="h-16 w-16 text-gray-400" />
                  </div>
                )}
              </div>

              {/* File Info */}
              <div>
                <h3 className="text-sm font-medium text-gray-900 dark:text-white truncate mb-1">
                  {file.fileName}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                  {formatFileSize(file.fileSize)}
                </p>
                
                {/* Actions */}
                <div className="flex justify-between items-center">
                  <a
                    href={file.fileUrl}
                    download={file.fileName}
                    className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-500 dark:hover:text-blue-400 flex items-center"
                  >
                    <ArrowDownTrayIcon className="h-4 w-4 mr-1" />
                    Download
                  </a>
                  {canDelete && (
                    <Button
                      color="gray"
                      size="xs"
                      onClick={() => handleDelete(file)}
                      disabled={isDeleting === file._id}
                    >
                      {isDeleting === file._id ? (
                        <Spinner size="sm" />
                      ) : (
                        <TrashIcon className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Image Preview Modal */}
      <Modal
        show={selectedImage !== null}
        onClose={() => setSelectedImage(null)}
        size="xl"
      >
        <Modal.Header>
          <div className="flex items-center justify-between w-full">
            <span className="text-lg font-medium truncate">
              {selectedImage?.fileName}
            </span>
            <Button
              color="gray"
              size="sm"
              onClick={() => setSelectedImage(null)}
              className="ml-4"
            >
              <XMarkIcon className="h-5 w-5" />
            </Button>
          </div>
        </Modal.Header>
        <Modal.Body>
          {selectedImage && (
            <div className="relative aspect-video">
              <img
                src={selectedImage.fileUrl}
                alt={selectedImage.fileName}
                className="absolute inset-0 w-full h-full object-contain"
              />
            </div>
          )}
        </Modal.Body>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        show={showDeleteModal}
        onClose={cancelDelete}
        popup
        size="md"
      >
        <Modal.Header className="px-6 pt-6 pb-0 border-none">
          <div className="flex items-center">
            <ExclamationTriangleIcon className="h-6 w-6 text-red-600 mr-2" />
            <span className="text-xl font-semibold text-gray-900 dark:text-white">Delete File</span>
          </div>
        </Modal.Header>
        <Modal.Body className="px-6 py-4">
          <div className="space-y-4">
            <p className="text-base text-gray-600 dark:text-gray-300">
              Are you sure you want to delete <span className="font-semibold text-gray-900 dark:text-white">{fileToDelete?.fileName}</span>?
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              This action cannot be undone.
            </p>
          </div>
        </Modal.Body>
        <Modal.Footer className="px-6 pb-6 pt-0 border-none">
          <div className="flex justify-end gap-3">
            <Button
              color="gray"
              onClick={cancelDelete}
            >
              Cancel
            </Button>
            <Button
              color="failure"
              onClick={confirmDelete}
              disabled={isDeleting !== null}
            >
              {isDeleting ? (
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