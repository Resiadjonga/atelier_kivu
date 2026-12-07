const router=require('express').Router(),pool=require('../db.js');router.get('/',async(_q,res,next)=>{try{const {rows}=await pool.query('SELECT id,nom FROM categories ORDER BY nom');res.json(rows)
;}
catch(e){
    next(e)
    ;}});
    
    module.exports=router;

