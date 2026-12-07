-- L'Atelier Kivu : schéma et données de démonstration
-- Sélectionne la base atelier_kivu dans pgAdmin puis exécute ce fichier.

CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS produits (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(140) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    prix NUMERIC(10, 2) NOT NULL CHECK (prix >= 0),
    image_url TEXT NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    est_vedette BOOLEAN NOT NULL DEFAULT FALSE,
    est_coup_de_coeur BOOLEAN NOT NULL DEFAULT FALSE,
    categorie_id INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Clé étrangère : chaque produit appartient à une catégorie.
    CONSTRAINT fk_produits_categories
        FOREIGN KEY (categorie_id) REFERENCES categories(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS clients (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(140) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    telephone VARCHAR(40)
);

CREATE TABLE IF NOT EXISTS commandes (
    id SERIAL PRIMARY KEY,
    client_id INTEGER NOT NULL,
    total NUMERIC(10, 2) NOT NULL CHECK (total >= 0),
    statut VARCHAR(30) NOT NULL DEFAULT 'en_attente'
        CHECK (statut IN ('en_attente', 'confirmee', 'expediee', 'annulee')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Clé étrangère : chaque commande appartient à un client.
    CONSTRAINT fk_commandes_clients
        FOREIGN KEY (client_id) REFERENCES clients(id)
        ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS lignes_commande (
    id SERIAL PRIMARY KEY,
    commande_id INTEGER NOT NULL,
    produit_id INTEGER NOT NULL,
    quantite INTEGER NOT NULL CHECK (quantite > 0),
    prix_unitaire NUMERIC(10, 2) NOT NULL CHECK (prix_unitaire >= 0),

    -- Clés étrangères : chaque ligne appartient à une commande et référence un produit.
    CONSTRAINT fk_lignes_commande_commandes
        FOREIGN KEY (commande_id) REFERENCES commandes(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_lignes_commande_produits
        FOREIGN KEY (produit_id) REFERENCES produits(id)
        ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS messages_contact (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(140) NOT NULL,
    email VARCHAR(254) NOT NULL,
    message TEXT NOT NULL CHECK (char_length(message) >= 5),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS abonnes (
    id SERIAL PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Migration sûre des clés déjà créées par les anciennes versions du schéma.
-- Ces noms automatiques sont renommés sans supprimer ni recréer les relations.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.produits'::regclass AND conname = 'produits_categorie_id_fkey')
       AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.produits'::regclass AND conname = 'fk_produits_categories') THEN
        ALTER TABLE public.produits RENAME CONSTRAINT produits_categorie_id_fkey TO fk_produits_categories;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.commandes'::regclass AND conname = 'commandes_client_id_fkey')
       AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.commandes'::regclass AND conname = 'fk_commandes_clients') THEN
        ALTER TABLE public.commandes RENAME CONSTRAINT commandes_client_id_fkey TO fk_commandes_clients;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.lignes_commande'::regclass AND conname = 'lignes_commande_commande_id_fkey')
       AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.lignes_commande'::regclass AND conname = 'fk_lignes_commande_commandes') THEN
        ALTER TABLE public.lignes_commande RENAME CONSTRAINT lignes_commande_commande_id_fkey TO fk_lignes_commande_commandes;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.lignes_commande'::regclass AND conname = 'lignes_commande_produit_id_fkey')
       AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.lignes_commande'::regclass AND conname = 'fk_lignes_commande_produits') THEN
        ALTER TABLE public.lignes_commande RENAME CONSTRAINT lignes_commande_produit_id_fkey TO fk_lignes_commande_produits;
    END IF;
END $$;

-- Données de test : catégories
INSERT INTO categories(nom)
VALUES ('Paniers'), ('Bijoux'), ('Textiles'), ('Objets')
ON CONFLICT (nom) DO NOTHING;

-- Données de test : produits liés à leurs catégories par categorie_id
INSERT INTO produits(nom, description, prix, image_url, stock, est_vedette, est_coup_de_coeur, categorie_id)
SELECT v.nom, v.description, v.prix, v.image_url, v.stock, v.vedette, v.coeur, c.id
FROM (VALUES
    ('Panier Moyo', 'Un panier tressé à la main en fibres naturelles.', 48.00, '/assets/products/panier-moyo.svg', 8, TRUE, TRUE, 'Paniers'),
    ('Boucles Soleil', 'Des boucles en laiton martelé, légères et lumineuses.', 32.00, '/assets/products/boucles-soleil.svg', 12, FALSE, TRUE, 'Bijoux'),
    ('Coussin Nuru', 'Une housse en coton aux motifs graphiques.', 54.00, '/assets/products/coussin-nuru.svg', 6, FALSE, TRUE, 'Textiles'),
    ('Vase Sanaa', 'Une pièce en céramique façonnée artisanalement.', 42.00, '/assets/products/vase-sanaa.svg', 5, FALSE, TRUE, 'Objets'),
    ('Sac Kito', 'Un cabas souple tissé dans un atelier familial.', 68.00, '/assets/products/sac-kito.svg', 4, FALSE, FALSE, 'Textiles'),
    ('Corbeille Amani', 'Une corbeille polyvalente tressée à la main.', 36.00, '/assets/products/corbeille-amani.svg', 9, FALSE, FALSE, 'Paniers')
) AS v(nom, description, prix, image_url, stock, vedette, coeur, categorie)
JOIN categories c ON c.nom = v.categorie
WHERE NOT EXISTS (
    SELECT 1 FROM produits p WHERE p.nom = v.nom
);
