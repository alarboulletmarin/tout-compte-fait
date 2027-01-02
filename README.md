# Tout Compte Fait

**Qui vire combien sur le compte joint.** Tout Compte Fait répartit les charges fixes d'un foyer de deux personnes au prorata de leurs revenus, et dit à chacun le montant exact à virer sur le compte joint.

Gratuit, sans compte, sans serveur, sans pistage. Les données restent sur l'appareil.

→ [toutcomptefait.xyz](https://toutcomptefait.xyz)

<p>
  <img src="docs/captures/mobile-clair.webp" width="260" alt="Écran Mois en thème clair, janvier 2027 : Lui vire 765,62 € et Elle 665,67 € sur le compte joint avant le 5, puis les prélèvements jour par jour.">
  <img src="docs/captures/charges-clair.webp" width="260" alt="Écran Charges fixes : les charges regroupées par compte payeur, total 1 628,27 € par mois.">
  <img src="docs/captures/mobile-sombre.webp" width="260" alt="Écran Mois en thème sombre.">
</p>

<img src="docs/captures/desktop-clair.webp" alt="Tableau de bord sur ordinateur : virements du mois, répartition, détail du calcul et prélèvements jour par jour.">

## Ce que fait l'app

- **Au prorata, pas moitié-moitié.** Chacun participe selon son revenu net ; si un revenu manque ou vaut 0, la répartition passe à 50 / 50 et l'app le dit.
- **Chaque euro justifié.** Le détail montre la part de chacun, ce qu'il paie déjà depuis son compte, et ce qu'il lui reste à virer.
- **Charges mensuelles, trimestrielles ou annuelles**, payées depuis le joint ou depuis le compte de l'un des deux.
- **Mois par mois.** Chaque charge peut avoir sa date : l'app dit avant quel jour virer, ce qui tombe et quand, et montre l'année entière. Un montant peut changer à partir d'un mois choisi.
- **Remboursement direct** quand l'un paie déjà plus que sa part : il ne vire rien, l'autre vire le joint et le rembourse.
- **Mes comptes.** Chacun peut décrire ses propres comptes (courants, épargne, placements) : l'app reprend son revenu, ses charges du foyer et son virement au joint, puis dit quoi virer d'un compte à l'autre, ce qui reste, et où en sont ses objectifs d'épargne.
- **Récap à envoyer** par message, export et import d'un simple fichier JSON.
- **Hors ligne et installable** (PWA), en français et en anglais, thèmes clair et sombre, du téléphone à l'ordinateur.

## Le calcul

Tout est calculé en centimes entiers, sans virgule flottante :

1. chaque charge est ramenée à son équivalent mensuel, et leur somme donne le total **T** ;
2. la part de chacun vaut son revenu divisé par la somme des deux ;
3. le dû de chacun vaut `T × part`, arrondi au centime par la méthode du plus fort reste, pour que les deux dûs fassent exactement T ;
4. le virement vaut le dû moins ce que chacun paie déjà depuis son compte.

La somme des virements est toujours égale aux charges payées par le joint. Cet invariant est vérifié par des tests de propriété sur des milliers de foyers aléatoires (`src/domain/split.test.ts`).

## Mes comptes

Un mouvement va d'un compte à un autre, ou de ou vers l'extérieur. Ce qu'il est se déduit du compte d'arrivée : vers l'extérieur, une dépense ; vers un compte d'épargne ou un PEA, de l'argent mis de côté. Le compte principal vire aux autres comptes courants exactement ce qui en part (`src/domain/personal.ts`).

## Vie privée

Aucun compte, aucun serveur, aucune mesure d'audience. Les données vivent dans IndexedDB, sur l'appareil ; elles n'en sortent que si vous exportez un fichier, envoyez le récap ou les passez à un autre appareil par code QR (d'écran à caméra, sans réseau). « Mes comptes » sont gardés à part du foyer : le récap ne les montre jamais, un export ou un envoi ne les joint que si vous le demandez.

## Développement

```bash
pnpm install
pnpm dev          # http://localhost:5173 (landing) et /app (l'app)
pnpm test         # Vitest
pnpm lint && pnpm typecheck
pnpm build && pnpm preview   # build de production, servi avec les en-têtes de vercel.json
```

Vite, React et TypeScript strict ; CSS pur ; IndexedDB via `idb` ; codes QR via `qrcode-generator` et `jsqr` ; `vite-plugin-pwa`. Polices Geist et Martian Mono, auto-hébergées.

| Dossier                         | Rôle                                                         |
| ------------------------------- | ------------------------------------------------------------ |
| `src/domain`                    | Calcul pur, sans React ni navigateur                         |
| `src/storage`                   | IndexedDB, export et import validés, synchro QR, préférences |
| `src/i18n`                      | Français, anglais, formatage et lecture des montants         |
| `src/ui`                        | Design system : tokens, composants, icônes                   |
| `src/screens`                   | Écrans de l'app                                              |
| `index.html` · `app/index.html` | Landing (première visite) · app sous `/app`                  |

Le cahier des charges de la v1 est dans [`REFONTE-V1.md`](REFONTE-V1.md), les maquettes dans `design/maquettes/`.

## Licence

[AGPL-3.0](LICENSE). L'ancienne version de l'app est archivée sur la branche `legacy`.
