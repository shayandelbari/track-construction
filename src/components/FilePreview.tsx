import { useState, useEffect } from "react";
import { Button, Modal } from "flowbite-react";
import {
  ArrowDownTrayIcon,
  XMarkIcon,
  ArrowsPointingOutIcon,
  ArrowsPointingInIcon,
} from "@heroicons/react/24/outline";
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
          color="gray"
          size="sm"
          onClick={handleDownload}
          className="!bg-white/90 hover:!bg-white dark:!bg-gray-800/90 dark:hover:!bg-gray-800"
        >
          <ArrowDownTrayIcon className="h-4 w-4" />
        </Button>
        {showPreview && (
          <>
            <Button
              color="gray"
              size="sm"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="!bg-white/90 hover:!bg-white dark:!bg-gray-800/90 dark:hover:!bg-gray-800"
            >
              {isFullscreen ? (
                <ArrowsPointingInIcon className="h-4 w-4" />
              ) : (
                <ArrowsPointingOutIcon className="h-4 w-4" />
              )}
            </Button>
            <Button
              color="gray"
              size="sm"
              onClick={onClose}
              className="!bg-white/90 hover:!bg-white dark:!bg-gray-800/90 dark:hover:!bg-gray-800"
            >
              <XMarkIcon className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>
      {renderPreview()}
    </div>
  );

  if (showPreview) {
    return (
      <Modal
        show={true}
        onClose={onClose || (() => {})}
        size={isFullscreen ? "7xl" : "4xl"}
        className="!p-0"
        theme={{
          content: {
            base: "relative h-full w-full p-0 rounded-lg",
            inner: "relative rounded-lg h-full overflow-hidden",
          },
        }}
      >
        <Modal.Body className="p-0 h-full">{previewContent}</Modal.Body>
      </Modal>
    );
  }

  return previewContent;
}
