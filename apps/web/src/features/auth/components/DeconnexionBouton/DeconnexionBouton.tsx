import { deconnecterAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/Button";

export function DeconnexionBouton() {
  return (
    <form action={deconnecterAction}>
      <Button type="submit" variant="ghost" size="sm">
        Se déconnecter
      </Button>
    </form>
  );
}
