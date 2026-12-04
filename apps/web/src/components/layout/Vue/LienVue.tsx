"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useCheminVue } from "./Vue";

/** Lien écrit sans /m : il pointe vers la même vue que la page courante (évite un détour par le proxy). */
export function LienVue({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const chemin = useCheminVue();
  return <Link href={chemin(href)} {...rest} />;
}
