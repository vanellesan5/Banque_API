const sequelize = require('../config/database');
const Compte = require('./Compte');
const Transaction = require('./Transaction');

module.exports = {
  sequelize,
  Compte,
  Transaction,
};
