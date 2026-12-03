import { LogoMark } from "./Logo";

/** En-tête des écrans d'accueil (maquettes M-Bienvenue, M-Connexion) : pastille + nom. */
export function MarqueAlveo() {
  return (
    <div className="flex items-center gap-2.5">
      <span aria-hidden className="flex size-11 items-center justify-center rounded-[14px] bg-brand-600 text-2xl text-white">
        <LogoMark />
      </span>
      <span className="text-[22px] font-bold text-ink">Alvéo</span>
    </div>
  );
}
