# API de transaction bancaire — Version Node.js / Express

Traduction du projet Django/DRF (`comptes`/`banque`) en **Node.js + Express + Sequelize (SQLite)**, avec les mêmes fonctionnalités :

- Gestion des comptes bancaires (création, liste avec filtres, détail)
- Dépôts et retraits avec mise à jour du solde
- Historique des transactions par compte (avec filtre par type)
- Documentation interactive via Swagger UI (`/docs`)

## Installation

```bash
npm install
```

## Démarrage

```bash
npm start
# ou en mode développement (rechargement automatique)
npm run dev
```

Le serveur démarre par défaut sur `http://localhost:8000`.
La base SQLite `db.sqlite3` est créée et synchronisée automatiquement au démarrage (équivalent de `migrate`).

## Documentation

- Swagger UI : `http://localhost:8000/docs`
- Schéma OpenAPI (JSON) : `http://localhost:8000/schema`

## Endpoints

| Méthode | URL | Description |
|---|---|---|
| GET  | `/api/comptes/` | Liste des comptes (filtres `?statut=` et `?type=`) |
| POST | `/api/comptes/` | Créer un compte (`titulaire`, `type`, `devise`, `depot_initial`) |
| GET  | `/api/comptes/:pk/` | Détail d'un compte + historique |
| POST | `/api/comptes/:pk/depot/` | Effectuer un dépôt (`montant`, `description`) |
| POST | `/api/comptes/:pk/retrait/` | Effectuer un retrait (`montant`, `description`) |
| GET  | `/api/comptes/:pk/transactions/` | Historique des transactions (filtre `?type=depot|retrait`) |

## Variables d'environnement

Copier `.env.example` vers `.env` et adapter si besoin (port, `DATABASE_URL` pour Postgres/MySQL).

## Structure du projet

```
banque-js/
├── config/
│   ├── database.js     # Connexion Sequelize
│   └── swagger.js       # Config Swagger (équiv. drf-spectacular)
├── controllers/
│   └── comptesController.js  # Logique métier (équiv. views.py)
├── models/
│   ├── Compte.js
│   ├── Transaction.js
│   └── index.js
├── routes/
│   └── comptes.js       # Routes + annotations Swagger (équiv. urls.py)
├── utils/
│   ├── serializers.js   # Formatage JSON (équiv. serializers.py)
│   └── validators.js    # Validation des entrées (équiv. serializers.py)
├── server.js             # Point d'entrée (équiv. manage.py / wsgi)
├── package.json
└── .env.example
```
