const express = require('express');
const router = express.Router();
const requireAuth = require('../middlewares/requireAuth');
const requireManager = require('../middlewares/requireManager');
const controller = require('../controllers/saidaController');

router.use(requireAuth);
router.get('/', controller.listarSaidas);
router.get('/:id', controller.buscarSaida);
router.post('/', requireManager, controller.cadastrarSaida);
router.put('/:id', requireManager, controller.atualizarSaida);
router.patch('/:id', requireManager, controller.atualizarSaida);
router.delete('/:id', requireManager, controller.excluirSaida);

module.exports = router;
