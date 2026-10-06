import { getAdmin } from "@/server/auth/admin";
import { errorResponse, AppError } from "@/server/errors";
import { storeImage } from "@/server/storage";

/** POST multipart/form-data: file, folder → { url } */
export async function POST(req: Request) {
  try {
    if (!(await getAdmin())) throw new AppError("UNAUTHORIZED");
    const form = await req.formData();
    const file = form.get("file");
    const folder = String(form.get("folder") ?? "misc");
    if (!(file instanceof File)) throw new AppError("VALIDATION", "Fayl tanlanmagan");
    const url = await storeImage(file, folder === "doctors" || folder === "services" ? folder : "misc");
    return Response.json({ url });
  } catch (err) {
    return errorResponse(err);
  }
}
