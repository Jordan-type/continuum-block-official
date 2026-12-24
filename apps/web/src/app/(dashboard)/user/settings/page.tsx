"use client";

import SharedNotificationSettings from "@/components/SharedNotificationSettings";
import { DeleteConfirmationDialog } from "@/components/DeleteConfirmationDialog";
import { Button } from "@/components/ui/button";
import { useDeleteUserMutation } from "@/state/api";
import { useClerk, useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import React from "react";

const UserSettings = () => {
  const { user } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();
  const [deleteUser, { isLoading: isDeleting }] = useDeleteUserMutation();

  const handleDeleteAccount = async () => {
    if (!user) return;
    try {
      await deleteUser(user.id).unwrap();
      await signOut();
      router.push("/");
    } catch (err) {
      toast.error("Failed to delete account. Please try again.");
    }
  };

  return (
    <div className="w-3/5 space-y-10">
      <SharedNotificationSettings
        title="User Settings"
        subtitle="Manage your user notification settings"
      />

      <div className="border-t border-customgreys-darkGrey pt-6">
        <h2 className="text-lg font-semibold text-white-100">Danger Zone</h2>
        <p className="mt-1 text-sm text-customgreys-dirtyGrey">
          Permanently delete your account and all associated data. This cannot be undone.
        </p>
        <DeleteConfirmationDialog
          itemType="account"
          itemTitle={user?.fullName || user?.primaryEmailAddress?.emailAddress || "your"}
          onConfirm={handleDeleteAccount}
          triggerButton={
            <Button variant="outline" className="mt-4 border-red-600 text-red-500 hover:bg-red-600 hover:text-white" disabled={isDeleting}>
              {isDeleting ? "Deleting..." : "Delete Account"}
            </Button>
          }
        />
      </div>
    </div>
  );
};

export default UserSettings;
