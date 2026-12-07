const $=(s,root=document)=>root.querySelector(s);

const grid=$('#product-grid'),status=$('#products-status'),
filters=$('#filters'),dialog=$('#order-dialog'),orderForm=$('#order-form'),toast=$('#toast'),favoritesGrid=$('#favorites-grid'),favoritesStatus=$('#favorites-status'),featuredStatus=$('#featured-status');

let products=[],activeCategory='';
const money=value=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(Number(value));
const esc=value=>Array.from(String(value??''),c=>{
  
  const n=c.charCodeAt(0);
  return n===38?'&amp;':n===60?'&lt;':n===62?'&gt;':n===34?'&quot;':n===39?'&#39;':c;}).join('');

  async function api(url,options={}){
    const response=await fetch(url,{...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});
    let data={};try{data=await response.json()}catch{}if(!response.ok)throw new Error(data.erreur||'Une erreur est survenue.');
    return data
    ;}

function renderProducts(){
  const term=($('#product-search')?.value||'').trim().toLocaleLowerCase('fr');
  const shown=products.filter(p=>(!activeCategory||String(p.categorie_id)===activeCategory)&&(!term||(p.nom+' '+p.description+' '+p.categorie).toLocaleLowerCase('fr').includes(term)));status.hidden=true;if(!shown.length){grid.innerHTML='<p class="load-state">Aucune pièce ne correspond à votre recherche.</p>';
    return
    ;}
    grid.innerHTML=shown.map(p=>'<article class="product-card"><a class="product-image" href="#collection" aria-label="Découvrir '+esc(p.nom)+'"><img loading="lazy" src="'+esc(p.image_url)+'" alt="'+esc(p.nom)+'" onerror="this.src=&#39;/assets/products/panier-moyo.svg&#39;"><span class="product-badge">'+(p.est_vedette?'La pièce signature':p.est_coup_de_coeur?'Coup de cœur':'Fait main')+'</span></a><div class="product-meta"><h3>'+esc(p.nom)+'</h3><span class="price">'+money(p.prix)+'</span></div><div class="product-category">'+esc(p.categorie)+'</div><p class="product-desc">'+esc(p.description)+'</p><button class="order-button" data-order="'+Number(p.id)+'" '+(Number(p.stock)<1?'disabled':'')+'>'+(Number(p.stock)<1?'Épuisé':'Choisir cette pièce ↗')+'</button></article>').join('');}
    
function renderFilters(categories){
  filters.innerHTML='<button class="filter-chip is-active" data-category="">Tout voir <span>'+String(products.length).padStart(2,'0')+'</span></button>'+categories.map(c=>'<button class="filter-chip" data-category="'+Number(c.id)+'">'+esc(c.nom)+'</button>').join('')
  ;}

let featuredProducts=[],featuredIndex=0;
function showFeaturedProduct(p){
  
  if(!p)
    return;$('#featured-image').src=p.image_url;$('#featured-image').alt=p.nom;$('#featured-title').textContent=p.nom;$('#featured-description').textContent=p.description;$('#featured-price').textContent=money(p.prix);
  const b=$('#featured-order');
  b.dataset.order=p.id;b.disabled=Number(p.stock)<1;b.innerHTML=(b.disabled?'Épuisé':'Commander cette pièce')+' <span>↗</span>'
  ;}

async function loadFeatured(){
  try{
    const p=await api('/api/produits/vedette');
    featuredProducts=products.length?products:[p];
    featuredIndex=Math.max(0,featuredProducts.findIndex(item=>Number(item.id)===Number(p.id)));
    showFeaturedProduct(featuredProducts[featuredIndex]);
    featuredStatus.hidden=true
    ;}
    catch(e){
      featuredStatus.textContent='La pièce vedette ne peut pas être chargée pour le moment.'
      ;}}

function showNextFeatured(){
  if(featuredProducts.length<2)
    return;
  featuredIndex=(featuredIndex+1)%featuredProducts.length;
  showFeaturedProduct(featuredProducts[featuredIndex])
  ;}
const featuredImageSwitch=$('#featured-image-switch');
featuredImageSwitch.addEventListener('click',showNextFeatured);
featuredImageSwitch.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showNextFeatured()
  ;}});

if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(()=>{
  
  if(featuredProducts.length>1&&!document.hidden&&!dialog.open)showNextFeatured();},6000);
async function loadFavorites(){
  try{const items=await api('/api/produits/coups-de-coeur');
    favoritesStatus.hidden=true;if(!items.length){
      favoritesStatus.hidden=false;
      favoritesStatus.textContent='Aucun coup de cœur à afficher pour le moment.';
      favoritesGrid.innerHTML='';
      return
      ;}
      favoritesGrid.innerHTML=items.map(
        p=>'<article class="product-card"><a class="product-image" href="#collection" aria-label="Découvrir '+esc(p.nom)+'"><img loading="lazy" src="'+esc(p.image_url)+'" alt="'+esc(p.nom)+'"><span class="product-badge">Coup de cœur</span></a><div class="product-meta"><h3>'+esc(p.nom)+'</h3><span class="price">'+money(p.prix)+'</span></div><div class="product-category">'+esc(p.categorie)+'</div><p class="product-desc">'+esc(p.description)+'</p><button class="order-button" data-order="'+Number(p.id)+'" '+(Number(p.stock)<1?'disabled':'')+'>'+(Number(p.stock)<1?'Épuisé':'Choisir cette pièce ↗')+'</button></article>').join('');}
        catch(e){
          favoritesStatus.textContent='Les coups de cœur ne peuvent pas être chargés pour le moment.'
          ;}}

async function loadStore(){
  try{
    const [items,categories]=await Promise.all([api('/api/produits'),api('/api/categories')]);
    products=items;renderFilters(categories);
    renderProducts();
    loadFeatured();
    loadFavorites();
    if(!products.length){status.hidden=false;status.textContent='La collection est momentanément vide.';}}
    catch(e){
      status.hidden=false;status.textContent='Impossible de charger la collection. Vérifie que le serveur et PostgreSQL sont démarrés, puis actualise la page.';grid.innerHTML='';}}

filters.addEventListener('click',e=>{
  const b=e.target.closest('[data-category]');
  if(!b)
    return;
  activeCategory=b.dataset.category;
  filters.querySelectorAll('.filter-chip').forEach(x=>x.classList.toggle('is-active',x===b));
  renderProducts();});
$('#product-search').addEventListener('input',renderProducts);
document.addEventListener('click',e=>{
  const b=e.target.closest('#featured-order,[data-order]');
  
  if(!b||b.disabled)return;
  const p=products.find(x=>Number(x.id)===Number(b.dataset.order));
  if(!p||Number(p.stock)<1)
    return;
  orderForm.reset();
  const submit=orderForm.querySelector('[type=submit]');
  submit.disabled=false;submit.textContent='Confirmer la commande ↗';orderForm.elements.produit_id.value=p.id;
  orderForm.elements.quantite.max=Math.min(99,Number(p.stock));$('#order-product').textContent=p.nom+' · '+money(p.prix)+' · '+p.stock+' en stock';$('#order-message').textContent='';$('#order-message').className='form-message';
  dialog.showModal()
  ;});
$('.dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
orderForm.addEventListener('submit',async e=>{

  e.preventDefault();
  const button=orderForm.querySelector('[type=submit]'),msg=$('#order-message'),
  form=new FormData(orderForm);
  button.disabled=true;msg.className='form-message';
  msg.textContent='Enregistrement en cours…';
  
  let submitted=false;
  try{
    const result=await api('/api/commandes',{method:'POST',body:JSON.stringify({nom:form.get('nom'),email:form.get('email'),telephone:form.get('telephone'),articles:[{produit_id:Number(form.get('produit_id')),quantite:Number(form.get('quantite'))}]})});
    msg.textContent='Votre commande a bien été reçue ! Référence : #'+result.commande_id+' · Total : '+money(result.total);
    msg.className='form-message success';button.textContent='Commande reçue ✓';submitted=true;
    await loadStore();
  }catch(err){msg.textContent=err.message;msg.className='form-message error';}
  finally{if(!submitted)button.disabled=false;}
});
function bindPostForm(formId,url,messageId,bodyFromForm,successText){const form=$(formId),msg=$(messageId);let hideTimer;form.addEventListener('submit',async e=>{e.preventDefault();clearTimeout(hideTimer);const button=form.querySelector('[type=submit]');button.disabled=true;msg.className='form-message';msg.textContent='Envoi en cours…';try{const result=await api(url,{method:'POST',body:JSON.stringify(bodyFromForm(new FormData(form)))});msg.textContent=result.message||successText;form.reset();hideTimer=setTimeout(()=>{msg.textContent='';msg.className='form-message';},5000);}catch(err){msg.textContent=err.message;msg.className='form-message error';}finally{button.disabled=false;}});}
bindPostForm('#contact-form','/api/contact','#contact-message',f=>({nom:f.get('nom'),email:f.get('email'),message:f.get('message')}),'Message envoyé.');
bindPostForm('#newsletter-form','/api/newsletter','#newsletter-message',f=>({email:f.get('email')}),'Inscription réussie.');
const menu=$('.menu-toggle'),nav=$('.nav-links');menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});nav.addEventListener('click',e=>{if(e.target.closest('a')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');}});
$('#year').textContent=new Date().getFullYear();loadStore();
