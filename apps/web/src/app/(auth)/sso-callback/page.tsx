"use client";

import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";
import AuthShell from "@/components/auth/AuthShell";

export default function SSOCallbackPage() {
  return (
    <AuthShell>
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold text-white-100">Signing you in...</h1>
        <p className="text-sm text-customgreys-dirtyGrey">
          Please wait while we finish connecting your account.
        </p>
      </div>
      <AuthenticateWithRedirectCallback
        signInFallbackRedirectUrl="/user/courses"
        signUpFallbackRedirectUrl="/user/courses"
      />
    </AuthShell>
  );
}
