import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Upload, Loader2 } from "lucide-react";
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
    <Dialog open={show} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Project Files</DialogTitle>
        </DialogHeader>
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
        {userRole !== ProjectRole.VIEWER && (
          <div className="flex justify-end">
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
              variant="default"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload File
                </>
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
