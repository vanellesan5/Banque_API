// Équivalents des "serializers" Django REST Framework : fonctions de
// formatage des objets Sequelize vers du JSON simple.

function toDecimalString(value) {
  if (value === null || value === undefined) return value;
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return num.toFixed(2);
}

/**
 * TransactionSerializer
 * fields = ['id', 'type', 'montant', 'solde_avant', 'solde_apres',
 *           'description', 'statut', 'created_at']
 */
function serializeTransaction(transaction) {
  const t = transaction.toJSON ? transaction.toJSON() : transaction;
  return {
    id: t.id,
    type: t.type,
    montant: toDecimalString(t.montant),
    solde_avant: toDecimalString(t.solde_avant),
    solde_apres: toDecimalString(t.solde_apres),
    description: t.description,
    statut: t.statut,
    created_at: t.created_at,
  };
}

function serializeTransactionList(transactions) {
  return transactions.map(serializeTransaction);
}

/**
 * CompteSerializer
 * fields = ['id', 'titulaire', 'type', 'solde', 'devise', 'statut',
 *           'created_at', 'updated_at', 'transactions']
 */
function serializeCompte(compte) {
  const c = compte.toJSON ? compte.toJSON() : compte;
  return {
    id: c.id,
    titulaire: c.titulaire,
    type: c.type,
    solde: toDecimalString(c.solde),
    devise: c.devise,
    statut: c.statut,
    created_at: c.created_at,
    updated_at: c.updated_at,
    transactions: Array.isArray(c.transactions)
      ? c.transactions.map(serializeTransaction)
      : [],
  };
}

/**
 * CompteListSerializer (sans transactions)
 * fields = ['id', 'titulaire', 'type', 'solde', 'devise', 'statut', 'created_at']
 */
function serializeCompteList(compte) {
  const c = compte.toJSON ? compte.toJSON() : compte;
  return {
    id: c.id,
    titulaire: c.titulaire,
    type: c.type,
    solde: toDecimalString(c.solde),
    devise: c.devise,
    statut: c.statut,
    created_at: c.created_at,
  };
}

module.exports = {
  toDecimalString,
  serializeTransaction,
  serializeTransactionList,
  serializeCompte,
  serializeCompteList,
};
