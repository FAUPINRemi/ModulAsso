"use client";

import { Search, TriangleAlert } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LienVue } from "@/components/layout/Vue";
import { cx } from "@/lib/cx";
import { Quantite } from "./Quantite";
import { aRacheter, nombre, perimeBientot, peremption, type Produit } from "./types";

/** Maquettes M-Stock (deux listes) et B-Stock (bandeau et tableau), avec recherche. */
export function StockListe({ produits }: { produits: Produit[] }) {
  const mobile = usePathname().startsWith("/m");
  const [recherche, setRecherche] = useState("");
  const [copie, setCopie] = useState(false);
  const q = recherche.trim().toLocaleLowerCase("fr");
  const visibles = produits.filter((p) => p.nom.toLocaleLowerCase("fr").includes(q));
  const bas = produits.filter(aRacheter);

  const copier = async () => {
    await navigator.clipboard?.writeText(bas.map((p) => `- ${p.nom}`).join("\n"));
    setCopie(true);
  };
  const lien = (p: Produit, gras: boolean) => (
    <LienVue href={`/stock/${p.id}`} className={cx("text-base text-ink hover:text-brand-700 hover:underline", gras && "font-bold")}>{p.nom}</LienVue>
  );
  const champ = (
    <label className="flex min-h-12 max-w-[420px] flex-1 items-center gap-2.5 rounded-[14px] border border-line-strong bg-card px-3.5 text-muted focus-within:outline-2 focus-within:outline-brand-600">
      <Search className="size-5 flex-none" aria-hidden />
      <span className="sr-only">Chercher un produit</span>
      <input type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Chercher un produit" className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none" />
    </label>
  );
  const vide = q && visibles.length === 0 && <p className="text-[15px] text-muted">Aucun produit ne correspond à « {recherche} ».</p>;

  if (mobile) {
    const ligne = (p: Produit) => (
      <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2.5 pr-2 pl-3">
        <div>
          {lien(p, aRacheter(p))}
          <p className={cx("text-sm", aRacheter(p) ? "text-maybe-strong" : "text-muted")}>
            {aRacheter(p) ? `Reste ${nombre(p.quantite)} ${p.unite} · minimum ${nombre(p.seuil_alerte)}` : p.unite}
          </p>
        </div>
        <Quantite id={p.id} nom={p.nom} quantite={nombre(p.quantite)} bas={aRacheter(p)} />
      </li>
    );
    const liste = (titre: string, items: Produit[], ton: string) =>
      items.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className={cx("text-[15px] font-bold", ton)}>{titre}</h2>
          <ul className="rounded-2xl border border-line bg-card [&>li+li]:border-t [&>li+li]:border-line">{items.map(ligne)}</ul>
        </section>
      );
    return (
      <div className="flex flex-col gap-4">
        {champ}
        {liste(`À racheter · ${visibles.filter(aRacheter).length}`, visibles.filter(aRacheter), "text-maybe-strong")}
        {liste("En stock", visibles.filter((p) => !aRacheter(p)), "text-muted")}
        {vide}
        <p className="text-sm text-muted">Touchez − quand vous prenez un produit. Sous le minimum, il passe dans « À racheter » et le bureau est prévenu.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {bas.length > 0 && (
        <section className="flex flex-wrap items-center gap-4 rounded-[20px] bg-maybe-soft px-5 py-4 text-maybe-strong">
          <TriangleAlert className="size-6 flex-none" aria-hidden />
          <p className="flex-1 text-base">
            <strong>{bas.length} produit{bas.length > 1 ? "s" : ""} à racheter :</strong> {bas.map((p) => p.nom.toLocaleLowerCase("fr")).join(", ")}
          </p>
          <button type="button" onClick={copier} className="min-h-11 rounded-xl border-[1.5px] border-maybe-strong px-4 text-[15px] font-bold hover:bg-card">
            {copie ? "Liste copiée" : "Copier la liste de courses"}
          </button>
        </section>
      )}
      <div className="flex">{champ}</div>
      {vide || (
        <div className="overflow-x-auto rounded-[20px] border border-line bg-card">
          <table className="w-full border-collapse text-left text-[15px]">
            <caption className="sr-only">Produits en stock</caption>
            <thead className="bg-canvas text-sm text-muted">
              <tr>
                <th scope="col" className="px-5 py-3 font-bold">Produit</th>
                <th scope="col" className="px-3 py-3 font-bold">Péremption</th>
                <th scope="col" className="px-3 py-3 font-bold">Minimum</th>
                <th scope="col" className="w-44 px-3 py-3 font-bold">Quantité</th>
                <th scope="col" className="px-5 py-3 font-bold">État</th>
              </tr>
            </thead>
            <tbody>
              {[...visibles].sort((a, b) => Number(aRacheter(b)) - Number(aRacheter(a))).map((p) => (
                <tr key={p.id} className="border-t border-line">
                  <td className="px-5 py-2.5">{lien(p, true)}<span className="block text-sm text-muted">{p.unite}</span></td>
                  <td className={cx("px-3 py-2.5", perimeBientot(p.prochaine_peremption) ? "font-bold text-maybe-strong" : "text-off-strong")}>{peremption(p.prochaine_peremption)}</td>
                  <td className="px-3 py-2.5 text-off-strong">{nombre(p.seuil_alerte)}</td>
                  <td className="px-3 py-1.5"><Quantite id={p.id} nom={p.nom} quantite={nombre(p.quantite)} bas={aRacheter(p)} /></td>
                  <td className="px-5 py-2.5">
                    <span className={cx("rounded-full px-3 py-1 text-sm font-bold", aRacheter(p) ? "bg-maybe-soft text-maybe-strong" : "bg-ok-soft text-ok-strong")}>
                      {aRacheter(p) ? "À racheter" : "Suffisant"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-sm text-muted">Chaque changement de quantité est noté avec la personne et l&apos;heure.</p>
    </div>
  );
}
