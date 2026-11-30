const express = require('express');
const router = express.Router();
const requireAuth = require('../middlewares/requireAuth');
const requireManager = require('../middlewares/requireManager');
const controller = require('../controllers/materialController');

// Todos os endpoints do CRUD exigem JWT, conforme o PDF de Programação para Web II.
router.use(requireAuth);
router.get('/', controller.listarMateriais);
router.get('/:id', controller.buscarMaterial);
router.post('/', requireManager, controller.cadastrarMaterial);
router.put('/:id', requireManager, controller.atualizarMaterial);
router.patch('/:id', requireManager, controller.atualizarMaterial);
router.delete('/:id', requireManager, controller.excluirMaterial);

module.exports = router;
