import { assoCourante } from "@/features/structure/mes-structures";
import { EnTeteClient, type EnTeteProps } from "./EnTeteClient";

/** En-tête de page : lit le nom de l'asso côté serveur, puis choisit la forme mobile ou ordinateur. */
export async function EnTetePage(props: Omit<EnTeteProps, "nomAsso">) {
  const { courante } = await assoCourante();
  return <EnTeteClient {...props} nomAsso={courante?.nom} />;
}
