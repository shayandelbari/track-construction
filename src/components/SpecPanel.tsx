"use client";

import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  X,
  Tag,
  MapPin,
  Calendar,
  Minimize2,
  Maximize2,
  ClipboardCheck,
  Send,
  Pencil,
  Trash2,
  Upload,
  Image,
  FileText,
  Eye,
  Loader2,
} from "lucide-react";
import { IProjectSpec, IProjectFile, DiscussionItem } from "@/types/api-types";
import { useToast } from "./ToastContainer";
import { mapApiErrorToToast, ToastType, createToast } from "@/lib/toasts";
import { commentsApi } from "@/lib/api/index";
import { specsApi, filesApi } from "@/lib/api";
import { usersApi } from "@/lib/api/users";
import { useAuth } from "@clerk/nextjs";
import { formatDistanceToNow, format, isAfter, subDays } from "date-fns";
import { useRouter } from "next/navigation";
import { ConfirmationModal } from "@/components";
import FilePreview from "./FilePreview";

interface SpecPanelProps {
  readonly spec: IProjectSpec;
  readonly projectId: string;
  readonly show: boolean;
  readonly onClose: () => void;
  readonly onSpecUpdate?: (specId: string) => void;
  readonly onSpecDelete?: (specId: string) => void;
  readonly isViewer?: boolean;
}

export default function SpecPanel({
  spec,
  projectId,
  show,
  onClose,
  onSpecUpdate,
  onSpecDelete,
  isViewer = false,
}: SpecPanelProps) {
  const [discussionItems, setDiscussionItems] = useState<DiscussionItem[]>([]);
  const [, setLoading] = useState(true);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editedContent, setEditedContent] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<DiscussionItem | null>(null);
  const [showSpecDeleteModal, setShowSpecDeleteModal] = useState(false);
  const [textFileContents, setTextFileContents] = useState<
    Record<string, string>
  >({});
  const { userId } = useAuth();
  const { showToast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [selectedFile, setSelectedFile] = useState<IProjectFile | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [activeTab, setActiveTab] = useState("decision");

  useEffect(() => {
    if (show) {
      fetchDiscussionItems();
      // Set up polling for new items every 10 seconds
      const interval = setInterval(fetchDiscussionItems, 10000);
      return () => clearInterval(interval);
    }
  }, [show, spec._id]);

  const fetchDiscussionItems = async () => {
    try {
      setLoading(true);
      const [commentsData, filesData] = await Promise.all([
        commentsApi.getAll(spec._id),
        filesApi.getAll(projectId, spec._id),
      ]);

      // Get unique user IDs from comments
      const userIds = [
        ...new Set(commentsData.map((comment) => comment.userId)),
      ];
      const users = await usersApi.getUsers(userIds);

      // Convert comments to discussion items
      const commentItems: DiscussionItem[] = commentsData.map((comment) => ({
        type: "comment",
        _id: comment._id,
        createdAt: comment.createdAt,
        content: comment.content,
        userId: comment.userId,
        user: users.find((user) => user.id === comment.userId),
      }));

      // Convert files to discussion items
      const fileItems: DiscussionItem[] = filesData.map((file) => ({
        type: "file",
        _id: file._id,
        createdAt: file.uploadedAt,
        file: file,
      }));

      // Combine and sort all items by date (newest first)
      const allItems = [...commentItems, ...fileItems].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      setDiscussionItems(allItems);
    } catch (error: unknown) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return "success";
      case "in_progress":
        return "info";
      case "blocked":
        return "failure";
      case "pending":
        return "warning";
      default:
        return "default";
    }
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatCommentDate = (date: string | Date) => {
    const commentDate = new Date(date);
    const thirtyDaysAgo = subDays(new Date(), 30);

    if (isAfter(commentDate, thirtyDaysAgo)) {
      return formatDistanceToNow(commentDate, { addSuffix: true });
    }

    return format(commentDate, "MMM d, yyyy");
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;

    try {
      setIsSubmitting(true);
      const comment = await commentsApi.create(spec._id, newComment.trim());

      if (!comment) {
        throw new Error("Failed to add comment");
      }

      const userData = await usersApi.getUser(comment.userId);
      const newItem: DiscussionItem = {
        type: "comment",
        _id: comment._id,
        createdAt: comment.createdAt,
        content: comment.content,
        userId: comment.userId,
        user: userData,
      };

      setDiscussionItems((prev) => [newItem, ...prev]);
      setNewComment("");
      showToast(createToast(ToastType.SUCCESS, "Comment added successfully"));
    } catch (error: unknown) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditComment = async (commentId: string) => {
    const comment = discussionItems.find((c) => c._id === commentId);
    if (!comment) return;

    setEditingCommentId(commentId);
    setEditedContent(comment.content ?? "");
  };

  const handleSaveEdit = async (commentId: string) => {
    if (!editedContent.trim()) return;

    try {
      setIsSubmitting(true);
      const updatedComment = await commentsApi.update(
        spec._id,
        commentId,
        editedContent.trim()
      );

      if (!updatedComment) {
        throw new Error("Failed to update comment");
      }

      setDiscussionItems((prev) =>
        prev.map((item) =>
          item._id === commentId ? { ...item, content: editedContent } : item
        )
      );
      setEditingCommentId(null);
      setEditedContent("");
      showToast(createToast(ToastType.SUCCESS, "Comment updated successfully"));
    } catch (error: unknown) {
      showToast(mapApiErrorToToast(error));
      console.error("Error updating comment:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteItem = async () => {
    if (!selectedItem) return;

    try {
      setIsSubmitting(true);
      if (selectedItem.type === "comment") {
        await commentsApi.delete(spec._id, selectedItem._id);
      } else {
        await filesApi.delete(projectId, selectedItem._id);
      }

      setDiscussionItems((prev) =>
        prev.filter((item) => item._id !== selectedItem._id)
      );
      setShowDeleteModal(false);
      setSelectedItem(null);
      showToast(
        createToast(
          ToastType.SUCCESS,
          `${
            selectedItem.type === "comment" ? "Comment" : "File"
          } deleted successfully`
        )
      );
    } catch (error: unknown) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      const uploadedFile = await filesApi.upload(projectId, file, spec._id);

      const newItem: DiscussionItem = {
        type: "file",
        _id: uploadedFile._id,
        createdAt: uploadedFile.uploadedAt,
        file: uploadedFile,
      };

      setDiscussionItems((prev) => [newItem, ...prev]);
      showToast(createToast(ToastType.SUCCESS, "File uploaded successfully"));
    } catch (error: unknown) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleEditSpec = () => {
    if (onSpecUpdate) {
      onSpecUpdate(spec._id);
    } else {
      router.push(`/projects/${projectId}/specs/edit?specId=${spec._id}`);
    }
    onClose();
  };

  const handleDeleteSpec = async () => {
    try {
      setIsSubmitting(true);
      await specsApi.delete(projectId, spec._id);
      showToast(
        createToast(ToastType.SUCCESS, "Specification deleted successfully")
      );
      if (onSpecDelete) {
        onSpecDelete(spec._id);
      }
      setShowSpecDeleteModal(false);
      onClose();
    } catch (error: unknown) {
      showToast(mapApiErrorToToast(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const loadTextFileContent = async (fileUrl: string, fileId: string) => {
    try {
      const response = await fetch(fileUrl);
      const text = await response.text();
      setTextFileContents((prev) => ({
        ...prev,
        [fileId]: text,
      }));
    } catch (error) {
      console.error("Error loading text file:", error);
    }
  };

  useEffect(() => {
    // Load text content for text files when discussion items change
    discussionItems.forEach((item) => {
      if (
        item.type === "file" &&
        item.file &&
        (item.file.fileType === "text/plain" ||
          item.file.fileType === "text/markdown" ||
          item.file.fileType === "text/csv") &&
        !textFileContents[item.file._id]
      ) {
        loadTextFileContent(item.file.fileUrl, item.file._id);
      }
    });
  }, [discussionItems]);

  if (!show) return null;

  const renderDiscussionItem = (item: DiscussionItem) => {
    if (item.type === "comment") {
      return (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
          <div className="flex justify-between items-start mb-3">
            <div className="flex items-center space-x-3">
              <Avatar
                img={item.user?.imageUrl}
                alt={item.user?.fullName ?? "User"}
                rounded
                size="sm"
              />
              <span className="text-base font-medium text-gray-900 dark:text-white">
                {item.user?.fullName ?? "Anonymous User"}
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-500">
                {formatCommentDate(item.createdAt)}
              </span>
              {userId === item.userId && (
                <div className="flex items-center space-x-2 ml-2">
                  <Button
                    color="gray"
                    size="xs"
                    onClick={() => handleEditComment(item._id)}
                    disabled={isSubmitting}
                  >
                    <PencilIcon className="h-4 w-4" />
                  </Button>
                  <Button
                    color="gray"
                    size="xs"
                    onClick={() => {
                      setSelectedItem(item);
                      setShowDeleteModal(true);
                    }}
                    disabled={isSubmitting}
                  >
                    <TrashIcon className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
          {editingCommentId === item._id ? (
            <div className="mt-2">
              <Textarea
                value={editedContent}
                onChange={(e) => setEditedContent(e.target.value)}
                className="block w-full"
                rows={3}
              />
              <div className="flex justify-end space-x-2 mt-2">
                <Button
                  color="gray"
                  size="sm"
                  onClick={() => {
                    setEditingCommentId(null);
                    setEditedContent("");
                  }}
                >
                  Cancel
                </Button>
                <Button
                  color="blue"
                  size="sm"
                  onClick={() => handleSaveEdit(item._id)}
                  disabled={isSubmitting || !editedContent.trim()}
                >
                  {isSubmitting ? (
                    <Spinner size="sm" className="mr-2" />
                  ) : (
                    "Save"
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-base text-gray-600 dark:text-gray-300 leading-relaxed break-words">
              {item.content}
            </p>
          )}
        </div>
      );
    }

    // File item
    if (item.type === "file" && item.file) {
      return (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
          <div className="flex flex-col space-y-3">
            <div className="flex justify-between items-start">
              <div className="flex items-center space-x-3">
                {item.file.fileType?.startsWith("image/") ? (
                  <PhotoIcon className="h-5 w-5 text-blue-500" />
                ) : (
                  <DocumentIcon className="h-5 w-5 text-gray-500" />
                )}
                <a
                  href={item.file.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  {item.file.fileName}
                </a>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-500">
                  {formatCommentDate(item.createdAt)}
                </span>
                <Button
                  color="gray"
                  size="xs"
                  onClick={() => {
                    setSelectedFile(item.file as IProjectFile);
                    setShowPreview(true);
                  }}
                >
                  <EyeIcon className="h-4 w-4" />
                </Button>
                {!isViewer && (
                  <Button
                    color="gray"
                    size="xs"
                    onClick={() => {
                      setSelectedItem(item);
                      setShowDeleteModal(true);
                    }}
                  >
                    <TrashIcon className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            {/* Inline Preview */}
            <FilePreview file={item.file} className="mt-2" />
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <>
      {/* Backdrop for closing when clicking outside */}
      <button
        className={`fixed inset-0 ${
          isFullScreen ? "bg-black/20 backdrop-blur-sm" : ""
        } z-40 border-0 bg-transparent`}
        onClick={onClose}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            onClose();
          }
        }}
        aria-label="Close panel"
      />

      {/* Main panel */}
      <div
        className={`fixed transition-all duration-300 ease-in-out ${
          isFullScreen
            ? "inset-4 z-50 rounded-xl flex justify-center"
            : "inset-y-4 right-4 w-[600px] rounded-l-xl"
        } bg-white dark:bg-gray-800 shadow-2xl z-50`}
      >
        <div
          className={`h-full flex flex-col rounded-xl overflow-hidden ${
            isFullScreen ? "w-full max-w-5xl" : "w-full"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-8 py-6 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
            <div className="flex items-center space-x-4">
              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
                {spec.name}
              </h2>
              {!isViewer && (
                <div className="flex items-center space-x-2">
                  <Button
                    color="gray"
                    size="sm"
                    onClick={handleEditSpec}
                    className="px-2"
                    title="Edit specification"
                  >
                    <PencilIcon className="h-4 w-4" />
                  </Button>
                  <Button
                    color="gray"
                    size="sm"
                    onClick={() => setShowSpecDeleteModal(true)}
                    className="px-2"
                    title="Delete specification"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <Button
                color="gray"
                size="sm"
                onClick={() => setIsFullScreen(!isFullScreen)}
                className="px-2"
                title={isFullScreen ? "Exit full screen" : "Full screen"}
              >
                {isFullScreen ? (
                  <ArrowsPointingInIcon className="h-4 w-4" />
                ) : (
                  <ArrowsPointingOutIcon className="h-4 w-4" />
                )}
              </Button>
              <Button
                color="gray"
                size="sm"
                onClick={onClose}
                className="px-2"
                title="Close panel"
              >
                <XMarkIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {/* Metadata and Insights Section */}
            <div className="grid grid-cols-2 gap-6 px-8 py-6">
              {/* Metadata Section */}
              <div>
                {/* Category/Tag Row */}
                <div className="flex items-center space-x-4 py-3">
                  <TagIcon className="h-6 w-6 text-gray-400" />
                  <Badge className="px-4 py-2 text-sm" color="gray" size="lg">
                    {spec.tag}
                  </Badge>
                </div>

                {/* Status Row */}
                <div className="flex items-center space-x-4 py-3">
                  <ClipboardDocumentCheckIcon className="h-6 w-6 text-gray-400" />
                  <Badge
                    color={getStatusColor(spec.status)}
                    className="px-4 py-2 text-sm"
                    size="lg"
                  >
                    {spec.status.charAt(0).toUpperCase() +
                      spec.status.slice(1).replace("_", " ")}
                  </Badge>
                </div>

                {/* Due Date Row */}
                <div className="flex items-center space-x-4 py-3">
                  <CalendarIcon className="h-6 w-6 text-gray-400" />
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    {spec.dueDate ? formatDate(spec.dueDate) : "No due date"}
                  </span>
                </div>

                {/* Location Row */}
                <div className="flex items-center space-x-4 py-3">
                  <MapPinIcon className="h-6 w-6 text-gray-400" />
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    {spec.location}
                  </span>
                </div>
              </div>

              {/* Insights Section */}
              {spec.insights && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                    Insights
                  </h3>
                  <div className="text-base text-gray-600 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                    {spec.insights}
                  </div>
                </div>
              )}
            </div>

            {/* Tabbed Content */}
            <div className="[&_button]:border-b-0 [&_button]:focus:outline-none [&_button]:focus:ring-0">
              <Tabs aria-label="Specification tabs">
                <Tabs.Item
                  active={activeTab === "decision"}
                  title="Decision"
                  onClick={() => setActiveTab("decision")}
                >
                  <div className="px-8 py-6">
                    {spec.description ? (
                      <div className="text-base text-gray-600 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                        {spec.description}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        No decision has been made yet.
                      </div>
                    )}
                  </div>
                </Tabs.Item>
                <Tabs.Item
                  active={activeTab === "discussion"}
                  title="Discussion"
                  onClick={() => setActiveTab("discussion")}
                >
                  <div className="px-8 py-6">
                    <div className="space-y-6">
                      {/* Input Area */}
                      <div className="pb-6">
                        <div className="flex space-x-3">
                          <div className="flex-1 relative">
                            <Textarea
                              value={newComment}
                              onChange={(e) => setNewComment(e.target.value)}
                              placeholder="Write a comment..."
                              rows={3}
                              className="block w-full"
                            />
                          </div>
                          <div className="flex flex-col space-y-2">
                            <Button
                              color="blue"
                              size="sm"
                              onClick={handleSubmitComment}
                              disabled={isSubmitting || !newComment.trim()}
                              className="px-4"
                            >
                              {isSubmitting ? (
                                <Spinner size="sm" className="mr-2" />
                              ) : (
                                <PaperAirplaneIcon className="h-5 w-5" />
                              )}
                            </Button>
                            {!isViewer && (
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
                                  color="gray"
                                  size="sm"
                                  onClick={() => fileInputRef.current?.click()}
                                  disabled={isUploading}
                                  className="px-4"
                                >
                                  {isUploading ? (
                                    <Spinner size="sm" className="mr-2" />
                                  ) : (
                                    <ArrowUpTrayIcon className="h-5 w-5" />
                                  )}
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Discussion Items */}
                      <div className="space-y-4">
                        {discussionItems.map((item) => (
                          <div key={item._id}>{renderDiscussionItem(item)}</div>
                        ))}
                      </div>
                    </div>
                  </div>
                </Tabs.Item>
              </Tabs>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        show={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedItem(null);
        }}
        onConfirm={handleDeleteItem}
        title={`Delete ${
          selectedItem?.type === "comment" ? "Comment" : "File"
        }`}
        message={`Are you sure you want to delete this ${selectedItem?.type}?`}
        submessage="This action cannot be undone."
        isLoading={isSubmitting}
      />

      {/* Delete Specification Modal */}
      <ConfirmationModal
        show={showSpecDeleteModal}
        onClose={() => setShowSpecDeleteModal(false)}
        onConfirm={handleDeleteSpec}
        title="Delete Specification"
        message={`Are you sure you want to delete "${spec.name}"?`}
        submessage="This action cannot be undone. All associated files and comments will also be deleted."
        isLoading={isSubmitting}
      />

      {/* File Preview Modal */}
      {selectedFile && showPreview && (
        <FilePreview
          file={selectedFile}
          showPreview={true}
          onClose={() => {
            setSelectedFile(null);
            setShowPreview(false);
          }}
        />
      )}
    </>
  );
}
