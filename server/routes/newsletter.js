const router=require('express').Router(),
pool=require('../db.js'),{clean,isEmail}=require('../helpers.js');
router.post('/',async(req,res,next)=>{
    const email=clean(req.body.email).toLowerCase();if(!isEmail(email))
        return res.status(400).json({erreur:'Entre une adresse e-mail valide.'});
    try{
        const {rows}=await pool.query('INSERT INTO abonnes(email) VALUES($1) ON CONFLICT(email) DO NOTHING RETURNING id',[email]);
        if(!rows.length)
            return res.status(409).json({erreur:'Cette adresse est déjà inscrite.'});
        res.status(201).json({message:'Bienvenue dans le cercle Kivu !'});}
        catch(e){
            next(e);}});
            
            module.exports=router;

