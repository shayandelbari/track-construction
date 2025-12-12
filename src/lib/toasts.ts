// Toast types
export enum ToastType {
  SUCCESS = "success",
  ERROR = "error",
  WARNING = "warning",
  INFO = "info",
}

// Toast options (for future extension)
interface ToastOptions {
  timeout?: number;
  position?: "top-right" | "top-left" | "bottom-right" | "bottom-left";
}

// Toast message data
export interface ToastMessage {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  timestamp: Date;
  timeout?: number;
}

// Function to create a toast message
export function createToast(
  type: ToastType,
  message: string,
  title?: string,
  options?: ToastOptions
): ToastMessage {
  return {
    id: Math.random().toString(36).substring(2, 9),
    type,
    title: title || getDefaultTitle(type),
    message,
    timestamp: new Date(),
    timeout: options?.timeout || 5000, // Default 5 seconds
  };
}

// Default titles based on toast type
function getDefaultTitle(type: ToastType): string {
  switch (type) {
    case ToastType.SUCCESS:
      return "Success";
    case ToastType.ERROR:
      return "Error";
    case ToastType.WARNING:
      return "Warning";
    case ToastType.INFO:
      return "Information";
    default:
      return "Notification";
  }
}

// Map API errors to user-friendly toast messages
export function mapApiErrorToToast(error: unknown): ToastMessage {
  const errorMessage =
    (error && typeof error === "object" && "error" in error
      ? (error as { error: string }).error
      : undefined) ||
    (error && typeof error === "object" && "message" in error
      ? (error as { message: string }).message
      : undefined) ||
    "An unexpected error occurred. Please try again.";

  return createToast(ToastType.ERROR, errorMessage, "Error");
}
