import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export default async function AdminLoginPage() {
    const isAuth = await isAdminAuthenticated();
    if (isAuth) {
        redirect("/admin");
    }

    return <AdminLoginForm />;
}
