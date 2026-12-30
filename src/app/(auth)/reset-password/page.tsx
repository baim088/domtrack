import type { Metadata } from "next";
import { ResetPasswordForm } from "@/features/auth/components/password-forms";

export const metadata: Metadata = {
  title: "Atur Ulang Kata Sandi",
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
