import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Download,
  X,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { IProjectFile } from "@/types/api-types";
import Image from "next/image";

interface FilePreviewProps {
  file: IProjectFile;
  showPreview?: boolean;
  onClose?: () => void;
  className?: string;
}

export default function FilePreview({
  file,
  showPreview,
  onClose,
  className = "",
}: FilePreviewProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (showPreview && isTextFile(file.fileType) && !textContent) {
      loadTextContent();
    }
  }, [showPreview, file.fileUrl]);

  const isTextFile = (fileType: string) => {
    return (
      fileType === "text/plain" ||
      fileType === "text/markdown" ||
      fileType === "text/csv"
    );
  };

  const loadTextContent = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(file.fileUrl);
      const text = await response.text();
      setTextContent(text);
    } catch (error) {
      console.error("Error loading text file:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      const response = await fetch(file.fileUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Error downloading file:", error);
    }
  };

  const renderPreview = () => {
    if (file.fileType.startsWith("image/")) {
      return (
        <div
          className={`flex items-center justify-center ${
            showPreview ? "h-full min-h-[400px]" : "h-64"
          }`}
        >
          <Image
            src={file.fileUrl}
            alt={file.fileName}
            className={`
              rounded-lg
              ${
                showPreview
                  ? "max-h-[calc(100vh-8rem)] max-w-full object-contain"
                  : "max-h-64 w-full object-contain"
              }
            `}
          />
        </div>
      );
    }

    if (file.fileType === "application/pdf") {
      return (
        <div className={showPreview ? "h-[calc(100vh-8rem)]" : "h-96"}>
          <iframe
            src={`${file.fileUrl}#view=FitH`}
            title={file.fileName}
            className="w-full h-full rounded-lg"
          />
        </div>
      );
    }

    if (isTextFile(file.fileType)) {
      return (
        <div
          className={`overflow-auto bg-gray-100 dark:bg-gray-700 rounded-lg ${
            showPreview ? "h-[calc(100vh-8rem)]" : "max-h-64"
          }`}
        >
          <pre className="whitespace-pre-wrap break-words font-mono text-sm p-4">
            {isLoading ? "Loading..." : textContent}
          </pre>
        </div>
      );
    }

    return null;
  };

  const previewContent = (
    <div
      className={`relative bg-gray-100 dark:bg-gray-700 rounded-lg ${className}`}
    >
      <div className="absolute top-2 right-2 z-10 flex items-center space-x-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={handleDownload}
          className="bg-white/90 hover:bg-white dark:bg-gray-800/90 dark:hover:bg-gray-800"
        >
          <Download className="h-4 w-4" />
        </Button>
        {showPreview && (
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="bg-white/90 hover:bg-white dark:bg-gray-800/90 dark:hover:bg-gray-800"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={onClose}
              className="bg-white/90 hover:bg-white dark:bg-gray-800/90 dark:hover:bg-gray-800"
            >
              <X className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>
      {renderPreview()}
    </div>
  );

  if (showPreview) {
    return (
      <Dialog open={true} onOpenChange={onClose || (() => {})}>
        <DialogContent className={`p-0 ${isFullscreen ? 'max-w-7xl' : 'max-w-4xl'} h-full`}>
          {previewContent}
        </DialogContent>
      </Dialog>
    );
  }

  return previewContent;
}
