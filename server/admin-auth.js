const crypto=require('crypto');

const COOKIE='atelier_kivu_admin';
const MAX_AGE=8*60*60;
const JWT_ALGORITHM='HS256';

function credentialsConfigured(){return Boolean(process.env.ADMIN_USERNAME&&process.env.ADMIN_PASSWORD);}
function jwtSecret(){return process.env.JWT_SECRET||'';}
function safeEqual(a,b){const left=Buffer.from(String(a)),right=Buffer.from(String(b));return left.length===right.length&&crypto.timingSafeEqual(left,right);}
function cookieToken(req){return (req.headers.cookie||'').split(';').map(part=>part.trim()).find(part=>part.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);}
function base64url(value){return Buffer.from(value).toString('base64url');}
function signToken(username){
  const header=base64url(JSON.stringify({alg:JWT_ALGORITHM,typ:'JWT'}));
  const payload=base64url(JSON.stringify({sub:username,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+MAX_AGE}));
  const content=header+'.'+payload;
  const signature=crypto.createHmac('sha256',jwtSecret()).update(content).digest('base64url');
  return content+'.'+signature;
}
function verifyToken(token){
  if(!jwtSecret()||typeof token!=='string')return null;
  const parts=token.split('.');
  if(parts.length!==3)return null;
  const content=parts[0]+'.'+parts[1];
  const expected=crypto.createHmac('sha256',jwtSecret()).update(content).digest();
  let supplied;
  try{supplied=Buffer.from(parts[2],'base64url');}catch{return null;}
  if(expected.length!==supplied.length||!crypto.timingSafeEqual(expected,supplied))return null;
  try{
    const header=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'));
    const payload=JSON.parse(Buffer.from(parts[1],'base64url').toString('utf8'));
    if(header.alg!==JWT_ALGORITHM||header.typ!=='JWT'||typeof payload.sub!=='string'||!Number.isFinite(payload.exp)||payload.exp<=Math.floor(Date.now()/1000))return null;
    return payload;
  }catch{return null;}
}
function requireAdmin(req,res,next){
  const payload=verifyToken(cookieToken(req));
  if(!payload)return res.status(401).json({erreur:'Authentification requise.'});
  req.admin=payload.sub;
  next();
}
function routerFactory(){
  const router=require('express').Router();
  router.post('/login',(req,res)=>{
    if(!credentialsConfigured())return res.status(503).json({erreur:'Configure ADMIN_USERNAME et ADMIN_PASSWORD dans .env.'});
    if(!jwtSecret())return res.status(503).json({erreur:'Configure JWT_SECRET dans .env.'});
    if(!safeEqual(req.body?.username,process.env.ADMIN_USERNAME)||!safeEqual(req.body?.password,process.env.ADMIN_PASSWORD))return res.status(401).json({erreur:'Identifiants incorrects.'});
    const token=signToken(process.env.ADMIN_USERNAME);
    res.cookie(COOKIE,token,{httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production',maxAge:MAX_AGE*1000,path:'/'}).json({authenticated:true});
  });
  router.get('/session',requireAdmin,(_req,res)=>res.json({authenticated:true}));
  router.post('/logout',(_req,res)=>res.clearCookie(COOKIE,{httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production',path:'/'}).json({authenticated:false}));
  return router;
}
module.exports={requireAdmin,router:routerFactory()};
