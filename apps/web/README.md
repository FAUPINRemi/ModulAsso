# apps/web

Front public d'Alvéo : une seule application Next.js pour le bureau et le mobile (PWA).

## Lancer

```
cp .env.example .env.local
npm install
npm run dev
```

Ouvre http://localhost:3000. Pour l'instant seule la page `/connexion` (provisoire) existe :
les pages sont redéveloppées étape par étape sur l'API (voir `docs/plan-demarrage.md`).

## Ce qui est déjà là

- `src/components/` : composants partagés (ui, forms, data, feedback, layout, calendar, dashboard).
- `src/lib/` : config, cookies, dates, device, cx.
- `src/proxy.ts` : session demandée et choix bureau/mobile.
- `src/app/globals.css` : la charte (tokens Tailwind).

## Vue bureau ou mobile

`src/proxy.ts` choisit la vue (cookie `vue`, sinon appareil). Les pages mobiles sont sous `/m`.
Next 16 appelle `proxy` ce que le document d'architecture nomme `middleware` : même rôle.
