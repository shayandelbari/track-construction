import { useRef, useState } from "react";
import { Modal, Button, Spinner } from "flowbite-react";
import { ArrowUpTrayIcon } from "@heroicons/react/24/outline";
import { IProjectFile } from "@/types/api-types";
import { ProjectRole } from "@/lib/permissions";
import FileList from "./FileList";

interface FilesPopupProps {
  show: boolean;
  onClose: () => void;
  files: IProjectFile[];
  userRole?: ProjectRole;
  isLoading: boolean;
  onDelete: (fileId: string) => Promise<void>;
  onUpload: (file: File) => Promise<void>;
}

export default function FilesPopup({
  show,
  onClose,
  files,
  userRole,
  isLoading,
  onDelete,
  onUpload,
}: FilesPopupProps) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      await onUpload(file);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <Modal show={show} onClose={onClose} size="4xl">
      <Modal.Header>
        <div className="flex justify-between items-center w-full">
          <h3 className="text-xl font-semibold">Project Files</h3>
        </div>
      </Modal.Header>
      <Modal.Body>
        <div className="max-h-[70vh] overflow-y-auto">
          <FileList
            files={files}
            onDelete={
              userRole !== ProjectRole.VIEWER ? onDelete : async () => {}
            }
            canDelete={userRole !== ProjectRole.VIEWER}
            isLoading={isLoading}
          />
        </div>
      </Modal.Body>
      <Modal.Footer>
        {userRole !== ProjectRole.VIEWER && (
          <div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              className="hidden"
              accept={[
                "image/*",
                ".pdf",
                ".doc",
                ".docx",
                ".xls",
                ".xlsx",
                ".txt",
                ".csv",
                ".md",
                ".zip",
                ".rar",
                ".7z",
              ].join(",")}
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
        )}
      </Modal.Footer>
    </Modal>
  );
}
