import { revalidatePath } from "next/cache";

/**
 * Menyegarkan cache rute publik portal kelas (dan opsional /admin) setelah mutasi data.
 */
export function revalidatePortalRoutes(includeAdmin = false) {
    revalidatePath("/");
    revalidatePath("/jadwal");
    revalidatePath("/tugas");
    if (includeAdmin) {
        revalidatePath("/admin");
    }
}
