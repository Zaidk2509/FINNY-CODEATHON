import React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface NotificationProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  emoji?: string;
  type?: "warning" | "success" | "info" | "error";
}

const Notification: React.FC<NotificationProps> = ({
  open,
  onClose,
  title,
  description,
  emoji = "⚠️",
  type = "warning",
}) => {
  const getBackgroundColor = () => {
    switch (type) {
      case "warning":
        return "bg-light-amber";
      case "success":
        return "bg-light-green";
      case "error":
        return "bg-red-100";
      case "info":
        return "bg-blue-100";
      default:
        return "bg-light-amber";
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-w-md w-full mx-4">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-lg font-bold font-nunito">{title}</AlertDialogTitle>
        </AlertDialogHeader>
        
        <div className={`p-4 ${getBackgroundColor()} rounded-xl mb-4`}>
          <div className="flex items-start">
            <div className="mr-3 mt-0.5">
              <span className="text-2xl">{emoji}</span>
            </div>
            <AlertDialogDescription className="text-gray-800">
              {description}
            </AlertDialogDescription>
          </div>
        </div>
        
        <AlertDialogFooter className="text-center">
          <AlertDialogAction className="bg-primary hover:bg-primary/90 text-white font-medium py-2 px-6 rounded-lg transition">
            Got it
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default Notification;
