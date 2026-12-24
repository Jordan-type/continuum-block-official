import React from "react";
import { Button } from "@/components/ui/button";

interface GoogleAuthButtonProps {
  onClick: () => void;
  isLoading?: boolean;
  label?: string;
}

const GoogleIcon = () => (
  <svg className="size-4" viewBox="0 0 24 24" aria-hidden>
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.47c-.28 1.5-1.13 2.77-2.4 3.62v3h3.88c2.27-2.09 3.54-5.17 3.54-8.65z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.15-4.05 1.15-3.11 0-5.75-2.1-6.69-4.93H1.3v3.09C3.26 21.3 7.3 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.31 14.31c-.24-.72-.38-1.49-.38-2.28s.14-1.56.38-2.28V6.66H1.3A11.98 11.98 0 0 0 0 12.03c0 1.93.46 3.76 1.3 5.37z"
    />
    <path
      fill="#EA4335"
      d="M12 4.77c1.77 0 3.35.6 4.6 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0 7.3 0 3.26 2.7 1.3 6.66l4.01 3.09C6.25 6.92 8.89 4.77 12 4.77z"
    />
  </svg>
);

export const GoogleAuthButton = ({ onClick, isLoading, label = "Continue with Google" }: GoogleAuthButtonProps) => {
  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="w-full gap-2 border-customgreys-darkGrey bg-customgreys-secondarybg text-white-100 hover:bg-customgreys-darkerGrey"
      onClick={onClick}
      disabled={isLoading}
    >
      <GoogleIcon />
      {isLoading ? "Redirecting..." : label}
    </Button>
  );
};
