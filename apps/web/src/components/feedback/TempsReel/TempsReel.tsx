"use client";

import { Bell, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { LienVue } from "@/components/layout/Vue";

/** Événements poussés par le service temps réel (apps/realtime). */
export const EVENEMENT_MESSAGE = "alveo:message";

type NotificationRecue = { id: string; titre: string; contenu: string | null; lien: string | null };

/**
 * Connexion socket.io de la session (cookie httpOnly envoyé par le navigateur).
 * Un événement (message, conversation, notification, maj) rafraîchit les données serveur (pastilles, listes, agenda, stock) et le fil ouvert reçoit ses messages
 * par un CustomEvent. Une notification s'affiche quelques secondes en haut de l'écran.
 */
export function TempsReel() {
  const router = useRouter();
  const [annonce, setAnnonce] = useState<NotificationRecue | null>(null);
  const minuteur = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    // WebSocket d'abord (pas d'aller-retour en polling), polling en secours.
    const socket = io({ path: "/socket.io", withCredentials: true, transports: ["websocket", "polling"] });
    let attente: ReturnType<typeof setTimeout> | undefined;
    let relance: ReturnType<typeof setTimeout> | undefined;
    let dejaConnecte = false;

    // Plusieurs événements rapprochés : un seul rafraîchissement.
    const rafraichir = () => {
      clearTimeout(attente);
      attente = setTimeout(() => router.refresh(), 150);
    };

    // Après une coupure, on rattrape ce qui est arrivé pendant ce temps.
    socket.on("connect", () => {
      if (dejaConnecte) rafraichir();
      dejaConnecte = true;
    });

    socket.on("message", (donnees) => {
      window.dispatchEvent(new CustomEvent(EVENEMENT_MESSAGE, { detail: donnees }));
      rafraichir();
    });
    socket.on("conversation", rafraichir);
    // Une donnée de la structure a changé (événement, dispo, tâche, stock, groupe, membre...).
    socket.on("maj", rafraichir);
    socket.on("notification", (n: NotificationRecue) => {
      setAnnonce(n);
      clearTimeout(minuteur.current);
      minuteur.current = setTimeout(() => setAnnonce(null), 6000);
      rafraichir();
    });
    // Jeton expiré : la prochaine navigation le renouvelle, on retente plus tard.
    socket.on("connect_error", () => {
      clearTimeout(relance);
      relance = setTimeout(() => socket.connect(), 10_000);
    });

    return () => {
      clearTimeout(attente);
      clearTimeout(relance);
      clearTimeout(minuteur.current);
      socket.disconnect();
    };
  }, [router]);

  if (!annonce) return <div aria-live="polite" className="sr-only" />;

  return (
    <div aria-live="polite" className="fixed inset-x-0 top-3 z-50 mx-auto w-[min(420px,calc(100%-24px))]">
      <div className="flex items-start gap-3 rounded-2xl border border-line bg-card p-3 shadow-[0_6px_20px_rgb(13_42_47/0.16)]">
        <span aria-hidden className="flex size-10 flex-none items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <Bell className="size-5" />
        </span>
        <LienVue href={annonce.lien ?? "/notifications"} onClick={() => setAnnonce(null)} className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold text-ink">{annonce.titre}</span>
          {annonce.contenu && <span className="block truncate text-sm text-muted">{annonce.contenu}</span>}
        </LienVue>
        <button type="button" aria-label="Fermer" onClick={() => setAnnonce(null)} className="flex size-9 flex-none items-center justify-center rounded-lg text-muted hover:bg-off-soft">
          <X className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
