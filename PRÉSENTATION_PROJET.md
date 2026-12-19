# Présentation du Projet FTTH

## 📋 Vue d'ensemble

**Projet :** Système de Gestion FTTH (Fiber To The Home)

Le projet FTTH est une solution complète pour la gestion des services de fibre optique destinée aux particuliers. Il se compose de deux applications principales :

- **Application Mobile Flutter** : Pour les clients finaux
- **Backoffice React** : Pour l'administration et la gestion

---

## 🎯 Objectifs du Projet

- Faciliter la souscription aux services FTTH
- Gérer efficacement les demandes d'installation
- Assurer un suivi optimal des incidents
- Centraliser la gestion administrative
- Offrir une expérience utilisateur fluide et moderne

---

## 🏗️ Architecture Technique

### Application Mobile (Flutter)

**Technologies utilisées :**
- **Framework** : Flutter (SDK 3.9.2+)
- **Backend** : Supabase (authentification, base de données, stockage)
- **Géolocalisation** : Geolocator
- **Cartes** : Flutter Map avec latlong2
- **State Management** : GetX
- **Internationalisation** : Flutter Localizations + intl

**Fonctionnalités principales :**
- Authentification sécurisée des utilisateurs
- Soumission de demandes de service FTTH
- Suivi des demandes en temps réel
- Géolocalisation et carte interactive
- Upload de documents et photos
- Notifications et alertes
- Interface multilingue

### Backoffice (React)

**Technologies utilisées :**
- **Framework** : React 18.2.0
- **Styling** : Tailwind CSS
- **Routing** : React Router DOM
- **Cartes** : React Leaflet
- **Graphiques** : Chart.js + React ChartJS-2
- **Internationalisation** : i18next + react-i18next
- **PDF** : jsPDF + jsPDF-AutoTable
- **Excel** : XLSX + JSZip
- **Backend** : Supabase (via @supabase/supabase-js)

**Fonctionnalités principales :**
- Tableau de bord avec statistiques et KPIs
- Gestion des demandes de service FTTH
- Gestion des factures et paiements
- Gestion des incidents techniques
- Gestion des utilisateurs et rôles
- Carte de couverture GeoJSON interactive
- Génération de rapports (PDF/Excel)
- Support multilingue (Français/Arabe)
- Mode sombre/clair

---

## 🗄️ Architecture Base de Données (Supabase)

**Structure :**
- **Migrations** : 32 fichiers de migration pour la structure de la base
- **Functions** : Fonctions serverless pour la logique métier
  - Reset PIN
  - Autres fonctions métier spécifiques

**Tables principales :**
- Utilisateurs et authentification
- Demandes de service
- Factures et paiements
- Incidents
- Zones de couverture

---

## 📊 Fonctionnalités Détaillées

### Pour les Clients (Application Mobile)

1. **Inscription et Connexion**
   - Authentification sécurisée via Supabase
   - Récupération de mot de passe/PIN

2. **Demande de Service**
   - Formulaire de demande détaillé
   - Upload de justificatifs
   - Géolocalisation automatique

3. **Suivi de Demande**
   - Statut en temps réel
   - Historique des étapes
   - Notifications de progression

4. **Support**
   - Signalement d'incidents
   - Communication avec le support

### Pour les Administrateurs (Backoffice)

1. **Tableau de Bord**
   - Statistiques en temps réel
   - Graphiques de performance
   - Indicateurs clés (KPIs)

2. **Gestion des Demandes**
   - Liste des demandes avec filtres
   - Traitement et validation
   - Export des données

3. **Gestion Financière**
   - Facturation
   - Suivi des paiements
   - Rapports financiers

4. **Gestion Technique**
   - Cartographie des zones
   - Suivi des incidents
   - Planification des installations

5. **Administration**
   - Gestion des utilisateurs
   - Configuration du système
   - Rapports et exports

---

## 🎨 Interface Utilisateur

### Design Principles
- Interface moderne et intuitive
- Responsive design (mobile, tablette, desktop)
- Accessibilité (WCAG compliant)
- Mode sombre/clair
- Support RTL (pour l'arabe)

### Expérience Utilisateur
- Navigation fluide
- Feedback visuel immédiat
- Chargements animés
- Messages d'erreur clairs
- Notifications toast

---

## � Captures d'écran de l'Application

### Application Mobile Flutter

<div style="display: flex; flex-wrap: wrap; gap: 20px; justify-content: center;">

![Capture 1](diagramme/IMAGE%201.jpg)

![Capture 2](diagramme/IMAGE%202.jpg)

![Capture 3](diagramme/IMAGE%203.jpg)

</div>

### Backoffice React

<div style="display: flex; flex-wrap: wrap; gap: 20px; justify-content: center;">

![Capture 4](diagramme/IMAGE%204.jpg)

![Capture 5](diagramme/IMAGE%205.jpg)

</div>

---

## � Circuit d'Abonnement

### Diagramme de Cas d'Utilisation - Abonnement

![Use case abonnement](diagramme/usecase_abonnement.png)

*Ce diagramme illustre les différents cas d'utilisation liés au processus d'abonnement et les interactions entre les utilisateurs (clients, administrateurs) et le système FTTH.*

### Diagramme de Séquence - Processus d'Abonnement

![Diagramme de séquence abonnement](diagramme/seq_abonnement.png)

*Ce diagramme montre le flux d'interactions entre les différents acteurs (client, application mobile, backoffice, base de données) lors du processus complet d'abonnement.*

### Diagrammes de Séquence Détaillés

<div style="display: flex; flex-wrap: wrap; gap: 20px; justify-content: center;">

![Séquence 2](diagramme/sequence%202.png)

![Séquence 3](diagramme/sequence%203.png)

</div>

*Compléments du diagramme de séquence principal montrant les étapes techniques détaillées et les validations à chaque étape du processus.*

**Étapes du Circuit d'Abonnement :**

1. **Inscription du client** via l'application mobile
2. **Soumission de la demande** avec documents justificatifs
3. **Validation automatique** des données et géolocalisation
4. **Traitement par l'administrateur** dans le backoffice
5. **Planification de l'installation** par l'équipe technique
6. **Confirmation et notification** au client
7. **Suivi en temps réel** de l'avancement
8. **Activation du service** après installation

---

## �🔒 Sécurité

- Authentification via Supabase Auth
- JWT tokens pour les sessions
- RBAC (Role-Based Access Control)
- Validation des données côté client et serveur
- Communications HTTPS
- Protection contre les attaques courantes (XSS, CSRF)

---

## 🚀 Déploiement

### Application Mobile
- **Android** : APK via build Flutter
- **iOS** : IPA via build Flutter
- **Backend** : Supabase Cloud

### Backoffice
- **Build** : `npm run build`
- **Hosting** : Tout service de static hosting (Vercel, Netlify, etc.)
- **Backend** : Supabase Cloud

---

## 📱 Comptes de Test

Des comptes de démonstration sont disponibles pour le backoffice. Les identifiants sont communiqués séparément et ne figurent pas dans ce document.

---

## 🔧 Technologies Clés

| Catégorie | Mobile | Backoffice |
|-----------|--------|------------|
| Framework | Flutter | React |
| Langage | Dart | JavaScript/TypeScript |
| Backend | Supabase | Supabase |
| State Management | GetX | React Context |
| Cartes | Flutter Map | React Leaflet |
| Internationalisation | intl | i18next |
| Styling | Material Design | Tailwind CSS |

---

## 📈 Perspectives d'Avenir

- Intégration de paiement mobile
- Notifications push avancées
- Analytics et reporting avancé
- Intégration avec des systèmes tiers (ERP, CRM)
- Application web pour les clients
- Chatbot pour le support client

---

## 👥 Équipe et Développement

Ce projet a été développé dans le cadre d'un projet de fin d'études (PFE) avec pour objectif de fournir une solution moderne et efficace pour la gestion des services FTTH.

---

## 📞 Contact

Pour plus d'informations sur ce projet, n'hésitez pas à contacter l'équipe de développement.

---

*Document généré le 23 Juin 2026*
