import { useState } from 'react';
import { Table, Button, Spinner } from 'flowbite-react';
import { TrashIcon, DocumentIcon, PhotoIcon, EyeIcon } from '@heroicons/react/24/outline';
import { IProjectFile } from '@/types/api-types';
import ConfirmationModal from './ConfirmationModal';
import FilePreview from './FilePreview';

interface FileListProps {
  readonly files: IProjectFile[];
  readonly onDelete: (fileId: string) => Promise<void>;
  readonly canDelete: boolean;
  readonly isLoading: boolean;
}

export default function FileList({ files, onDelete, canDelete, isLoading }: FileListProps) {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<IProjectFile | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [previewFile, setPreviewFile] = useState<IProjectFile | null>(null);

  // Filter out files that are associated with specs
  const projectFiles = files.filter(file => !file.specId);

  const handleDeleteClick = (file: IProjectFile) => {
    setSelectedFile(file);
    setShowDeleteModal(true);
  };

  const handlePreviewClick = (file: IProjectFile) => {
    setPreviewFile(file);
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
        <Spinner size="lg" />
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
      <div className="overflow-x-auto">
        <Table>
          <Table.Head>
            <Table.HeadCell>Name</Table.HeadCell>
            <Table.HeadCell>Size</Table.HeadCell>
            <Table.HeadCell>Type</Table.HeadCell>
            <Table.HeadCell>Uploaded</Table.HeadCell>
            <Table.HeadCell>Actions</Table.HeadCell>
          </Table.Head>
          <Table.Body>
            {projectFiles.map((file) => (
              <Table.Row key={file._id} className="bg-white dark:border-gray-700 dark:bg-gray-800">
                <Table.Cell className="flex items-center space-x-3">
                  {file.fileType.startsWith('image/') ? (
                    <PhotoIcon className="h-5 w-5 text-blue-500" />
                  ) : (
                    <DocumentIcon className="h-5 w-5 text-gray-500" />
                  )}
                  <a 
                    href={file.fileUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    {file.fileName}
                  </a>
                </Table.Cell>
                <Table.Cell>{formatFileSize(file.fileSize)}</Table.Cell>
                <Table.Cell>{file.fileType}</Table.Cell>
                <Table.Cell>{formatDate(file.uploadedAt)}</Table.Cell>
                <Table.Cell>
                  <div className="flex items-center space-x-2">
                    <Button
                      color="gray"
                      size="xs"
                      onClick={() => handlePreviewClick(file)}
                    >
                      <EyeIcon className="h-4 w-4" />
                    </Button>
                    {canDelete && (
                      <Button
                        color="gray"
                        size="xs"
                        onClick={() => handleDeleteClick(file)}
                      >
                        <TrashIcon className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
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
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
} 