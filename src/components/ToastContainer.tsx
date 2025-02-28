'use client';

import { useState, useEffect, createContext, useContext } from 'react';
import { Toast } from 'flowbite-react';
import { 
  CheckCircleIcon, 
  ExclamationCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon, 
  XMarkIcon 
} from '@heroicons/react/24/outline';
import { ToastMessage, ToastType, createToast } from '@/lib/toasts';

// Create context for the toast system
type ToastContextType = {
  toasts: ToastMessage[];
  showToast: (toast: ToastMessage) => void;
  showSuccessToast: (message: string, title?: string) => void;
  showErrorToast: (message: string, title?: string) => void;
  showWarningToast: (message: string, title?: string) => void;
  showInfoToast: (message: string, title?: string) => void;
  removeToast: (id: string) => void;
};

const ToastContext = createContext<ToastContextType | undefined>(undefined);

// Hook to use toasts throughout the application
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

// Main Toast Container Component
export function ToastContainer({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Function to add a toast
  const showToast = (toast: ToastMessage) => {
    setToasts((prev) => [...prev, toast]);
  };

  // Convenience functions for different toast types
  const showSuccessToast = (message: string, title?: string) => {
    showToast(createToast(ToastType.SUCCESS, message, title));
  };

  const showErrorToast = (message: string, title?: string) => {
    showToast(createToast(ToastType.ERROR, message, title));
  };

  const showWarningToast = (message: string, title?: string) => {
    showToast(createToast(ToastType.WARNING, message, title));
  };

  const showInfoToast = (message: string, title?: string) => {
    showToast(createToast(ToastType.INFO, message, title));
  };

  // Function to remove a toast
  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  // Auto-remove toasts after their timeout
  useEffect(() => {
    const timeouts: NodeJS.Timeout[] = [];
    
    toasts.forEach((toast) => {
      const timeout = setTimeout(() => {
        removeToast(toast.id);
      }, toast.timeout || 5000);
      
      timeouts.push(timeout);
    });
    
    return () => {
      timeouts.forEach((timeout) => clearTimeout(timeout));
    };
  }, [toasts]);

  // Function to get the icon based on toast type
  const getToastIcon = (type: ToastType) => {
    switch (type) {
      case ToastType.SUCCESS:
        return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
      case ToastType.ERROR:
        return <ExclamationCircleIcon className="h-5 w-5 text-red-500" />;
      case ToastType.WARNING:
        return <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500" />;
      case ToastType.INFO:
        return <InformationCircleIcon className="h-5 w-5 text-blue-500" />;
      default:
        return null;
    }
  };

  // Get color based on toast type
  const getToastColor = (type: ToastType) => {
    switch (type) {
      case ToastType.SUCCESS:
        return 'success';
      case ToastType.ERROR:
        return 'failure';
      case ToastType.WARNING:
        return 'warning';
      case ToastType.INFO:
        return 'info';
      default:
        return 'default';
    }
  };

  return (
    <ToastContext.Provider value={{ 
      toasts, 
      showToast, 
      showSuccessToast, 
      showErrorToast, 
      showWarningToast, 
      showInfoToast, 
      removeToast 
    }}>
      {children}
      
      {/* Toast container */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((toast) => (
          <Toast key={toast.id} className="max-w-md" color={getToastColor(toast.type as ToastType)}>
            <div className="flex items-start">
              <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center">
                {getToastIcon(toast.type as ToastType)}
              </div>
              <div className="ml-3 text-sm font-normal">
                {toast.title && <div className="font-semibold">{toast.title}</div>}
                <div>{toast.message}</div>
              </div>
              <Toast.Toggle onDismiss={() => removeToast(toast.id)} />
            </div>
          </Toast>
        ))}
      </div>
    </ToastContext.Provider>
  );
}