const $=(s,r=document)=>r.querySelector(s), 

form=$('#product-form'), 
list=$('#admin-products'), 
status=$('#admin-status'), 
message=$('#admin-message');let categories=[],products=[];

const money=value=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(Number(value));

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(url,options={}){
    
    const r=await fetch(url,{...options,credentials:'same-origin',headers:{'Content-Type':'application/json',...(options.headers||{})}});let d={};try{d=await r.json()}
    catch{

    }
    if(!r.ok)throw Error(d.erreur||'Erreur serveur.');
    return d
    ;}

const loginForm=$('#admin-login-form'),loginMessage=$('#login-message'),loginPanel=$('#admin-login'),adminContent=$('#admin-content');
$('#toggle-password').addEventListener('click',e=>{
    
    const input=$('#admin-password'),visible=input.type==='password';
    input.type=visible?'text':'password';e.currentTarget.textContent=visible?'Masquer':'Afficher';
    e.currentTarget.setAttribute('aria-pressed',String(visible))
    ;});

function showAdmin(authenticated){loginPanel.hidden=authenticated;
    adminContent.hidden=!authenticated;if(authenticated)load();}
loginForm.addEventListener('submit',async e=>{
    
    e.preventDefault();loginMessage.className='form-message';loginMessage.textContent='Connexion…';
    
    const data=new FormData(loginForm);
    try{
        await api('/api/admin/login',{method:'POST',body:JSON.stringify({username:data.get('username'),password:data.get('password')})});loginForm.reset();showAdmin(true);}
        
        catch(err){
            loginMessage.className='form-message error';loginMessage.textContent=err.message==='Failed to fetch'?'Serveur inaccessible. Redémarre Express puis réessaie.':err.message;}});
$('#admin-logout').addEventListener('click',async()=>{
    try{
        await api('/api/admin/logout',{method:'POST'})
        ;}
        finally{showAdmin(false);loginMessage.textContent='Session fermée.';}});
function reset(){
    form.reset();form.elements.id.value='';$('#form-title').textContent='Ajouter un produit';$('#cancel-edit').hidden=true;}
function render(){
    status.hidden=true;
    if(!products.length){status.hidden=false;status.textContent='Aucun produit dans le catalogue.';list.innerHTML='';
        
        return
        ;}
        list.innerHTML=products.map(p=>`<article class="admin-product"><div><strong>${esc(p.nom)}</strong><small>${esc(p.categorie)} · ${money(p.prix)} · stock ${Number(p.stock)}</small></div><div class="admin-row-actions"><button type="button" data-edit="${Number(p.id)}">Modifier</button><button type="button" data-delete="${Number(p.id)}">Supprimer</button></div></article>`).join('');}
async function load(){
    
    try{
        [products,categories]=await Promise.all([api('/api/produits'),api('/api/categories')]);form.elements.categorie_id.innerHTML='<option value="" disabled selected>Choisir une catégorie</option>'+categories.map(c=>`<option value="${Number(c.id)}">${esc(c.nom)}</option>`).join('');render();}catch(e){status.hidden=false;status.textContent='Impossible de charger les produits : '+e.message;}}
form.addEventListener('submit',async e=>{e.preventDefault();
    
    const data=new FormData(form),id=data.get('id'),body={nom:data.get('nom'),description:data.get('description'),image_url:data.get('image_url'),categorie_id:Number(data.get('categorie_id')),prix:Number(data.get('prix')),stock:Number(data.get('stock')),est_vedette:form.elements.est_vedette.checked,est_coup_de_coeur:form.elements.est_coup_de_coeur.checked};
    const button=form.querySelector('[type=submit]');button.disabled=true;message.className='form-message';message.textContent='Enregistrement…';
    try{
        await api(id?`/api/produits/${id}`:'/api/produits',{method:id?'PUT':'POST',body:JSON.stringify(body)});message.textContent=id?'Produit modifié.':'Produit ajouté.';message.className='form-message success';reset();await load();}
        catch(err){
            message.textContent=err.message;message.className='form-message error';}
            finally{button.disabled=false;}});
$('#cancel-edit').addEventListener('click',reset);
list.addEventListener('click',async e=>{
    
    const edit=e.target.closest('[data-edit]'),del=e.target.closest('[data-delete]');
    if(edit){
        const p=products.find(x=>Number(x.id)===Number(edit.dataset.edit));
        if(!p)
            return;
        for(
            const key of ['nom','description','image_url','categorie_id','prix','stock'])form.elements[key].value=p[key];
            form.elements.id.value=p.id;
            form.elements.est_vedette.checked=p.est_vedette;
            form.elements.est_coup_de_coeur.checked=p.est_coup_de_coeur;$('#form-title').textContent='Modifier le produit';$('#cancel-edit').hidden=false;form.scrollIntoView({behavior:'smooth'});}
            if(del){
                try{
                    await api('/api/produits/'+del.dataset.delete,{method:'DELETE'});
                    await load();}
                    catch(err){
                        status.hidden=false;status.textContent=err.message;
                    }}});
                    
$('#order-lookup').addEventListener('submit',async e=>{
    e.preventDefault();
    
    const id=new FormData(e.currentTarget).get('id'),out=$('#order-status'),detail=$('#order-detail');out.className='form-message';out.textContent='Recherche…';detail.innerHTML='';
    try{
        const o=await api('/api/commandes/'+encodeURIComponent(id));
        out.textContent=`Commande #${o.commande_id} · ${new Date(o.date_commande).toLocaleString('fr-FR')} · ${esc(o.statut)} · ${money(o.total)}`;
        const purchases=o.lignes.length?`<ul>${o.lignes.map(l=>`<li>${esc(l.produit||'Produit supprimé')} × ${Number(l.quantite)} — ${money(l.sous_total)}</li>`).join('')}</ul>`:'<p>Aucun achat dans cette commande.</p>';detail.innerHTML=`<p>Client : ${esc(o.client_nom)} — ${esc(o.email)} ${o.telephone?`· ${esc(o.telephone)}`:''}</p><h3>Articles</h3>${purchases}`;}
        catch(err){
            out.className='form-message error';out.textContent=err.message;}});
api('/api/admin/session').then(()=>showAdmin(true)).catch(()=>showAdmin(false));
