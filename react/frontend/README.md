# Moov FTTH — backoffice (React)

Interface web du personnel Moov Mauritel pour le service FTTH : suivi des abonnements,
validation des paiements, factures, services supplémentaires, changements de débit,
dérangements, couverture, rapports et gestion des rôles.

## Démarrer

```bash
cp .env.example .env      # renseigner l'URL et la clé « anon » du projet Supabase
npm install
npm start                 # http://localhost:3000
```

## Commandes

| Commande | Effet |
|---|---|
| `npm start` | serveur de développement |
| `npm test` | tests (Jest + Testing Library) |
| `npm run build` | version de production dans `build/` |

## Accès

La connexion se fait avec un compte Supabase Auth dont le profil a le rôle `staff`
ou `admin` (table `profiles`). Un nouveau membre crée son compte via
« Créer un compte » ; un administrateur lui donne ensuite le rôle Personnel dans
**Utilisateurs**.

| Rôle | Pages |
|---|---|
| Personnel | Tableau de bord, Abonnements, Services, Changements de débit, Dérangements, Paiements, Factures, Rapports |
| Administrateur | Tout, plus Utilisateurs et Couverture |

## Pages

- **Tableau de bord** : indicateurs et graphiques calculés sur les données réelles.
- **Paiements** : justificatifs envoyés depuis l'app mobile, à valider ou rejeter.
  Valider un paiement fait avancer le dossier concerné.
- **Factures** : suivi, marquage « payée », annulation.
- **Rapports** : export Excel, CSV ou PDF des abonnements, factures, paiements et dérangements.
- **Utilisateurs** : liste des comptes et changement de rôle (admin).
- **Paramètres** : compte et changement de mot de passe.

Les notifications (cloche) listent les dossiers des 14 derniers jours qui
attendent une action. Elles se mettent à jour **en temps réel** (Supabase
Realtime, migration 038), tout comme le tableau de bord et les listes
Abonnements, Paiements et Factures.

Les listes Abonnements, Paiements et Factures ont un bouton **Exporter** (CSV
des lignes filtrées). Les documents des clients (pièce d'identité,
justificatif de domicile, preuves de paiement, photos d'incident) sont
**privés** : le backoffice les ouvre par lien signé valable 10 minutes.

L'interface est disponible en **français et en arabe** (de droite à gauche) ;
les textes des pages arabes sont dans `src/i18n/ar-pages.json` (clé = texte
français, fonction `tr()`).

## Structure

```
src/
  components/ui/       composants communs (cartes, badges, tableaux, fenêtres)
  components/Layout/   menu latéral, barre du haut, notifications
  pages/               une page par écran
  services/            accès Supabase
  utils/format.js      dates, montants MRU, libellés de statuts
  __tests__/           tests
```

## Base de données

Le backoffice a besoin des migrations du dossier `ftth-main/supabase/migrations`,
notamment `033` et `034`.

## Thème

Les couleurs Moov sont définies dans `tailwind.config.js` (`primary` = bleu,
`accent` = orange). Le logo est lu depuis `public/moov.png`.

## Mise en ligne sur Vercel

Le projet est prêt pour Vercel (`vercel.json`) : version React compilée, redirection de
toutes les pages vers l'application, et fonctions dans `api/`.

1. Sur [vercel.com/new](https://vercel.com/new), importez le dépôt GitHub du backoffice
   et choisissez **`react/frontend`** comme *Root Directory* si le dépôt contient tout
   le projet. Ou, depuis ce dossier : `npx vercel` puis `npx vercel --prod`.
2. Nom du projet : `moov-ftth` → adresse `https://moov-ftth.vercel.app`.
3. *Environment Variables* : `REACT_APP_SUPABASE_URL` et `REACT_APP_SUPABASE_ANON_KEY`
   (les mêmes que dans `.env`), puis **Deploy**.
4. Dans Supabase → *Authentication* → *URL Configuration* :
   - *Site URL* : `https://moov-ftth.vercel.app`
   - *Redirect URLs* : ajouter `https://moov-ftth.vercel.app/confirm-reset`
   (sinon le lien « mot de passe oublié » renverra vers localhost).

## API

| Adresse | Effet |
|---|---|
| `/api/pi?n=1000` | Les `n` premières décimales de π (9 par défaut, 100 000 max). Même format que l'ancienne API pi.vercel.app, qui ne répond plus. |
| `/api/speedtest?mb=2` | Contenu de test (décimales de π répétées, 4 Mo max, jamais en cache), utilisé par le **test de débit** de la page Paramètres. |

En local, `npm start` ne sert pas ces fonctions : utilisez `npx vercel dev` pour les tester.
