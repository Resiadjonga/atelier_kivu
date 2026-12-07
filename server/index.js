require('dotenv').config();
const express=require('express'), 
cors=require('cors'),
path=require('path');
const app=express(), 
PORT=process.env.PORT;
app.use(cors({origin:process.env.CLIENT_ORIGIN||true})); 
app.use(express.json({limit:'20kb'}));
app.use(express.static(path.join(__dirname,'..','client')));
app.get('/api/health',(_q,r)=>r.json({status:'ok'}));
app.use('/api/admin',require('./admin-auth.js').router);
app.use('/api/produits',require('./routes/produits.js')); app.use('/api/categories',require('./routes/categories.js'));
app.use('/api/contact',require('./routes/contact.js')); app.use('/api/newsletter',require('./routes/newsletter.js')); 
app.use('/api/commandes',require('./routes/commandes.js'));
app.use('/api/*',(_q,r)=>r.status(404).json({erreur:'Route API introuvable.'}));
app.use((e,_q,r,_n)=>{
    console.error(e);
    if(r.headersSent)return _n(e);
    if(e.type==='entity.parse.failed')
        return r.status(400).json({erreur:'Le JSON envoyé est invalide.'});
    r.status(500).json({erreur:'Une erreur serveur est survenue.'});});
app.listen(PORT,()=>
    console.log('Atelier Kivu prêt sur http://localhost:'+PORT)
);

