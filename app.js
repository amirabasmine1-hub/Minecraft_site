// Configure these two public values in config.js before deployment.
const CONFIG = window.CRAFTORIA_CONFIG || { supabaseUrl: "", supabaseAnonKey: "", serverIp: "play.example.net" };
const categories = ["اکانت ماینکرفت","آیتم","رنک","خدمات سرور","ساخت‌وساز","اسکین","سایر"];
const $ = s => document.querySelector(s);
const toast = (msg) => { const el=$("#toast"); el.textContent=msg; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2600); };
let db = null, user = null, newsItems = [], products = [];
if (CONFIG.supabaseUrl && CONFIG.supabaseAnonKey && window.supabase) db = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);

function showModal(id){ $("#"+id)?.classList.add("open"); }
function closeModal(el){ el.closest(".modal")?.classList.remove("open"); }
document.querySelectorAll("[data-modal]").forEach(b=>b.addEventListener("click",()=>showModal(b.dataset.modal)));
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b)));
document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)m.classList.remove("open")}));
$("#hamburger").addEventListener("click",()=>$("#nav").classList.toggle("open"));
$("#nav").querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>$("#nav").classList.remove("open")));
$("#year").textContent=new Date().getFullYear();
$("#serverIp").textContent=CONFIG.serverIp || "play.example.net";
$("#copyIp").addEventListener("click",()=>copyText($("#serverIp").textContent));
document.querySelectorAll("[data-copy]").forEach(b=>b.addEventListener("click",()=>copyText(b.dataset.copy)));
async function copyText(value){try{await navigator.clipboard.writeText(value);toast("کپی شد!")}catch{toast("کپی خودکار ممکن نیست؛ متن را انتخاب کنید.")}}
let pct=0;const loading=setInterval(()=>{pct=Math.min(100,pct+2);$("#loadbar").style.width=pct+"%";$("#loadpct").textContent=pct+"%";if(pct===100){clearInterval(loading);setTimeout(()=>$("#loader").classList.add("hide"),180)}},100);

function safe(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function money(n){return new Intl.NumberFormat("fa-IR").format(Number(n)||0)+" تومان"}
function renderNews(list){const grid=$("#newsGrid");if(!list.length){grid.innerHTML='<div class="empty-state">هنوز خبر تأییدشده‌ای منتشر نشده است. خبرها پس از ثبت همراه با منبع معتبر نمایش داده می‌شوند.</div>';return}
 grid.innerHTML=list.map(n=>`<article class="content-card"><div class="card-image">${n.image_url?`<img loading="lazy" src="${safe(n.image_url)}" alt="">`:"▦"}</div><div class="card-body"><div class="card-meta"><span>${safe(n.category||"خبر")}</span><span>${new Date(n.published_at||n.created_at).toLocaleDateString("fa-IR")}</span></div><h3>${safe(n.title)}</h3><p>${safe(n.description)}</p><a class="source-link" href="${safe(n.source_url)}" target="_blank" rel="noopener noreferrer">مشاهده منبع ↗</a></div></article>`).join("");}
function renderProducts(list){const grid=$("#productGrid");if(!list.length){grid.innerHTML='<div class="empty-state">فعلاً آگهی فعالی وجود ندارد. اولین آگهی را ثبت کنید.</div>';return}
 grid.innerHTML=list.map(p=>`<article class="content-card"><div class="card-image">${p.image_url?`<img loading="lazy" src="${safe(p.image_url)}" alt="">`:"▣"}</div><div class="card-body"><div class="card-meta"><span>${safe(p.categories?.name||"محصول")}</span><span>${p.status==="available"?"موجود":"ناموجود"}</span></div><h3>${safe(p.title)}</h3><p>${safe(p.description)}</p><div class="product-price">${money(p.price_toman)}</div><div class="seller">فروشنده: ${safe(p.profiles?.display_name||"کاربر ماینکرفت")}</div>${p.owner_id===user?.id?`<button class="chip" data-delete="${p.id}">حذف آگهی من</button>`:""}</div></article>`).join("");
 grid.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteProduct(b.dataset.delete)));}
function renderCategories(){const cats=[...new Set(newsItems.map(n=>n.category).filter(Boolean))];$("#newsCats").innerHTML='<button class="chip selected" data-cat="all">همه</button>'+cats.map(c=>`<button class="chip" data-cat="${safe(c)}">${safe(c)}</button>`).join("");$("#newsCats").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{ $("#newsCats .selected")?.classList.remove("selected");b.classList.add("selected");filterNews(b.dataset.cat)}));}
function filterNews(cat="all"){const q=$("#newsSearch").value.trim().toLowerCase();renderNews(newsItems.filter(n=>(cat==="all"||n.category===cat)&&(`${n.title} ${n.description}`).toLowerCase().includes(q)))}
$("#newsSearch").addEventListener("input",()=>filterNews($("#newsCats .selected")?.dataset.cat||"all"));
$("#productSearch").addEventListener("input",filterProducts);$("#productCat").addEventListener("change",filterProducts);
function filterProducts(){const q=$("#productSearch").value.toLowerCase(),c=$("#productCat").value;renderProducts(products.filter(p=>(c==="all"||p.category_id===c)&&(`${p.title} ${p.description}`).toLowerCase().includes(q)))}
function fillCategories(){const opts=categories.map((c,i)=>`<option value="${i+1}">${c}</option>`).join("");$("#productCat").insertAdjacentHTML("beforeend",opts);$("#pCategory").innerHTML=opts;}
async function loadData(){
 if(!db){$("#newsGrid").innerHTML='<div class="empty-state">برای فعال شدن اخبار و بازارچه، آدرس و کلید عمومی Supabase را در config.js تنظیم کنید.</div>';$("#productGrid").innerHTML='<div class="empty-state">اتصال پایگاه داده هنوز پیکربندی نشده است.</div>';return;}
 const [n,p,auth]=await Promise.all([db.from("news").select("*").eq("is_published",true).order("published_at",{ascending:false}).limit(30),db.from("products").select("*, categories(name), profiles(display_name)").eq("status","available").order("created_at",{ascending:false}).limit(60),db.auth.getUser()]);
 user=auth.data.user||null;
 if(n.error)toast("دریافت خبرها با خطا روبه‌رو شد.");else{newsItems=n.data||[];renderCategories();filterNews();}
 if(p.error)toast("دریافت آگهی‌ها با خطا روبه‌رو شد.");else{products=p.data||[];filterProducts();}
}
async function ensureLogin(){if(user)return true;showModal("authModal");return false}
$("#authForm").addEventListener("submit",async e=>{e.preventDefault();if(!db)return toast("ابتدا Supabase را پیکربندی کنید.");const {error}=await db.auth.signInWithOtp({email:$("#authEmail").value,options:{emailRedirectTo:location.origin}});if(error)toast(error.message);else toast("لینک ورود به ایمیل شما ارسال شد.");});
$("#newProduct").addEventListener("click",async()=>{if(!db)return toast("اتصال پایگاه داده تنظیم نشده است.");if(await ensureLogin())showModal("productModal")});
$("#productForm").addEventListener("submit",async e=>{e.preventDefault();if(!await ensureLogin())return;const payload={owner_id:user.id,title:$("#pTitle").value.trim(),description:$("#pDesc").value.trim(),price_toman:Number($("#pPrice").value),category_id:Number($("#pCategory").value),image_url:$("#pImage").value.trim()||null,status:"available"};const {error}=await db.from("products").insert(payload);if(error)toast("ثبت آگهی ناموفق بود: "+error.message);else{toast("آگهی ثبت شد.");$("#productModal").classList.remove("open");e.target.reset();await loadData();}});
async function deleteProduct(id){if(!confirm("آگهی خود را حذف می‌کنید؟"))return;const {error}=await db.from("products").delete().eq("id",id);if(error)toast("حذف انجام نشد: "+error.message);else{toast("آگهی حذف شد.");await loadData();}}
fillCategories();loadData();