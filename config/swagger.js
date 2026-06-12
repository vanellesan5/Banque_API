const swaggerJSDoc = require('swagger-jsdoc');

// Équivalent de SPECTACULAR_SETTINGS (drf-spectacular)
const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API de transaction bancaire',
      description:
        'API REST de gestion des comptes bancaires, depots, retraits et historique des transactions.',
      version: '1.0.0',
    },
  },
  apis: ['./routes/*.js'],
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = swaggerSpec;
