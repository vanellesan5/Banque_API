const express = require('express');
const router = express.Router();
const controller = require('../controllers/comptesController');

/**
 * @swagger
 * tags:
 *   - name: Comptes
 *     description: Gestion des comptes bancaires
 *   - name: Transactions
 *     description: Dépôts, retraits et historique
 */

/**
 * @swagger
 * /api/comptes/:
 *   get:
 *     tags: [Comptes]
 *     summary: Lister les comptes bancaires
 *     description: Retourne la liste des comptes avec filtres optionnels par statut et type.
 *     parameters:
 *       - in: query
 *         name: statut
 *         schema: { type: string }
 *         description: "Filtrer par statut: actif, suspendu ou ferme."
 *       - in: query
 *         name: type
 *         schema: { type: string }
 *         description: "Filtrer par type: courant, epargne ou professionnel."
 *     responses:
 *       200:
 *         description: Liste des comptes
 *   post:
 *     tags: [Comptes]
 *     summary: Créer un compte bancaire
 *     description: Crée un nouveau compte avec un dépôt initial optionnel.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               titulaire: { type: string }
 *               type: { type: string, enum: [courant, epargne, professionnel] }
 *               devise: { type: string, enum: [XAF, EUR, USD, GBP] }
 *               depot_initial: { type: number }
 *     responses:
 *       201:
 *         description: Compte créé
 *       400:
 *         description: Erreur de validation
 */
router.get('/comptes/', controller.listComptes);
router.post('/comptes/', controller.createCompte);

/**
 * @swagger
 * /api/comptes/{pk}/:
 *   get:
 *     tags: [Comptes]
 *     summary: Consulter un compte
 *     description: Retourne les détails d'un compte avec son historique de transactions.
 *     parameters:
 *       - in: path
 *         name: pk
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Détail du compte
 *       404:
 *         description: Compte introuvable
 */
router.get('/comptes/:pk/', controller.getCompteDetail);

/**
 * @swagger
 * /api/comptes/{pk}/depot/:
 *   post:
 *     tags: [Transactions]
 *     summary: Effectuer un dépôt
 *     description: Ajoute un montant positif au solde du compte.
 *     parameters:
 *       - in: path
 *         name: pk
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               montant: { type: number }
 *               description: { type: string }
 *     responses:
 *       200:
 *         description: Dépôt effectué
 *       400:
 *         description: Compte inactif ou erreur de validation
 *       404:
 *         description: Compte introuvable
 */
router.post('/comptes/:pk/depot/', controller.depot);

/**
 * @swagger
 * /api/comptes/{pk}/retrait/:
 *   post:
 *     tags: [Transactions]
 *     summary: Effectuer un retrait
 *     description: Retire un montant du compte si le solde disponible est suffisant.
 *     parameters:
 *       - in: path
 *         name: pk
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               montant: { type: number }
 *               description: { type: string }
 *     responses:
 *       200:
 *         description: Retrait effectué
 *       400:
 *         description: Solde insuffisant, compte inactif ou erreur de validation
 *       404:
 *         description: Compte introuvable
 */
router.post('/comptes/:pk/retrait/', controller.retrait);

/**
 * @swagger
 * /api/comptes/{pk}/transactions/:
 *   get:
 *     tags: [Transactions]
 *     summary: Lister les transactions d'un compte
 *     description: Retourne l'historique complet des transactions d'un compte avec filtre optionnel par type.
 *     parameters:
 *       - in: path
 *         name: pk
 *         required: true
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: type
 *         schema: { type: string }
 *         description: "Filtrer par type: depot ou retrait."
 *     responses:
 *       200:
 *         description: Historique des transactions
 *       404:
 *         description: Compte introuvable
 */
router.get('/comptes/:pk/transactions/', controller.listTransactions);

module.exports = router;
