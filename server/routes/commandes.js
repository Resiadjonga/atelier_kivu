const router=require('express').Router(),
pool=require('../db.js'),{clean,isEmail}=require('../helpers.js'),{requireAdmin}=require('../admin-auth.js');
router.get('/:id',requireAdmin,async(req,res,next)=>{if(!/^\d+$/.test(req.params.id))return res.status(400).json({erreur:'Identifiant de commande invalide.'});
try{
    const {rows}=await pool.query(`SELECT c.id AS commande_id,
        c.created_at AS date_commande,c.statut,c.total,cl.id AS client_id,cl.nom AS client_nom,cl.email,cl.telephone,
        COALESCE(json_agg(json_build_object('produit_id',lc.produit_id,'produit',p.nom,'quantite',lc.quantite,'prix_unitaire',lc.prix_unitaire,'sous_total',lc.quantite*lc.prix_unitaire)) 
        FILTER (WHERE lc.id IS NOT NULL),'[]'::json) AS lignes FROM commandes c JOIN clients cl ON cl.id=c.client_id LEFT JOIN lignes_commande lc ON lc.commande_id=c.id LEFT JOIN produits p ON p.id=lc.produit_id WHERE c.id=$1 GROUP BY c.id,cl.id`,[Number(req.params.id)]);
        
        if(!rows.length)
            return res.status(404).json({erreur:'Commande introuvable.'});
        res.json(rows[0]);}catch(e){next(e);}});
router.post('/',async(req,res,next)=>{
    const nom=clean(req.body.nom),email=clean(req.body.email).toLowerCase(),telephone=clean(req.body.telephone),
    articles=req.body.articles;
    
    if(!nom||!isEmail(email)||!Array.isArray(articles)||!articles.length||articles.length>20)
        return res.status(400).json({erreur:'Fournis ton nom, un e-mail valide et au moins un article.'});
    const ids=new Set();
    for(
        const a of articles
    ){
            const id=Number(a.produit_id),q=Number(a.quantite);
        if(!Number.isInteger(id)||id<1||!Number.isInteger(q)||q<1||q>99||ids.has(id))
            return res.status(400).json({erreur:'Chaque article doit avoir un identifiant valide et une quantité entre 1 et 99.'});
        ids.add(id);
    }
    const db=await pool.connect();
    
    try{
        await db.query('BEGIN');
        const cl=await db.query('INSERT INTO clients(nom,email,telephone) VALUES($1,$2,$3) ON CONFLICT(email) DO UPDATE SET nom=EXCLUDED.nom,telephone=EXCLUDED.telephone RETURNING id',[nom,email,telephone||null]);
        const order=await db.query("INSERT INTO commandes(client_id,total,statut) VALUES($1,0,'en_attente') RETURNING id",[cl.rows[0].id]);
        let total=0;
        for(
            const a of articles
        ){
            const id=Number(a.produit_id),qty=Number(a.quantite);
            const p=await db.query('UPDATE produits SET stock=stock-$1 WHERE id=$2 AND stock >= $1 RETURNING prix',[qty,id]);
            if(!p.rows.length){
                const found=await db.query('SELECT id FROM produits WHERE id=$1',[id]);
                await db.query('ROLLBACK');
                
                return res.status(found.rows.length?409:404).json({erreur:found.rows.length?'Stock insuffisant pour le produit '+id+'.':'Produit introuvable : '+id+'.'});}
                const price=Number(p.rows[0].prix);total+=price*qty;
                await db.query('INSERT INTO lignes_commande(commande_id,produit_id,quantite,prix_unitaire) VALUES($1,$2,$3,$4)',[order.rows[0].id,id,qty,price]);}await db.query('UPDATE commandes SET total=$1 WHERE id=$2',[total,order.rows[0].id]);
                await db.query('COMMIT');
                res.status(201).json({message:'Commande enregistrée. Merci !',commande_id:order.rows[0].id,total:Number(total.toFixed(2))});}
                catch(e){
                await db.query('ROLLBACK');
                next(e);
            }
            finally{db.release();}});
            module.exports=router;

