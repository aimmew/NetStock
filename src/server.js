require('dotenv').config();
const express = require('express');
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));
app.get('/', (_req,res)=>res.json({mensagem:'NetStock - API REST para a Failky Telecom'}));
app.use('/auth',require('./routes/authRoutes'));
app.use('/materiais',require('./routes/materialRoutes'));
app.use('/entradas',require('./routes/entradaRoutes'));
app.use('/saidas',require('./routes/saidaRoutes'));
app.use('/devolucoes',require('./routes/devolucaoRoutes'));
app.use('/ajustes',require('./routes/ajusteRoutes'));
app.use((err,_req,res,next)=>{
 if(err?.type==='entity.parse.failed'||err instanceof SyntaxError)return res.status(400).json({erro:'JSON inválido.'});
 if(err?.type==='entity.too.large')return res.status(413).json({erro:'Corpo da requisição muito grande.'});
 if(err){console.error('[NetStock] Requisição:',err);return res.status(500).json({erro:'Erro interno.'});}
 return next();
});
app.use((_req,res)=>res.status(404).json({erro:'Rota não encontrada.'}));
if(require.main===module){
 const PORT=Number(process.env.PORT)||3000;
 app.listen(PORT,()=>console.log(`NetStock rodando na porta ${PORT}`));
}
module.exports=app;
