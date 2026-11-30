# Calendrier de l'Avent 2026

Application web statique (HTML/CSS/JavaScript) avec Supabase pour la base de données, l'authentification et le stockage des images. L'interface publique ne demande aucun compte. L'administration est disponible dans `/admin/`.

## 1. Prérequis et coûts

- Un compte GitHub et un dépôt public ou privé avec GitHub Pages activé.
- Un projet Supabase sur l'offre gratuite.
- Aucun serveur personnel ni clé secrète dans le navigateur.

Les quotas gratuits et conditions des fournisseurs peuvent évoluer. Vérifie les limites en vigueur avant publication. Le projet utilise uniquement la clé publique `anon`/`publishable` de Supabase dans le navigateur ; la clé `service_role` ne doit jamais être ajoutée au dépôt.

## 2. Configurer Supabase

1. Crée un projet sur https://supabase.com/.
2. Dans **SQL Editor**, colle et exécute `supabase/schema.sql`.
3. Dans **Project Settings > API**, récupère l'URL du projet et la clé `anon`/`publishable`.
4. Duplique `js/config.example.js` sous le nom `js/config.js`, puis renseigne :

```js
export const SUPABASE_URL = 'https://xxxx.supabase.co';
export const SUPABASE_ANON_KEY = 'ta-cle-publique-anon-ou-publishable';
```

La clé publique est prévue pour le navigateur. Les règles RLS et les fonctions SQL limitent les données accessibles. Ne publie jamais la clé `service_role`.

## 3. Créer le compte administrateur

1. Dans Supabase, ouvre **Authentication > Users** et crée/invite l'adresse e-mail qui administrera le calendrier.
2. Copie l'UUID de cet utilisateur.
3. Dans SQL Editor, exécute :

```sql
insert into public.admin_users (user_id)
values ('UUID-COPIÉ-DEPUIS-AUTH-USERS');
```

4. Ouvre `https://TON-SITE/admin/` et connecte-toi avec cette adresse et son mot de passe.

La page `/admin/` n'affiche aucun lien depuis le calendrier public. La confidentialité repose sur Supabase Auth et les règles RLS, pas sur le caractère discret de l'URL.

## 4. Publier sur GitHub Pages

1. Crée un dépôt GitHub et ajoute le contenu de ce dossier à la racine du dépôt.
2. Vérifie que `index.html`, `admin/`, `css/`, `js/`, `assets/` et `supabase/` sont à la racine.
3. Dans **Settings > Pages**, sélectionne **Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`.
4. Enregistre et attends la fin du déploiement.
5. Ouvre l'URL GitHub Pages. Vérifie également `/admin/`.

GitHub Pages peut publier le dépôt sous un chemin de type `/nom-du-depot/`. Les chemins relatifs employés dans le projet sont prévus pour ce cas.

## 5. Gérer les surprises

Dans `/admin/`, connecte-toi puis sélectionne une porte.

- Choisis le type : message, photo, vidéo YouTube, énigme ou quiz.
- Renseigne le contenu et coche **Surprise prête à être publiée**.
- Clique sur **Enregistrer et publier**. La modification est immédiatement disponible pour les visiteurs lorsque la porte est déverrouillée.
- Pour une photo, importe un fichier JPG, PNG, WebP ou GIF de 8 Mo maximum. Il est stocké dans le bucket `surprise-images`.
- Pour une énigme, la réponse reste masquée jusqu'au clic du visiteur.
- Pour un quiz, saisis les réponses et coche la bonne réponse. Le retour correspondant est affiché après sélection.
- Pour supprimer le contenu, utilise **Supprimer le contenu**.

Le site public ne reçoit que les contenus marqués prêts et dont la date est arrivée. Une porte ouverte mais non renseignée affiche « La surprise se prépare encore ».

## 6. Mode test

Dans `/admin/`, choisis une date entre le 1er et le 24 décembre 2026 puis clique sur **Activer le test**. Le tableau indique le nombre de portes qui seraient ouvertes à cette date. La fonction de test est protégée par l'authentification et ne modifie jamais l'horloge du serveur ni le calendrier public. Clique sur **Revenir à la date réelle** pour quitter la simulation.

Le bouton **Prévisualiser** affiche le contenu actuellement saisi, même si sa date d'ouverture n'est pas arrivée. La prévisualisation reste privée.

## 7. Règle de déverrouillage

La fonction PostgreSQL `get_public_calendar()` calcule la date en `Europe/Paris` à partir de l'horloge serveur Supabase. Avant le 1er décembre, aucune porte n'est ouverte ; du 1er au 23, le numéro du jour détermine la dernière porte accessible ; à partir du 24 décembre, les 24 portes sont accessibles. Les portes restent accessibles après Noël.

## 8. Checklist avant lancement

- [ ] Le projet Supabase est créé et `schema.sql` a été exécuté sans erreur.
- [ ] `js/config.js` contient l'URL et la clé publique du bon projet.
- [ ] Le compte administrateur a été créé et son UUID ajouté dans `admin_users`.
- [ ] La connexion à `/admin/` fonctionne ; un visiteur anonyme ne peut pas accéder à l'administration.
- [ ] Les 24 portes sont présentes dans la table `doors`.
- [ ] Les fonctions `get_public_calendar()` et `admin_get_calendar(date)` répondent correctement.
- [ ] Une photo de test peut être importée et affichée.
- [ ] Les contenus texte, image, vidéo, énigme et quiz ont été prévisualisés.
- [ ] Les dates simulées du 30 novembre, du 1er, du 2, du 24 et du 25 décembre ont été vérifiées.
- [ ] Le site a été testé sur ordinateur, tablette et smartphone.
- [ ] Les préférences de réduction des animations sont respectées.
- [ ] Aucune clé `service_role` ni aucun mot de passe ne figure dans les fichiers publics.

## 9. Limites et points à vérifier

- Le calendrier public est protégé contre la modification de la date du terminal : l'accès public passe par une fonction PostgreSQL calculée côté serveur.
- Le mode test vérifie les dates d'ouverture dans l'administration et la prévisualisation permet de contrôler le rendu des contenus. Il ne reproduit pas encore toute la page publique dans un navigateur simulé.
- Le projet utilise un stockage public pour les images de surprises : toute personne connaissant l'URL d'une image publiée peut l'afficher. Ne téléverse pas de photo confidentielle.
- Les politiques RLS protègent la base et les écritures Storage. Ne désactive pas RLS.
- La connexion à Supabase nécessite un accès internet. En cas d'indisponibilité, le site affiche un message et ne peut pas charger les surprises.
