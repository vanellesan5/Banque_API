const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/database');

// Choix équivalents aux TYPE_CHOICES / STATUT_CHOICES / DEVISE_CHOICES de Django
const TYPE_CHOICES = ['courant', 'epargne', 'professionnel'];
const STATUT_CHOICES = ['actif', 'suspendu', 'ferme'];
const DEVISE_CHOICES = ['XAF', 'EUR', 'USD', 'GBP'];

class Compte extends Model {}

Compte.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    titulaire: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    type: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'courant',
      validate: { isIn: [TYPE_CHOICES] },
    },
    solde: {
      // équivalent DecimalField(max_digits=15, decimal_places=2)
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
    },
    devise: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: 'XAF',
      validate: { isIn: [DEVISE_CHOICES] },
    },
    statut: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'actif',
      validate: { isIn: [STATUT_CHOICES] },
    },
  },
  {
    sequelize,
    modelName: 'Compte',
    tableName: 'comptes_compte',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    // équivalent de ordering = ['-created_at']
    defaultScope: {
      order: [['created_at', 'DESC']],
    },
  }
);

Compte.TYPE_CHOICES = TYPE_CHOICES;
Compte.STATUT_CHOICES = STATUT_CHOICES;
Compte.DEVISE_CHOICES = DEVISE_CHOICES;

module.exports = Compte;
