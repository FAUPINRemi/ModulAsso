import "server-only";

// Seul endroit qui lit la configuration et les secrets.
// Le reste du code importe `config` et ne touche jamais à process.env.
export const config = {
  apiUrl: process.env.API_URL ?? "http://api:8080",
  // Adresse publique du site : sert aux adresses de retour Google et Apple.
  publicUrl: (process.env.PUBLIC_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  isProd: process.env.NODE_ENV === "production",
} as const;
