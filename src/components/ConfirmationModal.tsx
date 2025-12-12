import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertTriangle, Loader2 } from "lucide-react";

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
  confirmText = "Delete",
  cancelText = "Cancel",
}: ConfirmationModalProps) {
  return (
    <Dialog open={show} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <AlertTriangle className="h-6 w-6 text-red-600 mr-2" />
            {title}
          </DialogTitle>
          <DialogDescription>
            {message}
            {submessage && (
              <>
                <br />
                <span className="text-sm">{submessage}</span>
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {cancelText}
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Deleting...
              </>
            ) : (
              confirmText
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
