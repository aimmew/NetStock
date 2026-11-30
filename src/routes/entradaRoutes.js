const express = require('express');
const router = express.Router();
const requireAuth = require('../middlewares/requireAuth');
const requireManager = require('../middlewares/requireManager');
const controller = require('../controllers/entradaController');

router.use(requireAuth);
router.get('/', controller.listarEntradas);
router.get('/:id', controller.buscarEntrada);
router.post('/', requireManager, controller.cadastrarEntrada);
router.put('/:id', requireManager, controller.atualizarEntrada);
router.patch('/:id', requireManager, controller.atualizarEntrada);
router.delete('/:id', requireManager, controller.excluirEntrada);

module.exports = router;
