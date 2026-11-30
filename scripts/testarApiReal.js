// Execute SOMENTE com servidor e banco SQLite DE TESTES; a primeira conta deve ser gerente.
// Ex.: npm run dev (em outro terminal) -> npm run test:api
const base=process.env.BASE_URL||'http://localhost:3000';
let jwt='';
async function request(method,path,body,expected,token=jwt){
 const res=await fetch(base+path,{method,headers:{...(token?{Authorization:`Bearer ${token}`}:{ }),...(body!==undefined?{'Content-Type':'application/json'}:{})},body:body===undefined?undefined:JSON.stringify(body)});
 let data=null;const raw=await res.text();if(raw){try{data=JSON.parse(raw);}catch{data=raw;}}
 if(res.status!==expected)throw new Error(`${method} ${path}: esperado HTTP ${expected}, recebeu ${res.status}: ${JSON.stringify(data)}`);
 return data;
}
function ok(cond,label){if(!cond)throw Error(`Verificação falhou: ${label}`);console.log('✓ '+label);}
(async()=>{
 const seed=Date.now();
 const email=`gerente-${seed}@netstock.exemplo`;
 let novo=null,dev=null;
 const registered=await request('POST','/auth/register',{nome:'Gerente de Teste',email,senha:'SenhaForte123'},201,'');
 if(registered.usuario.perfil!=='GERENTE')throw Error('BANCO NÃO ESTÁ VAZIO: o usuário de teste recebeu CONSULTA. Rode usando um banco isolado limpo, NUNCA seu banco real.');
 let login=await request('POST','/auth/login',{email,senha:'SenhaForte123'},200,'');jwt=login.token;
 ok(!!jwt,'Login retorna token JWT');
 await request('GET','/materiais',undefined,401,'');
 const consultaEmail=`consulta-${seed}@netstock.exemplo`;
 await request('POST','/auth/register',{nome:'Colaborador Consulta',email:consultaEmail,senha:'SenhaForte123'},201,'');
 const consulta=await request('POST','/auth/login',{email:consultaEmail,senha:'SenhaForte123'},200,'');
 await request('POST','/materiais',{nome:'Sem autorização',classificacao:'NOVO'},403,consulta.token);
 ok(true,'Acesso: 401 sem JWT, 403 para CONSULTA');
 const forgot=await request('POST','/auth/forgot-password',{email},200,'');
 ok(!!forgot.tokenDeTeste,'Token de recuperação disponível em modo desenvolvimento');
 await request('POST','/auth/reset-password',{token:forgot.tokenDeTeste,novaSenha:'SenhaNova123'},200,'');
 await request('POST','/auth/reset-password',{token:forgot.tokenDeTeste,novaSenha:'SenhaNova123'},400,'');
 await request('POST','/auth/login',{email,senha:'SenhaForte123'},401,'');
 login=await request('POST','/auth/login',{email,senha:'SenhaNova123'},200,'');jwt=login.token;
 ok(true,'Recuperação expira por uso e senha antiga deixa de funcionar');
 // Todas as movimentações ocorrem em registros DE TESTE criados nesta execução.
 novo=await request('POST','/materiais',{nome:`Cabo teste ${seed}`,quantidade:10,classificacao:'NOVO'},201);
 dev=await request('POST','/materiais',{nome:`Roteador devolvido ${seed}`,quantidade:0,classificacao:'DEVOLVIDO_COMODATO'},201);
 const materialId=novo.id;
 const qtd=async id=>(await request('GET',`/materiais/${id}`,undefined,200)).quantidade;
 await request('GET','/materiais',undefined,200);
 await request('PATCH',`/materiais/${materialId}`,{nome:`Cabo atualizado ${seed}`},200);
 const ent=await request('POST','/entradas',{materialId,quantidade:3},201);ok((await qtd(materialId))===13,'Entrada soma saldo');
 await request('GET','/entradas',undefined,200);await request('GET',`/entradas/${ent.id}`,undefined,200);
 await request('PATCH',`/entradas/${ent.id}`,{quantidade:4},200);ok((await qtd(materialId))===14,'Edição de entrada ajusta saldo');
 await request('DELETE',`/entradas/${ent.id}`,undefined,204);ok((await qtd(materialId))===10,'Exclusão de entrada reverte saldo');
 const saida=await request('POST','/saidas',{materialId,quantidade:3},201);ok((await qtd(materialId))===7,'Saída desconta saldo');
 await request('GET','/saidas',undefined,200);await request('GET',`/saidas/${saida.id}`,undefined,200);
 await request('PATCH',`/saidas/${saida.id}`,{quantidade:2},200);ok((await qtd(materialId))===8,'Edição de saída corrige saldo');
 await request('DELETE',`/saidas/${saida.id}`,undefined,204);ok((await qtd(materialId))===10,'Exclusão de saída restitui saldo');
 await request('POST','/saidas',{materialId,quantidade:99},409);
 const devol=await request('POST','/devolucoes',{materialId:dev.id,quantidade:2,aptoReutilizacao:true},201);ok((await qtd(dev.id))===2,'Comodato apto aumenta disponibilidade');
 await request('GET','/devolucoes',undefined,200);await request('GET',`/devolucoes/${devol.id}`,undefined,200);
 await request('PATCH',`/devolucoes/${devol.id}`,{quantidade:3},200);ok((await qtd(dev.id))===3,'Atualização de comodato recalcula');
 await request('DELETE',`/devolucoes/${devol.id}`,undefined,204);ok((await qtd(dev.id))===0,'Exclusão de comodato reverte');
 const ajuste=await request('POST','/ajustes',{materialId,tipo:'ACRESCIMO',quantidade:5,motivo:'Conferência de teste'},201);ok((await qtd(materialId))===15,'Ajuste positivo funciona');
 await request('GET','/ajustes',undefined,200);await request('GET',`/ajustes/${ajuste.id}`,undefined,200);
 await request('PATCH',`/ajustes/${ajuste.id}`,{tipo:'REDUCAO',quantidade:2},200);ok((await qtd(materialId))===8,'Correção de ajuste funciona');
 await request('DELETE',`/ajustes/${ajuste.id}`,undefined,204);ok((await qtd(materialId))===10,'Exclusão de ajuste reverte');
 await request('POST','/ajustes',{materialId,tipo:'REDUCAO',quantidade:999,motivo:'Teste insuficiência'},409);
 await request('POST','/entradas',{materialId,quantidade:-2},400);
 await request('DELETE',`/materiais/${materialId}`,undefined,204);await request('DELETE',`/materiais/${dev.id}`,undefined,204);
 console.log('\nTODOS OS TESTES HTTP DE INTEGRAÇÃO PASSARAM.');
})().catch(e=>{console.error('\nFALHA:',e.message);process.exitCode=1;});
