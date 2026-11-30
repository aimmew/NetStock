const router=require('express').Router();
const controller=require('../controllers/authController');
const requireAuth=require('../middlewares/requireAuth');
router.post('/register',controller.cadastrar);
router.post('/login',controller.entrar);
router.post('/forgot-password',controller.solicitarRecuperacao);
router.post('/reset-password',controller.redefinirSenha);
router.get('/me',requireAuth,controller.perfil);
module.exports=router;
