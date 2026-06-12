const { Compte } = require('../models');

/**
 * Vérifie qu'une valeur peut être convertie en nombre décimal valide.
 */
function parseDecimal(value) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  if (Number.isNaN(num)) return null;
  return num;
}

/**
 * CompteCreateSerializer
 * fields = ['titulaire', 'type', 'devise', 'depot_initial']
 *
 * - titulaire : obligatoire, min 2 caractères (après trim)
 * - type      : optionnel, doit faire partie de TYPE_CHOICES (défaut 'courant')
 * - devise    : optionnel, doit faire partie de DEVISE_CHOICES (défaut 'XAF')
 * - depot_initial : optionnel, décimal >= 0 (défaut 0.00), write_only
 */
function validateCompteCreate(data = {}) {
  const erreurs = {};

  // titulaire
  const titulaireRaw = typeof data.titulaire === 'string' ? data.titulaire : '';
  const titulaire = titulaireRaw.trim();
  if (!data.titulaire) {
    erreurs.titulaire = ['Ce champ est obligatoire.'];
  } else if (titulaire.length < 2) {
    erreurs.titulaire = ['Le nom du titulaire doit contenir au moins 2 caractères.'];
  }

  // type
  let type = data.type !== undefined ? data.type : 'courant';
  if (!Compte.TYPE_CHOICES.includes(type)) {
    erreurs.type = [`"${type}" n'est pas un choix valide.`];
  }

  // devise
  let devise = data.devise !== undefined ? data.devise : 'XAF';
  if (!Compte.DEVISE_CHOICES.includes(devise)) {
    erreurs.devise = [`"${devise}" n'est pas un choix valide.`];
  }

  // depot_initial
  let depot_initial = 0;
  if (data.depot_initial !== undefined && data.depot_initial !== null && data.depot_initial !== '') {
    const parsed = parseDecimal(data.depot_initial);
    if (parsed === null) {
      erreurs.depot_initial = ['Un nombre valide est requis.'];
    } else if (parsed < 0) {
      erreurs.depot_initial = ['Assurez-vous que cette valeur est supérieure ou égale à 0.00.'];
    } else {
      depot_initial = parsed;
    }
  }

  if (Object.keys(erreurs).length > 0) {
    return { isValid: false, erreurs };
  }

  return {
    isValid: true,
    validated_data: {
      titulaire,
      type,
      devise,
      depot_initial,
    },
  };
}

/**
 * DepotSerializer / RetraitSerializer
 * - montant     : décimal >= 1.00 (DRF: min_value=1.00) et > 0
 * - description : optionnel (chaîne, max 300, peut être vide), valeur par défaut donnée par appelant
 */
function validateMontantDescription(data = {}, defaultDescription) {
  const erreurs = {};

  let montant = null;
  if (data.montant === undefined || data.montant === null || data.montant === '') {
    erreurs.montant = ['Ce champ est obligatoire.'];
  } else {
    const parsed = parseDecimal(data.montant);
    if (parsed === null) {
      erreurs.montant = ['Un nombre valide est requis.'];
    } else if (parsed < 1) {
      erreurs.montant = ['Assurez-vous que cette valeur est supérieure ou égale à 1.00.'];
    } else if (parsed <= 0) {
      erreurs.montant = ['Le montant doit être supérieur à 0.'];
    } else {
      montant = parsed;
    }
  }

  let description = defaultDescription;
  if (data.description !== undefined && data.description !== null) {
    if (typeof data.description !== 'string') {
      erreurs.description = ['Ce champ doit être une chaîne de caractères.'];
    } else if (data.description.length > 300) {
      erreurs.description = ['Assurez-vous que ce champ comporte au plus 300 caractères.'];
    } else {
      description = data.description;
    }
  }

  if (Object.keys(erreurs).length > 0) {
    return { isValid: false, erreurs };
  }

  return {
    isValid: true,
    validated_data: {
      montant,
      description,
    },
  };
}

function validateDepot(data) {
  return validateMontantDescription(data, 'Dépôt');
}

function validateRetrait(data) {
  return validateMontantDescription(data, 'Retrait');
}

module.exports = {
  validateCompteCreate,
  validateDepot,
  validateRetrait,
};
