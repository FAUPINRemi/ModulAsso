import "server-only";
import { config } from "@/lib/config";

export class ApiError extends Error {
  constructor(public readonly statut: number, message: string) {
    super(message);
  }
}

/** Seul endroit qui construit une URL vers l'API : les appels passent par ici. */
export async function apiFetch<T>(
  chemin: string,
  options: { methode?: string; corps?: unknown; jeton?: string; structureId?: string } = {},
): Promise<T> {
  const reponse = await fetch(`${config.apiUrl}${chemin}`, {
    method: options.methode ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.jeton ? { Authorization: `Bearer ${options.jeton}` } : {}),
      ...(options.structureId ? { "X-Structure": options.structureId } : {}),
    },
    body: options.corps !== undefined ? JSON.stringify(options.corps) : undefined,
    cache: "no-store",
  });

  if (!reponse.ok) {
    const corps = await reponse.json().catch(() => null);
    throw new ApiError(reponse.status, corps?.message ?? "Erreur de l'API.");
  }
  if (reponse.status === 204) return undefined as T;

  return reponse.json();
}
