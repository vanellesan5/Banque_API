const express = require('express');
const cors = require('cors');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
require('dotenv').config();

const { sequelize } = require('./models');
const comptesRoutes = require('./routes/comptes');
const swaggerSpec = require('./config/swagger');

const app = express();

// ─────────────────────────────────────────────────────────────
// Middlewares — équivalents de CORS_ALLOW_ALL_ORIGINS et CSRF/JSON
// ─────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─────────────────────────────────────────────────────────────
// Frontend statique (interface web du registre des comptes)
// ─────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ─────────────────────────────────────────────────────────────
// Documentation — équivalent de drf-spectacular (Swagger / schema)
// ─────────────────────────────────────────────────────────────
app.get('/schema', (req, res) => res.json(swaggerSpec));
app.get('/schema/', (req, res) => res.json(swaggerSpec));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ─────────────────────────────────────────────────────────────
// Routes API — équivalent de path('api/', include('comptes.urls'))
// ─────────────────────────────────────────────────────────────
app.use('/api', comptesRoutes);

// ─────────────────────────────────────────────────────────────
// Gestion des routes inconnues
// ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ code: 'NOT_FOUND', message: 'Ressource introuvable.' });
});

// ─────────────────────────────────────────────────────────────
// Gestion globale des erreurs
// ─────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ code: 'SERVER_ERROR', message: 'Erreur interne du serveur.' });
});

// ─────────────────────────────────────────────────────────────
// Démarrage du serveur
// ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 8000;

async function start() {
  try {
    await sequelize.authenticate();
    // équivalent de `python manage.py migrate`
    await sequelize.sync();
    console.log('Connexion à la base de données réussie et modèles synchronisés.');

    app.listen(PORT, () => {
      console.log(`Serveur démarré sur http://localhost:${PORT}`);
      console.log(`Documentation Swagger : http://localhost:${PORT}/docs`);
    });
  } catch (error) {
    console.error('Impossible de démarrer le serveur :', error);
    process.exit(1);
  }
}

start();

module.exports = app;
