# Moov FTTH — application mobile (Flutter)

Application cliente FTTH de Moov Mauritel : vérification de couverture, souscription,
suivi du dossier jusqu'à l'activation, factures, services supplémentaires
(modem, transfert de ligne, IP publique, VoIP), changement de débit et dérangements.

Le backoffice du personnel se trouve dans `../react/frontend`.

## Prérequis

- Flutter 3.35 ou plus récent (Dart ≥ 3.9.2)
- Un projet Supabase avec les migrations de `supabase/migrations` appliquées

## Démarrer

```bash
flutter pub get
flutter run
```

L'URL et la clé publique (« anon ») Supabase sont dans `lib/app/configs/dev.dart`.

## Mettre à jour les dépendances

```bash
flutter pub upgrade            # versions compatibles avec pubspec.yaml
flutter pub outdated           # voir les nouvelles versions majeures
flutter analyze && flutter test
```

## Base de données (Supabase)

```bash
supabase link --project-ref <ref-du-projet>
supabase db push                         # applique les migrations 001 → 034
supabase functions deploy reset-pin      # réinitialisation du PIN par OTP
```

Migrations récentes importantes :

| Migration | Rôle |
|---|---|
| `033_secure_factures_payment.sql` | Seul le personnel peut modifier une facture ou la marquer payée |
| `034_backoffice_users_admin.sql` | Liste des comptes et gestion des rôles, réservées aux admins |
| `035_private_subscription_documents.sql` | Pièces d'identité et justificatifs privés (lecture : propriétaire + personnel) |
| `036` + `037` | Paiement des factures par justificatif ; lecture des factures limitée à l'utilisateur connecté |
| `038_realtime_backoffice.sql` | Temps réel pour le backoffice |

## Paiements côté client

Le client envoie une photo du reçu (abonnement, service, changement de débit
ou **facture**) depuis l'écran concerné (`showPaymentProofDialog`,
`PaymentService`). Il voit ensuite l'état du justificatif (en vérification,
validé, refusé avec le motif). Le personnel valide dans le backoffice ; la
validation fait avancer le dossier ou marque la facture payée.

Chaque abonnement affiche un suivi en 4 étapes (`SubscriptionProgress`) :
demande, paiement, intervention, ligne active.

## Structure

```
lib/
  main.dart                 thème Moov, initialisation Supabase/GetX
  app/
    configs/                configuration Supabase
    modules/<écran>/        bindings, controllers, views (architecture GetX)
    routes/                 routes de l'application
    services/               auth, stockage, notifications, brouillons de formulaires
    widgets/                composants partagés
supabase/
  migrations/               schéma, règles RLS, fonctions RPC
  functions/                fonctions Edge (reset-pin, seed-demo)
```

## Version web (espace client)

La même application tourne aussi dans un navigateur :
**https://moov-ftth-client.vercel.app** (projet Vercel `moov-ftth-client`,
dossier racine `ftth-main`).

- Vercel installe Flutter (`tool/vercel-install.sh`) puis lance
  `flutter build web` à chaque envoi sur `main` (`vercel.json`).
- Sur un grand écran, l'application garde une largeur de téléphone,
  centrée (`PhoneFrame` dans `lib/main.dart`).
- Les photos et justificatifs passent par `XFile` + `uploadBinary`
  (`StorageService`), ce qui fonctionne sur mobile comme sur le web.
- Page d'accueil, manifeste et icônes : dossier `web/`. L'application est
  installable depuis le navigateur (« Ajouter à l'écran d'accueil »).

En local : `flutter run -d chrome`.

## Compiler

```bash
flutter build apk --release    # Android
flutter build ipa              # iOS (sur macOS)
```
