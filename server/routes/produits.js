const router=require('express').Router(), 
pool=require('../db.js'),{requireAdmin}=require('../admin-auth.js');
const clean=v=>String(v??'').trim();

function validate(body){
    
    const nom=clean(body.nom),description=clean(body.description),image_url=clean(body.image_url),categorie_id=Number(body.categorie_id),prix=Number(body.prix),stock=Number(body.stock);
    if(!nom||!description||!image_url||!Number.isInteger(categorie_id)||categorie_id<1||!Number.isFinite(prix)||prix<0||!Number.isInteger(stock)||stock<0)
        return null;return {nom,description,image_url,categorie_id,prix,stock,est_vedette:Boolean(body.est_vedette),est_coup_de_coeur:Boolean(body.est_coup_de_coeur)};}

router.post('/',requireAdmin,async(req,res,next)=>{
    const p=validate(req.body);
    if(!p)return res.status(400).json({erreur:'Vérifie les champs du produit.'});
    try{
        const {rows}=await pool.query('INSERT INTO produits(nom,description,prix,stock,image_url,categorie_id,est_vedette,est_coup_de_coeur) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',[p.nom,p.description,p.prix,p.stock,p.image_url,p.categorie_id,p.est_vedette,p.est_coup_de_coeur]);res.status(201).json(rows[0]);}
        catch(e){
            next(e);}});

router.put('/:id',requireAdmin,async(req,res,next)=>{
    if(!/^\d+$/.test(req.params.id))
        return res.status(400).json({erreur:'Identifiant produit invalide.'});
    const p=validate(req.body);
    if(!p)return res.status(400).json({erreur:'Vérifie les champs du produit.'});
    try{const {rows}=await pool.query('UPDATE produits SET nom=$1,description=$2,prix=$3,stock=$4,image_url=$5,categorie_id=$6,est_vedette=$7,est_coup_de_coeur=$8 WHERE id=$9 RETURNING *',[p.nom,p.description,p.prix,p.stock,p.image_url,p.categorie_id,p.est_vedette,p.est_coup_de_coeur,Number(req.params.id)]);
    
    if(!rows.length)
        return res.status(404).json({erreur:'Produit introuvable.'});res.json(rows[0]);}
    catch(e){
        next(e)
        ;}});

router.delete('/:id',requireAdmin,async(req,res,next)=>{
    if(!/^\d+$/.test(req.params.id))
        return res.status(400).json({erreur:'Identifiant produit invalide.'});
    try{
        const result=await pool.query('DELETE FROM produits WHERE id=$1',[Number(req.params.id)]);
        if(!result.rowCount)
            return res.status(404).json({erreur:'Produit introuvable.'});
        res.json({message:'Produit supprimé.'});}catch(e){if(e.code==='23503')
            return res.status(409).json({erreur:'Ce produit figure déjà dans une commande et ne peut pas être supprimé.'});
            next(e)
            ;}})

router.get('/',async(req,res,next)=>{
    try{
        const cat=typeof req.query.categorie==='string'?req.query.categorie.trim():'';
        const q=typeof req.query.q==='string'?req.query.q.trim():'';
        const values=[];const clauses=[];
        if(cat){values.push(cat);clauses.push('(c.nom=$'+values.length+' OR c.id::text=$'+values.length+')');}if(q){values.push('%'+q+'%');clauses.push('(p.nom ILIKE $'+values.length+' OR p.description ILIKE $'+values.length+')');}
        const where=clauses.length?'WHERE '+clauses.join(' AND '):'';
        const {rows}=await pool.query('SELECT p.*,c.nom AS categorie FROM produits p JOIN categories c ON c.id=p.categorie_id '+where+' ORDER BY p.est_vedette DESC,p.id',values);
        res.json(rows);}
        catch(e){
            next(e)
            ;}})
router.get('/vedette',async(_q,res,next)=>{
    try{
        const {rows}=await pool.query('SELECT p.*,c.nom AS categorie FROM produits p JOIN categories c ON c.id=p.categorie_id WHERE p.est_vedette=TRUE ORDER BY p.id LIMIT 1');
        if(!rows.length) return res.status(404).json({erreur:'Aucun produit vedette pour le moment.'});
         res.json(rows[0]);}
         catch(e){
            next(e);}})

router.get('/coups-de-coeur',async(_q,res,next)=>{
    try{
        const {rows}=await pool.query('SELECT p.*,c.nom AS categorie FROM produits p JOIN categories c ON c.id=p.categorie_id WHERE p.est_coup_de_coeur=TRUE ORDER BY p.id LIMIT 4');
        res.json(rows);}
        catch(e){
            next(e);}})

router.get('/:id',async(req,res,next)=>{if(!/^\d+$/.test(req.params.id))
    return res.status(400).json({erreur:'Identifiant produit invalide.'});
    try{
        const {rows}=await pool.query('SELECT p.*,c.nom AS categorie FROM produits p JOIN categories c ON c.id=p.categorie_id WHERE p.id=$1',[Number(req.params.id)]);if(!rows.length)
            return res.status(404).json({erreur:'Produit introuvable.'});
        res.json(rows[0]);}
        catch(e){
            next(e);}})
            
module.exports=router;


