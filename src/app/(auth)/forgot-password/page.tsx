import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/features/auth/components/password-forms";

export const metadata: Metadata = {
  title: "Lupa Kata Sandi",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
