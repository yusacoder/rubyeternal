/* Eternal CMS public approved-content adapter. No authentication or write capability. */
(function(root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.EternalCMS = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  "use strict";
  var portal = "https://basvuru.eternalproduction.net";
  var uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function plain(value, max, nonempty) {
    return typeof value === "string" && value.length <= max && (!nonempty || value.trim().length > 0);
  }
  function number(value, min, max) { return Number.isFinite(value) && value >= min && value <= max; }
  function media(value) { return value === null || (typeof value === "string" && uuid.test(value)); }
  function color(value) { return typeof value === "string" && /^#[a-f0-9]{6}$/i.test(value); }
  function safeHttps(value) {
    if (!plain(value, 1000) || /[\x00-\x20\\]/.test(value)) return false;
    try {
      var url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password && !url.port && url.hostname.includes(".");
    } catch (_) { return false; }
  }
  function content(c) {
    if (!c || typeof c !== "object" || Array.isArray(c) ||
        !plain(c.name,72,true) || !plain(c.bio,600,false) || !media(c.avatar) || !media(c.background) ||
        !color(c.color) || !color(c.surface) || !number(c.zoom,1,3) || !number(c.x,0,100) ||
        !number(c.y,0,100) || !number(c.blur,0,24) || !number(c.shade,0,90) ||
        !Array.isArray(c.socials) || c.socials.length > 12 ||
        !c.socials.every(function(s){return s && plain(s.label,40,true) && safeHttps(s.url);}) ||
        !Array.isArray(c.cards) || c.cards.length > 12 ||
        !c.cards.every(function(k){return k && plain(k.title,70,true) && plain(k.description,350,false) && media(k.image) && (k.url === undefined || safeHttps(k.url));}) ||
        !Array.isArray(c.pages) || c.pages.length > 5 ||
        !c.pages.every(function(p){return p && plain(p.title,50,true) && plain(p.text,2000,false);})) return null;
    // Intentionally project only approved, typed public keys. Never merge arbitrary server object keys.
    return {name:c.name,bio:c.bio,avatar:c.avatar,background:c.background,color:c.color,surface:c.surface,
      zoom:c.zoom,x:c.x,y:c.y,blur:c.blur,shade:c.shade,
      socials:c.socials.map(function(s){return {label:s.label,url:s.url};}),
      cards:c.cards.map(function(k){return {title:k.title,description:k.description,image:k.image,url:k.url};}),
      pages:c.pages.map(function(p){return {title:p.title,text:p.text};})};
  }
  var overrideFields = new Set(["name","bio","avatar","background","color","surface","zoom","x","y","blur","shade","socials","cards","pages","template","mobile","mobileBackground","mobileX","mobileY","mobileZoom","desktop","desktopBackground","desktopX","desktopY","desktopZoom"]);
  function approved(value) {
    if(!value || !Array.isArray(value.overrides) || value.overrides.length > 30 ||
      !value.overrides.every(function(k){return typeof k==="string"&&overrideFields.has(k);}))return null;
    var c=content(value.content);
    return c?{content:c,overrides:Array.from(new Set(value.overrides))}:null;
  }
  function publicProjection(value, host) {
    var s = value && value.site;
    if (!s || s.host !== host || !uuid.test(String(s.id || "")) || !uuid.test(String(s.revisionId || ""))) return null;
    return approved({content:s.content,overrides:value.overrides});
  }
  function image(id) { return typeof id === "string" && uuid.test(id) ? portal + "/api/partner-media/" + encodeURIComponent(id) : ""; }
  function platform(value) {
    try {
      var h = new URL(value).hostname.toLowerCase();
      var known = {"instagram.com":"instagram","tiktok.com":"tiktok","youtube.com":"youtube","youtu.be":"youtube","discord.com":"discord","discord.gg":"discord","spotify.com":"spotify","kick.com":"kick","threads.net":"threads","threads.com":"threads","x.com":"x","twitter.com":"x","pinterest.com":"pinterest","github.com":"github","twitch.tv":"twitch","whatsapp.com":"whatsapp","telegram.me":"telegram","t.me":"telegram"};
      for (var domain of Object.keys(known)) if (h === domain || h.endsWith("." + domain)) return known[domain];
    } catch (_) {}
    return "website";
  }
  function icon(p) {
    var known = {instagram:"fa-brands fa-instagram",tiktok:"fa-brands fa-tiktok",youtube:"fa-brands fa-youtube",discord:"fa-brands fa-discord",spotify:"fa-brands fa-spotify",kick:"fa-solid fa-bolt",threads:"fa-brands fa-threads",x:"fa-brands fa-x-twitter",pinterest:"fa-brands fa-pinterest",github:"fa-brands fa-github",twitch:"fa-brands fa-twitch",whatsapp:"fa-brands fa-whatsapp",telegram:"fa-brands fa-telegram"};
    return known[p] || "fa-solid fa-globe";
  }
  function applyCosplay(data, revision) {
    if(!revision)return data;
    var c=revision.content,has=function(k){return revision.overrides.includes(k);};
    if(has("name")){var oldName=data.site.name;data.site.title=typeof data.site.title==="string"&&oldName&&data.site.title.includes(oldName)?data.site.title.replace(oldName,c.name):c.name;data.site.name=c.name;data.profile.name=c.name;data.profile.avatarFallback=c.name.slice(0,1);}
    if(has("bio")){data.site.description=c.bio;data.profile.description=c.bio;}
    if(has("avatar")&&c.avatar)data.profile.avatar=image(c.avatar);
    if(has("background")&&c.background)data.background.image=image(c.background);
    if(has("blur"))data.background.blur=c.blur;
    if(has("shade"))data.background.darkness=c.shade;
    if(has("zoom"))data.background.zoom=Math.min(1.5,c.zoom);
    if(has("x"))data.background.positionX=c.x;
    if(has("y"))data.background.positionY=c.y;
    if(has("color"))data.theme.accent=c.color;
    if(has("surface"))data.theme.surface=c.surface;
    if(has("socials"))data.accounts=c.socials.map(function(s){var p=platform(s.url);return {name:s.label,platform:s.label,username:"",url:s.url,icon:p};});
    return data;
  }
  function applyRuby(data, revision) {
    if(!revision)return data;
    var c=revision.content,has=function(k){return revision.overrides.includes(k);};
    if(has("name"))data.profile.name=c.name;
    if(has("bio"))data.profile.description=c.bio;
    if(has("avatar")&&c.avatar)data.profile.avatar=image(c.avatar);
    if(has("background")&&c.background)data.appearance.backgroundImage=image(c.background);
    if(has("blur"))data.appearance.backgroundBlur=c.blur;
    if(has("shade"))data.appearance.backgroundDarkness=c.shade/100;
    if(has("zoom"))data.appearance.backgroundZoom=c.zoom;
    if(has("color"))data.appearance.accentColor=c.color;
    if(has("socials")){data.socials.items=c.socials.map(function(s){return {name:s.label,icon:icon(platform(s.url)),url:s.url};});data.socials.enabled=data.socials.items.length>0;}
    return data;
  }
  function applyKone(data, revision) {
    if(!revision)return data;
    var c=revision.content,has=function(k){return revision.overrides.includes(k);};
    if(has("name"))data.name=c.name;
    if(has("bio"))data.bio=c.bio;
    if(has("avatar")&&c.avatar)data.logo=image(c.avatar);
    // Legacy site has 16 links (one mailto); retain all original accounts.
    return data;
  }
  function applyGissy(data,revision) {
    if(!revision)return data;
    var c=revision.content,has=function(k){return revision.overrides.includes(k);};
    if(has("name"))data.profile.name=c.name;
    if(has("bio")){if(data.profile.bio&&typeof data.profile.bio==="object")data.profile.bio.tr=c.bio;else data.profile.bio=c.bio;}
    if(has("avatar")&&c.avatar)data.profile.avatarUrl=image(c.avatar);
    if(has("background")&&c.background)data.background.imageUrl=image(c.background);
    if(has("blur"))data.background.blur=c.blur;
    if(has("shade"))data.background.overlayOpacity=c.shade;
    if(has("x")||has("y")){
      var old=String(data.background.position||"center").split(/\s+/),ox=old[0]||"center",oy=old[1]||"center";
      data.background.position=(has("x")?c.x+"%":ox)+" "+(has("y")?c.y+"%":oy);
    }
    // Preserve English, reporting, dubbing projects and original social metadata.
    return data;
  }
  function applySenpai(data,revision) {
    if(!revision)return data;
    var c=revision.content,has=function(k){return revision.overrides.includes(k);};
    if(has("name")){data.profile.name=c.name;data.profile.avatarFallback=c.name.slice(0,1);}
    if(has("bio"))data.profile.bio=c.bio;
    if(has("avatar")&&c.avatar)data.profile.photoUrl=image(c.avatar);
    if(has("background")&&c.background)data.background.image=image(c.background);
    if(has("blur"))data.background.blur=c.blur;
    if(has("shade"))data.background.shade=c.shade/100;
    if(has("zoom"))data.background.zoom=Math.min(2.5,c.zoom);
    if(has("x"))data.background.positionX=c.x;
    if(has("y"))data.background.positionY=c.y;
    if(has("color"))data.theme.accent=c.color;
    if(has("surface"))data.theme.surface=c.surface;
    if(has("socials"))data.accounts=c.socials.map(function(s,i){var p=platform(s.url);return {name:s.label,platform:p,username:s.label,icon:p,url:s.url,visible:true,order:i+1};});
    return data;
  }
  function applyTeigu(data,revision,isTurkish) {
    if(!revision)return data;
    var c=revision.content,has=function(k){return revision.overrides.includes(k);};
    if(has("name"))data.profile.name=c.name;
    if(has("bio")&&isTurkish)data.profile.description=c.bio;
    if(has("avatar")&&c.avatar)data.profile.avatar=image(c.avatar);
    if(has("background")&&c.background)data.appearance.backgroundImage=image(c.background);
    if(has("blur"))data.appearance.backgroundBlur=c.blur;
    if(has("shade"))data.appearance.backgroundDarkness=c.shade/100;
    if(has("zoom"))data.appearance.backgroundZoom=c.zoom;
    if(has("color"))data.appearance.accentColor=c.color;
    return data;
  }
  function applyMtg(data,revision) {
    if(!revision)return data;
    var c=revision.content,has=function(k){return revision.overrides.includes(k);};
    if(has("name"))data.profile.name=c.name;
    if(has("bio"))data.profile.bio=c.bio;
    if(has("avatar")&&c.avatar)data.profile.avatarUrl=image(c.avatar);
    if(has("background")&&c.background)data.theme.backgroundImageUrl=image(c.background);
    if(has("blur"))data.theme.blurAmount=c.blur+"px";
    if(has("shade"))data.theme.brightness=(100-c.shade)+"%";
    return data;
  }
  function applyRias(data,revision) {
    if(!revision||data.suspension?.active)return data;
    var c=revision.content,has=function(k){return revision.overrides.includes(k);};
    if(has("name"))data.profile.name=c.name;
    if(has("bio"))data.profile.bio=c.bio;
    if(has("avatar")&&c.avatar)data.profile.avatar=image(c.avatar);
    if(has("socials"))data.links=c.socials.map(function(s){return {title:s.label,description:"",url:s.url,icon:platform(s.url),image:""};});
    return data;
  }
  async function read() {
    if (typeof location === "undefined" || !["http:","https:"].includes(location.protocol)) return null;
    var ctrl=new AbortController(),timer=setTimeout(function(){ctrl.abort();},6000);
    try {
      var r=await fetch("/api/eternal-content",{cache:"no-store",credentials:"omit",redirect:"error",signal:ctrl.signal});
      if (!r.ok) return null;
      return approved(await r.json());
    } catch (_) { return null; } finally { clearTimeout(timer); }
  }
  return {portal:portal,content:content,publicProjection:publicProjection,read:read,
    applyCosplay:applyCosplay,applyRuby:applyRuby,applyKone:applyKone,applyGissy:applyGissy,applySenpai:applySenpai,applyTeigu:applyTeigu,applyMtg:applyMtg,applyRias:applyRias};
});
