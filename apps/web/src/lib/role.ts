import "server-only";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

type Export = { adhesions: { structure_id: string; role_code: string }[] };

/** Le membre est-il dirigeant dans la structure courante ? */
export async function estDirigeant(): Promise<boolean> {
  const structureId = await structureCourante();
  const { adhesions } = await apiFetch<Export>("/moi/export", { jeton: await jetonAcces() });

  return adhesions.some((a) => a.structure_id === structureId && a.role_code === "dirigeant");
}
