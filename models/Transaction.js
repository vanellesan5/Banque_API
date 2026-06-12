const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');
const Compte = require('./Compte');

const TYPE_CHOICES = ['depot', 'retrait'];
const STATUT_CHOICES = ['succes', 'echec'];

class Transaction extends Model {}

Transaction.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    type: {
      type: DataTypes.STRING(10),
      allowNull: false,
      validate: { isIn: [TYPE_CHOICES] },
    },
    montant: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
    },
    solde_avant: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
    },
    solde_apres: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
    },
    description: {
      type: DataTypes.STRING(300),
      allowNull: false,
      defaultValue: '',
    },
    statut: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: 'succes',
      validate: { isIn: [STATUT_CHOICES] },
    },
  },
  {
    sequelize,
    modelName: 'Transaction',
    tableName: 'comptes_transaction',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    // équivalent de ordering = ['-created_at']
    defaultScope: {
      order: [['created_at', 'DESC']],
    },
  }
);

// related_name='transactions' -> compte.getTransactions() / inclusion via 'transactions'
Compte.hasMany(Transaction, {
  foreignKey: { name: 'compte_id', allowNull: false },
  as: 'transactions',
  onDelete: 'CASCADE',
});
Transaction.belongsTo(Compte, {
  foreignKey: { name: 'compte_id', allowNull: false },
  as: 'compte',
});

Transaction.TYPE_CHOICES = TYPE_CHOICES;
Transaction.STATUT_CHOICES = STATUT_CHOICES;

module.exports = Transaction;
