import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata = {
  title: "Register | Krishi Mitra",
};

export default function RegisterPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16">
      <RegisterForm />
    </div>
  );
}
