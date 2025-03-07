import { Button, Modal, Spinner } from 'flowbite-react';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';

interface ConfirmationModalProps {
  show: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  submessage?: string;
  isLoading?: boolean;
  confirmText?: string;
  cancelText?: string;
}

export default function ConfirmationModal({
  show,
  onClose,
  onConfirm,
  title,
  message,
  submessage,
  isLoading = false,
  confirmText = 'Delete',
  cancelText = 'Cancel'
}: ConfirmationModalProps) {
  return (
    <Modal
      show={show}
      onClose={onClose}
      popup
      size="md"
    >
      <Modal.Header className="px-6 pt-6 pb-0 border-none">
        <div className="flex items-center">
          <ExclamationTriangleIcon className="h-6 w-6 text-red-600 mr-2" />
          <span className="text-xl font-semibold text-gray-900 dark:text-white">{title}</span>
        </div>
      </Modal.Header>
      <Modal.Body className="px-6 py-4">
        <div className="space-y-4">
          <p className="text-base text-gray-600 dark:text-gray-300">
            {message}
          </p>
          {submessage && (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {submessage}
            </p>
          )}
        </div>
      </Modal.Body>
      <Modal.Footer className="px-6 pb-6 pt-0 border-none">
        <div className="flex justify-end gap-3">
          <Button
            color="gray"
            onClick={onClose}
          >
            {cancelText}
          </Button>
          <Button
            color="failure"
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Deleting...
              </>
            ) : (
              confirmText
            )}
          </Button>
        </div>
      </Modal.Footer>
    </Modal>
  );
} 