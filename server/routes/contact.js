const router=require('express').Router(),
pool=require('../db.js'),
{clean,isEmail}=require('../helpers.js');
router.post('/',async(req,res,next)=>{
    const nom=clean(req.body.nom),
    email=clean(req.body.email),
    message=clean(req.body.message);
    if(!nom||!isEmail(email)||message.length<5)
        return res.status(400).json({erreur:'Indique ton nom, un e-mail valide et un message de 5 caractères minimum.'});
    try{
        const {rows}=await pool.query('INSERT INTO messages_contact(nom,email,message) VALUES($1,$2,$3) RETURNING id,created_at',[nom,email,message]);
        res.status(201).json({message:'Message envoyé, merci !',...rows[0]

        });}
        
        catch(e){
            next(e)
            ;}});
        module.exports=router;

