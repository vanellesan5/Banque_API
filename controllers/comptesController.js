const { sequelize, Compte, Transaction } = require('../models');
const {
  serializeCompte,
  serializeCompteList,
  serializeTransaction,
  serializeTransactionList,
} = require('../utils/serializers');
const {
  validateCompteCreate,
  validateDepot,
  validateRetrait,
} = require('../utils/validators');

// ─────────────────────────────────────────────────────────────
// HELPER — équivalent de get_compte_or_404
// ─────────────────────────────────────────────────────────────
async function getCompteOrNull(pk, options = {}) {
  try {
    return await Compte.findByPk(pk, options);
  } catch (err) {
    // pk invalide (ex: pas un UUID) -> équivalent de ValueError
    return null;
  }
}

// ─────────────────────────────────────────────────────────────
// GET  /api/comptes/      → liste tous les comptes
// POST /api/comptes/      → créer un nouveau compte
// ─────────────────────────────────────────────────────────────
async function listComptes(req, res) {
  const where = {};
  const { statut, type } = req.query;

  if (statut) where.statut = statut;
  if (type) where.type = type;

  const comptes = await Compte.findAll({ where });

  return res.status(200).json({
    total: comptes.length,
    comptes: comptes.map(serializeCompteList),
  });
}

async function createCompte(req, res) {
  const { isValid, erreurs, validated_data } = validateCompteCreate(req.body);

  if (!isValid) {
    return res.status(400).json({ code: 'VALIDATION_ERROR', erreurs });
  }

  const { titulaire, type, devise, depot_initial } = validated_data;

  const result = await sequelize.transaction(async (t) => {
    const compte = await Compte.create(
      {
        titulaire,
        type,
        devise,
        solde: depot_initial,
      },
      { transaction: t }
    );

    if (depot_initial > 0) {
      await Transaction.create(
        {
          compte_id: compte.id,
          type: 'depot',
          montant: depot_initial,
          solde_avant: 0,
          solde_apres: depot_initial,
          description: 'Dépôt initial à la création du compte',
          statut: 'succes',
        },
        { transaction: t }
      );
    }

    return compte;
  });

  // Recharger avec les transactions pour la sérialisation complète
  const compte = await Compte.findByPk(result.id, {
    include: [{ association: 'transactions' }],
  });

  return res.status(201).json(serializeCompte(compte));
}

// ─────────────────────────────────────────────────────────────
// GET /api/comptes/{id}/  → détail d'un compte
// ─────────────────────────────────────────────────────────────
async function getCompteDetail(req, res) {
  const { pk } = req.params;
  const compte = await getCompteOrNull(pk, {
    include: [{ association: 'transactions' }],
  });

  if (compte === null) {
    return res.status(404).json({
      code: 'NOT_FOUND',
      message: `Compte ${pk} introuvable.`,
    });
  }

  return res.status(200).json(serializeCompte(compte));
}

// ─────────────────────────────────────────────────────────────
// POST /api/comptes/{id}/depot/   → effectuer un dépôt
// ─────────────────────────────────────────────────────────────
async function depot(req, res) {
  const { pk } = req.params;
  const compte = await getCompteOrNull(pk);

  if (compte === null) {
    return res.status(404).json({
      code: 'NOT_FOUND',
      message: `Compte ${pk} introuvable.`,
    });
  }

  if (compte.statut !== 'actif') {
    return res.status(400).json({
      code: 'COMPTE_INACTIF',
      message: `Le compte est ${compte.statut}. Opération impossible.`,
    });
  }

  const { isValid, erreurs, validated_data } = validateDepot(req.body);
  if (!isValid) {
    return res.status(400).json({ code: 'VALIDATION_ERROR', erreurs });
  }

  const { montant, description } = validated_data;

  let transaction;
  await sequelize.transaction(async (t) => {
    const soldeAvant = parseFloat(compte.solde);
    const soldeApres = soldeAvant + montant;

    compte.solde = soldeApres;
    await compte.save({ transaction: t });

    transaction = await Transaction.create(
      {
        compte_id: compte.id,
        type: 'depot',
        montant,
        solde_avant: soldeAvant,
        solde_apres: soldeApres,
        description,
        statut: 'succes',
      },
      { transaction: t }
    );
  });

  return res.status(200).json({
    message: `Dépôt de ${montant.toFixed(2)} ${compte.devise} effectué avec succès.`,
    transaction: serializeTransaction(transaction),
    solde_actuel: parseFloat(compte.solde).toFixed(2),
  });
}

// ─────────────────────────────────────────────────────────────
// POST /api/comptes/{id}/retrait/  → effectuer un retrait
// ─────────────────────────────────────────────────────────────
async function retrait(req, res) {
  const { pk } = req.params;
  const compte = await getCompteOrNull(pk);

  if (compte === null) {
    return res.status(404).json({
      code: 'NOT_FOUND',
      message: `Compte ${pk} introuvable.`,
    });
  }

  if (compte.statut !== 'actif') {
    return res.status(400).json({
      code: 'COMPTE_INACTIF',
      message: `Le compte est ${compte.statut}. Opération impossible.`,
    });
  }

  const { isValid, erreurs, validated_data } = validateRetrait(req.body);
  if (!isValid) {
    return res.status(400).json({ code: 'VALIDATION_ERROR', erreurs });
  }

  const { montant, description } = validated_data;
  const soldeActuel = parseFloat(compte.solde);

  // Vérification du solde suffisant
  if (soldeActuel < montant) {
    return res.status(400).json({
      code: 'SOLDE_INSUFFISANT',
      message: `Solde insuffisant. Solde disponible : ${soldeActuel.toFixed(2)} ${compte.devise}.`,
      solde_disponible: soldeActuel.toFixed(2),
      montant_demande: montant.toFixed(2),
    });
  }

  let transaction;
  await sequelize.transaction(async (t) => {
    const soldeAvant = soldeActuel;
    const soldeApres = soldeAvant - montant;

    compte.solde = soldeApres;
    await compte.save({ transaction: t });

    transaction = await Transaction.create(
      {
        compte_id: compte.id,
        type: 'retrait',
        montant,
        solde_avant: soldeAvant,
        solde_apres: soldeApres,
        description,
        statut: 'succes',
      },
      { transaction: t }
    );
  });

  return res.status(200).json({
    message: `Retrait de ${montant.toFixed(2)} ${compte.devise} effectué avec succès.`,
    transaction: serializeTransaction(transaction),
    solde_actuel: parseFloat(compte.solde).toFixed(2),
  });
}

// ─────────────────────────────────────────────────────────────
// GET /api/comptes/{id}/transactions/  → historique complet
// ─────────────────────────────────────────────────────────────
async function listTransactions(req, res) {
  const { pk } = req.params;
  const compte = await getCompteOrNull(pk);

  if (compte === null) {
    return res.status(404).json({
      code: 'NOT_FOUND',
      message: `Compte ${pk} introuvable.`,
    });
  }

  const where = { compte_id: compte.id };
  const { type } = req.query;
  if (type === 'depot' || type === 'retrait') {
    where.type = type;
  }

  const transactions = await Transaction.findAll({ where });

  return res.status(200).json({
    compte_id: compte.id,
    titulaire: compte.titulaire,
    solde_actuel: parseFloat(compte.solde).toFixed(2),
    total: transactions.length,
    transactions: serializeTransactionList(transactions),
  });
}

module.exports = {
  listComptes,
  createCompte,
  getCompteDetail,
  depot,
  retrait,
  listTransactions,
};
