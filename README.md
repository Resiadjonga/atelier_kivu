# L'Atelier Kivu — Partie 2

Boutique artisanale réalisée avec PostgreSQL, Node.js, Express et JavaScript. Le catalogue, la pièce vedette et les coups de cœur viennent de l'API; contact, newsletter et commandes sont enregistrés en base des données.

## Prérequis

- Node.js et npm
- PostgreSQL et pgAdmin 4

## Installation sur Windows

1. Dans pgAdmin, crée une base nommée `atelier_kivu` (clic droit sur **Databases** → **Create** → **Database**).
2. Sélectionne `atelier_kivu`, ouvre **Query Tool**, puis exécute `database/schema.sql` avec **F5**. Le script crée les tables et insère six produits répartis dans quatre catégories.
3. Ouvre un terminal dans le dossier du projet, puis installe les dépendances :

~~~powershell
npm install
~~~

4. Crée ton fichier local de connexion à partir du modèle :

Si `.env` n'existe pas encore, crée-le sans écraser un fichier déjà configuré.

PowerShell :

~~~powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
~~~

Git Bash :

~~~bash
if [ ! -f .env ]; then cp .env.example .env; fi
~~~

Si `.env` existe déjà, garde-le et vérifie ses paramètres sans publier son contenu. Renseigne le **rôle PostgreSQL** et son mot de passe dans ce fichier. Par exemple, si tu te connectes à pgAdmin avec le rôle `postgres`, garde `DB_USER=postgres`; remplace `DB_PASSWORD=change_me` par le mot de passe défini pour ce rôle. Le mot de passe principal de pgAdmin n'est pas forcément celui de PostgreSQL. Ne partage jamais `.env` et ne le committe pas.

5. Dans `.env`, remplace aussi `ADMIN_PASSWORD` par un mot de passe personnel avant le premier démarrage. Le serveur utilise `ADMIN_USERNAME` et `ADMIN_PASSWORD` pour la connexion à l'administration.

6. Depuis la racine du projet, démarre Express :

~~~powershell
npm start
~~~

7. Ouvre http://localhost:3000. En développement, `npm run dev` redémarre le serveur après un changement de fichier.

Le message de démarrage d'Express confirme seulement que le serveur est lancé. Si les produits ou catégories ne chargent pas, vérifie les paramètres `.env`, que PostgreSQL fonctionne, que la base existe et que `schema.sql` a été exécuté dans cette base.

## Routes principales

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/produits` | Catalogue; filtre optionnel `?categorie=Paniers` ou par identifiant |
| GET | `/api/produits?q=panier` | Recherche dans le nom et la description |
| GET | `/api/produits/:id` | Détail d'un produit; 404 s'il n'existe pas |
| POST | `/api/produits` | Ajoute un produit (session admin requise) |
| PUT | `/api/produits/:id` | Modifie un produit (session admin requise) |
| DELETE | `/api/produits/:id` | Supprime un produit (session admin requise; 409 si déjà commandé) |
| POST | `/api/admin/login` | Ouvre une session d'administration |
| POST | `/api/admin/logout` | Ferme la session d'administration |
| GET | `/api/produits/vedette` | Produit vedette |
| GET | `/api/produits/coups-de-coeur` | Jusqu'à quatre coups de cœur |
| GET | `/api/categories` | Catégories |
| POST | `/api/contact` | Enregistre un message (201) |
| POST | `/api/newsletter` | Inscrit un e-mail; 409 si déjà inscrit |
| POST | `/api/commandes` | Enregistre client, commande et lignes dans une transaction |
| GET | `/api/commandes/:id` | Détail protégé d'une commande avec client et lignes (jointure SQL) |
| GET | `/api/health` | Vérifie que le serveur Express répond |

Exemple de corps JSON pour une commande :

~~~json
{
  "nom": "Amina Kabila",
  "email": "amina@example.com",
  "telephone": "+243 000 000 000",
  "articles": [{ "produit_id": 1, "quantite": 1 }]
}
~~~

Le serveur calcule le total avec le prix en base, vérifie le stock, le décrémente dans la transaction et conserve le prix unitaire dans la ligne de commande. Les requêtes SQL utilisent des paramètres `$1`, `$2`, etc.

## Bonus : administration et détail des commandes

- Configure `ADMIN_USERNAME` et un mot de passe personnel fort dans `.env` avant de démarrer le serveur. Les valeurs de `.env.example` sont des exemples à remplacer.
- Ouvre http://localhost:3000/admin.html et connecte-toi pour ajouter, modifier ou supprimer un produit, ou consulter une commande. Les mutations de produits et `GET /api/commandes/:id` sont également protégés côté serveur. La session expire après huit heures.
- Le détail affiche le client, les articles et le total; si une commande n'a aucune ligne, il indique « Aucun achat dans cette commande. ».

## Organisation

- `database/schema.sql` : tables, contraintes et données initiales
- `server/index.js` : serveur Express et fichiers statiques
- `server/routes/` : routes de l'API
- `client/index.html`, `client/css/`, `client/js/` : vitrine et appels `fetch()`
- `.env.example` : modèle partageable sans secret
- `.env` : configuration locale ignorée par Git

## Démonstration

1. Démarre le serveur (`npm start`) et ouvre http://localhost:3000. Le catalogue est lu depuis PostgreSQL via `fetch()`.
2. Dans pgAdmin4, sélectionne `atelier_kivu` → **Tools → Query Tool** et exécute cette insertion. Elle ajoute un objet de démonstration dans la catégorie `Objets` sans modifier le code :

~~~sql
INSERT INTO produits(nom, description, prix, image_url, stock, categorie_id)
SELECT 'Objet démo Kivu', 'Ajouté depuis pgAdmin4 pour la démonstration.',
       19.90, '/assets/products/vase-sanaa.svg', 5, id
FROM categories
WHERE nom = 'Objets'
  AND NOT EXISTS (SELECT 1 FROM produits WHERE nom = 'Objet démo Kivu');
~~~

3. Actualise la page de la boutique. La galerie refait son appel API et affiche le produit ajouté; l’image utilise un fichier déjà présent dans le projet.
4. Envoie un message avec le formulaire de contact. Dans pgAdmin4, exécute la requête suivante pour montrer la ligne sauvegardée :

~~~sql
SELECT id, nom, email, message, created_at
FROM messages_contact
ORDER BY id DESC
LIMIT 10;
~~~

5. Montre aussi l'inscription dans `abonnes` et une commande dans `commandes` / `lignes_commande`, puis explique les clés étrangères, les contraintes et les requêtes paramétrées.

Le fichier `database/schema.sql` se lance en une exécution dans le Query Tool de la base `atelier_kivu`. Il crée les tables et données de départ; les insertions de catégories et produits de démonstration peuvent être relancées sans ajouter de doublons.

## Git et présentation

Le `.gitignore` exclut `.env` et `node_modules/`. Crée un commit par fonctionnalité et pousse le dépôt sur GitHub selon les consignes du cours. Ne pousse jamais `.env`.

Plan de présentation (5 à 7 minutes) : architecture (1 min), base et relations (1 min), démonstration dynamique du catalogue (2 min), formulaires (1 min), sécurité et conclusion (1 min).
### Historique Git par fonctionnalité

Le dépôt local est initialisé sur la branche `main`. Dans Git Bash, depuis la racine du projet, crée un commit pour chaque partie :

~~~bash
git add database/schema.sql && git commit -m "feat(database): schema et donnees de demonstration"
git add package.json package-lock.json server/ && git commit -m "feat(api): routes Express et validations"
git add client/ && git commit -m "feat(frontend): catalogue et formulaires"
git add README.md .gitignore .env.example && git commit -m "docs: installation et configuration"
~~~

Après avoir créé un dépôt vide sur GitHub, relie-le et publie la branche `main` (remplace l'adresse d'exemple par celle du dépôt) :

~~~bash
git remote add origin ADRESSE_DU_DEPOT_GITHUB
git push -u origin main
~~~

Avant de pousser, vérifie `git status` et confirme que `.env` n'apparaît pas. Le modèle `.env.example`, lui, peut être versionné car il ne contient aucun mot de passe.

# atelier_kivu
