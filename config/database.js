const path = require('path');
const { Sequelize } = require('sequelize');
require('dotenv').config();

// Par défaut : SQLite (équivalent du sqlite:///db.sqlite3 de Django)
// Vous pouvez surcharger via la variable d'environnement DATABASE_URL
// (ex: postgres://user:pass@host:port/dbname) si vous utilisez Postgres/MySQL.
const DATABASE_URL = process.env.DATABASE_URL;

let sequelize;

if (DATABASE_URL) {
  sequelize = new Sequelize(DATABASE_URL, {
    logging: false,
  });
} else {
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, '..', 'db.sqlite3'),
    logging: false,
  });
}

module.exports = sequelize;
