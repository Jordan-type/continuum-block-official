"use client";

import CoursePreview from "@/components/CoursePreview";
import BootcampCheckoutPreview from "@/components/BootcampCheckoutPreview";
import Loading from "@/components/Loading";
import { useCurrentCourse } from "@/hooks/useCurrentCourse";
import { useSearchParams } from "next/navigation";
import React from "react";
import SignUpComponent from "@/components/SignUp";
import SignInComponent from "@/components/SignIn";
import { useCheckoutNavigation } from "@/hooks/useCheckoutNavigation";

const CheckoutDetailsPage = () => {
  const { type } = useCheckoutNavigation();
  const { course: selectedCourse, isLoading, isError } = useCurrentCourse();
  const searchParams = useSearchParams();
  const showSignUp = searchParams.get("showSignUp") === "true";

  if (isLoading) return <Loading />;
  if (isError) return <div>Failed to fetch course data</div>;
  if (!selectedCourse) return <div>Course not found</div>;

  return (
    <div className="checkout-details">
      <div className="checkout-details__container">
        <div className="checkout-details__preview">
          {type === "bootcamp" ? (
            <BootcampCheckoutPreview course={selectedCourse} />
          ) : (
            <CoursePreview course={selectedCourse} />
          )}
        </div>

        <div className="checkout-details__options">
          <div className="checkout-details__guest">
            <h2 className="checkout-details__title">Sign in to continue</h2>
            <p className="checkout-details__subtitle">
              Sign in or create an account to complete your {type === "bootcamp" ? "bootcamp" : "course"} enrollment.
            </p>
          </div>

          <div className="checkout-details__auth">
            {showSignUp ? <SignUpComponent /> : <SignInComponent />}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutDetailsPage;
