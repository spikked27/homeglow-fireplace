/* HomeGlow Fireplace card · MIT */
const TYPE = "homeglow-fireplace-card";
const TAG = "homeglow-fireplace-editor";
const sizes = [["compact","Compact"],["medium","Medium"],["full","Full"]];
const known = [
  ["power", "switch", "Power"], ["heat", "select", "Heat level"],
  ["target", "number", "Target temperature"], ["ambient", "sensor", "Room temperature"],
  ["flame", "select", "Flame color"], ["brightness", "select", "Flame brightness"],
  ["stripColor", "select", "Strip color"], ["stripMode", "select", "Strip mode"],
  ["preset", "select", "Preset"], ["timer", "select", "Shutoff timer"]
];
const lighting = new Set(["flame", "brightness", "stripColor", "stripMode"]);
const controls = new Set(["switch", "select", "number", "sensor"]);
const normalize = value => String(value ?? "").toLowerCase().replace(/[^a-z0-9]/g,"");
const icon = name => { const el = document.createElement("ha-icon"); el.icon = "mdi:" + name; return el; };
function element(tag, cls, value) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (value !== undefined) node.textContent = value;
  return node;
}
function setText(node, value) { if (node.textContent !== value) node.textContent = value; }
function identify(entry, state, domain) {
  const names = [entry.original_name, entry.translation_key, entry.unique_id, entry.entity_id].map(normalize);
  const byName = known.find(([,type,name]) => domain === type && names.some(n => n.endsWith(normalize(name))));
  if (byName) return byName[0];
  const opts = state?.attributes.options ?? [];
  if (domain === "select" && opts.length > 1) {
    for (const [key, re] of [["flame",/^F\d+$/],["brightness",/^L\d+$/],["stripColor",/^C\d+$/],["stripMode",/^LC\d+$/]]) {
      if (opts.every(v => re.test(v))) return key;
    }
    if (opts.includes("High") && opts.includes("Low") && opts.includes("Off")) return "heat";
    if (opts.includes("Work") && opts.includes("Recreation")) return "preset";
    if (opts.includes("Cancel") && opts.some(v => /^\d+ h$/.test(v))) return "timer";
  }
  return entry.id || entry.unique_id || entry.entity_id;
}
function candidates(hass) {
  const entities = Object.values(hass?.entities ?? {});
  const byDevice = new Map();
  for (const e of entities) {
    if (!e.device_id || e.disabled_by || !controls.has(e.entity_id.split(".")[0])) continue;
    const entries = byDevice.get(e.device_id) ?? [];
    entries.push(e);
    byDevice.set(e.device_id, entries);
  }
  return Object.values(hass?.devices ?? {}).filter(d => {
    const entries = byDevice.get(d.id);
    if (d.disabled_by || !entries) return false;
    const names = [d.name, d.name_by_user, d.model, d.model_id, ...entries.map(e => e.entity_id)];
    if (names.some(name => /homeglow|fireplace/.test(normalize(name))) &&
        entries.some(e => ["esphome", "tuya_local", "localtuya", "tuya"].includes(e.platform))) return true;
    const options = entries.map(e => hass.states[e.entity_id]?.attributes.options ?? []);
    return options.some(o => o.includes("LC0") && o.includes("LC5")) && options.some(o => o.includes("F16"));
  });
}
function autoDevice(hass) {
  const options = candidates(hass);
  if (options.length === 1) return options[0];
  const esphome = new Set(Object.values(hass?.entities ?? {}).filter(e => e.platform === "esphome").map(e => e.device_id));
  const native = options.filter(d => esphome.has(d.id));
  return native.length === 1 ? native[0] : undefined;
}
function syncOptions(select, options) {
  const changed = select.options.length !== options.length ||
    options.some(([value,label],i) => select.options[i]?.value !== value || select.options[i]?.text !== label);
  if (changed) select.replaceChildren(...options.map(([value,label]) => new Option(label,value)));
}
const glyph = '<svg aria-hidden="true" viewBox="0 0 96 96"><rect width="96" height="96" rx="21" fill="#202b30"/><path d="M16 25h64M20 25v43m56-43v43M14 74h68" fill="none" stroke="#e6d4b8" stroke-width="5" stroke-linecap="round"/><path d="M31 56c0-9 9-14 11-25 4 3 7 7 7 12 4-3 7-9 7-13 8 8 13 18 10 27-2 8-9 13-18 13-10 0-17-5-17-14Z" fill="#f38253"/><path d="M42 59c0-4 4-8 6-13 3 4 3 7 4 9l4-4c4 7 1 15-6 16-5 1-8-3-8-8Z" fill="#ffd789"/></svg>';
const style = `
:host{display:block;color:var(--primary-text-color,#232728);font:inherit}*{box-sizing:border-box}
ha-card{display:block;overflow:hidden;border:1px solid var(--divider-color,#d7dad6);background:var(--ha-card-background,var(--card-background-color,#fff));border-radius:var(--ha-card-border-radius,18px)}
header{display:flex;align-items:center;gap:12px;padding:18px 18px 16px;background:linear-gradient(108deg,color-mix(in srgb,#dd915d 12%,transparent),transparent 85%)}
header[data-on=true]{background:linear-gradient(108deg,color-mix(in srgb,#ee9852 27%,transparent),transparent)}
header svg{width:42px;flex:none}.heading{flex:1;min-width:0}.title{font-size:18px;font-weight:650;line-height:1.25;overflow-wrap:anywhere}
.area,.sub{font-size:12px;color:var(--secondary-text-color,#5c6563)}.area{margin-top:3px}
button,select,input{font:inherit;color:inherit}button,select{cursor:pointer}button:disabled,select:disabled,input:disabled{opacity:.52;cursor:default}
button:focus-visible,select:focus-visible,input:focus-visible,summary:focus-visible{outline:2px solid var(--primary-color,#de744c);outline-offset:2px}
.power,.step{display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--divider-color,#ddd);border-radius:12px;background:var(--card-background-color,#fff);min-height:38px;gap:5px;padding:0 10px}.power[aria-pressed=true]{background:#63361f;color:#fff2dd;border-color:#794327}.power ha-icon{--mdc-icon-size:17px}
.content{padding:0 17px}.group:empty,.report:empty,.area:empty{display:none}.row{display:flex;align-items:center;gap:10px;justify-content:space-between;min-height:48px;border-top:1px solid var(--divider-color,#ddd)}.label{font-size:14px;overflow-wrap:anywhere}
select,input{max-width:100%;background:var(--secondary-background-color,#f5f4f1);border:1px solid var(--divider-color,#ddd);border-radius:9px;padding:7px 9px;min-height:35px}
select{max-width:54%}.stepper{display:flex;align-items:center;gap:7px}.step{min-width:34px;min-height:34px;padding:0;font-size:19px}.reading{font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap}.row input{max-width:8em}
details{border-top:1px solid var(--divider-color,#ddd)}summary{padding:13px 0;font-weight:600;cursor:pointer;font-size:14px}.report{padding:12px 17px;color:var(--secondary-text-color,#5c6563)}.error{color:var(--error-color,#ad3527)}[hidden]{display:none!important}
.content{padding-bottom:13px}
.primary,.lights,.extra{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.primary{padding:8px 0 12px}.primary .row,.lights .row,.extra .row{min-width:0}
.primary .row[data-role=ambient],.primary .row[data-role=target]{flex-direction:column;align-items:flex-start;justify-content:space-between;gap:7px;padding:10px 11px;border:0;border-radius:12px;background:var(--secondary-background-color,#f5f4f1)}
.primary .row[data-role=ambient]{order:1}.primary .row[data-role=target]{order:2}
.primary .row[data-role=ambient] .reading{font-size:23px;letter-spacing:-.04em;line-height:34px}
.primary .row[data-role=target] .reading{font-size:17px}.primary .label,.lights .label,.extra .label{font-size:12px;color:var(--secondary-text-color,#5c6563)}
.primary .row[data-role=heat]{order:3;grid-column:1/-1;border:0;min-height:38px;padding:0 2px}.primary .row[data-role=heat] .label{font-size:14px;color:inherit}
.stepper{width:100%;justify-content:space-between;gap:4px}.step{border-radius:50%;min-width:30px;min-height:30px}
.lights,.extra{padding:0 0 9px}.lights .row,.extra .row{flex-direction:column;align-items:stretch;justify-content:flex-start;gap:5px;padding:9px 11px;border:1px solid var(--divider-color,#ddd);border-radius:11px}
.lights select,.extra select{max-width:100%;min-height:28px;padding:2px 0;border:0;border-radius:3px;background:var(--card-background-color,#fff);font-weight:600}
.extra{padding:9px 0 0;border-top:1px solid var(--divider-color,#ddd)}.extra:empty{border:0;padding:0}
.peek{color:var(--secondary-text-color,#5c6563);font-size:12px;margin-top:2px}.peek:empty{display:none}
.disclose{cursor:pointer;color:inherit;background:transparent;border:0;min-height:44px}
.expand{width:44px;border-radius:50%;padding:0}.expand ha-icon{--mdc-icon-size:21px}
.more{width:100%;text-align:left;font-weight:600;border-top:1px solid var(--divider-color,#ddd)}
ha-card[data-size=compact] header{gap:8px;padding:8px 10px}ha-card[data-size=compact] header svg{width:34px}
ha-card[data-size=compact] .title{font-size:16px}ha-card[data-size=compact] .area{display:none}
ha-card[data-size=compact] .power{min-height:44px}
@media(max-width:340px){header{padding:14px 12px;gap:8px}.content{padding:0 12px}.title{font-size:16px}.stepper{gap:4px}}
`;
class HomeGlowCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:"open"});
    this.shadowRoot.innerHTML = `<style>${style}</style><ha-card><header>${glyph}<div class="heading"><div class="title"></div><div class="area"></div><div class="peek" hidden></div></div><button class="power" hidden></button><button class="disclose expand" aria-controls="controls" hidden></button></header><div class="content" id="controls"><div class="group primary"></div><button class="disclose more" aria-controls="secondary" hidden></button><div id="secondary"><details open><summary>Flame &amp; lighting</summary><div class="group lights"></div></details><div class="group extra"></div></div></div><div class="report" aria-live="polite"></div></ha-card>`;
    this.findNode = s => this.shadowRoot.querySelector(s);
    this.rows = new Map();
    this.powerButton = this.findNode(".power");
    this.powerButton.append(icon("power"),element("span"));
    this.expandIcon=icon("chevron-down");
    this.findNode(".expand").append(this.expandIcon);
    for (const button of this.shadowRoot.querySelectorAll(".disclose")) {
      button.onclick=()=>{this.expanded=!this.expanded;this.render();};
    }
    this.powerButton.onclick = () => { const p=this.power; if (p && ["on","off"].includes(p.state.state)) this.call(p,p.state.state==="on"?"turn_off":"turn_on"); };
  }
  static getConfigElement() { return document.createElement(TAG); }
  static getStubConfig() { return {type:"custom:"+TYPE}; }
  setConfig(config) {
    const size=config.size??"full";
    if (!sizes.some(([value])=>value===size)) throw new Error("Choose compact, medium, or full for the HomeGlow card size.");
    if (this.size!==size) this.expanded=false;
    this.size=size; this.config={...config}; this.render();
  }
  set hass(value) { this._hass=value; this.render(); }
  getCardSize() {
    if (!this.expanded && this.size==="compact") return 1;
    if (!this.expanded && this.size==="medium") return 4;
    return Math.max(3,2+Math.ceil(this.rows.size*.9));
  }
  getGridOptions() { return {columns:12,min_columns:6,rows:"auto"}; }
  async call(item,service,data={}) {
    const current=this._hass.states[item.id];
    if (!current || ["unavailable","unknown"].includes(current.state)) return;
    try {
      this.problem="";
      await this._hass.callService(item.domain,service,{entity_id:item.id,...data});
    } catch (err) { this.problem=String(err?.message||err); }
    this.render();
  }
  newRow(item) {
    const el=element("div","row"), label=element("span","label");
    el.append(label);
    const row={el,label,item};
    if (item.domain==="select") {
      row.control=element("select");
      row.control.onchange=()=>this.call(row.item,"select_option",{option:row.control.value});
      row.control.onblur=()=>queueMicrotask(()=>this.render());
    } else if (item.domain==="number") {
      row.control=element("div","stepper"); row.reading=element("span","reading");
      const step=(sign)=>{
        const button=element("button","step",sign<0?"−":"+");
        button.onclick=()=>{ const live=this._hass.states[row.item.id]; if(!live)return;
          const a=live.attributes, n=Number(live.state), v=Number((n+sign*Number(a.step??1)).toFixed(6));
          if(Number.isFinite(n)&&v>=Number(a.min)&&v<=Number(a.max)) this.call(row.item,"set_value",{value:v}); };
        return button;
      };
      row.minus=step(-1); row.plus=step(1); row.control.append(row.minus,row.reading,row.plus);
    } else if (item.domain==="switch") {
      row.control=element("button","step");
      row.control.onclick=()=>this.call(row.item,row.item.state.state==="on"?"turn_off":"turn_on");
    } else { row.control=element("span","reading"); }
    el.append(row.control);
    return row;
  }
  updateRow(row,item) {
    const previous = row.item?.state.state;
    row.item=item;
    row.el.dataset.role=item.key;
    const {state,name,domain}=item, a=state.attributes;
    const off=["unknown","unavailable"].includes(state.state);
    setText(row.label,name);
    if(domain==="select") {
      const opts=a.options??[];
      const entries=opts.map(v=>[v,v]);
      if(off || !opts.includes(state.state)) entries.unshift(["",off?"Unavailable":"—"]);
      syncOptions(row.control,entries);
      if(this.shadowRoot.activeElement!==row.control || previous!==state.state || off || !opts.includes(row.control.value)) row.control.value=opts.includes(state.state)?state.state:"";
      row.control.disabled=off || !opts.length; row.control.setAttribute("aria-label",name);
    } else if(domain==="number") {
      setText(row.reading,off?"—":state.state+" "+(a.unit_of_measurement??""));
      row.minus.disabled=off || Number(state.state)<=Number(a.min);
      row.plus.disabled=off || Number(state.state)>=Number(a.max);
      row.minus.setAttribute("aria-label","Decrease "+name); row.plus.setAttribute("aria-label","Increase "+name);
    } else if(domain==="switch") {
      setText(row.control,off?"Unavailable":state.state==="on"?"On":"Off");
      row.control.disabled=off; row.control.setAttribute("aria-label",name);
    } else { setText(row.control,off?"—":(state.state+" "+(a.unit_of_measurement??"")).trim()); }
  }
  render() {
    const h=this._hass;
    if(!h||!this.config)return;
    const d=this.config.device_id?h.devices?.[this.config.device_id]:autoDevice(h);
    const display=d?.name_by_user||d?.name||"HomeGlow Fireplace";
    setText(this.findNode(".title"),display);
    setText(this.findNode(".area"),h.areas?.[d?.area_id]?.name||"");
    const items=[];
    for(const e of Object.values(h.entities??{})) {
      if(!d||e.device_id!==d.id||e.disabled_by||e.hidden_by||e.entity_category==="diagnostic")continue;
      const id=e.entity_id, domain=id.split(".")[0]; if(!controls.has(domain))continue;
      const state=h.states[id]??{state:"unavailable",attributes:{}};
      const key=identify(e,state,domain);
      const name=e.name||e.original_name||state.attributes.friendly_name?.replace(display+" ","")||known.find(x=>x[0]===key)?.[2]||id;
      items.push({key,id,domain,state,name});
    }
    const order=key=>{const i=known.findIndex(x=>x[0]===key);return i<0?100:i;};
    for (const [key,domain] of [["power","switch"],["target","number"]]) {
      const matches=items.filter(i=>i.domain===domain);
      if (matches.length===1) matches[0].key=key;
    }
    items.sort((a,b)=>order(a.key)-order(b.key)||a.name.localeCompare(b.name));
    this.power=items.find(i=>i.key==="power");
    const p=this.power, on=p?.state.state==="on";
    this.powerButton.hidden=!p; this.powerButton.disabled=!["on","off"].includes(p?.state.state);
    this.powerButton.setAttribute("aria-pressed",String(on)); this.powerButton.setAttribute("aria-label",p?.name||"Power");
    setText(this.powerButton.lastChild,this.powerButton.disabled?"Unavailable":on?"On":"Off");
    this.findNode("header").dataset.on=String(on);
    const groups=new Map([["primary",[]],["lights",[]],["extra",[]]]);
    const keep=new Set();
    for(const item of items.filter(i=>i!==p)) {
      // Stable registry IDs preserve focus across entity renames when available.
      const reg=h.entities[item.id];
      const k=reg.id||reg.unique_id||item.key;
      const row=this.rows.get(k)??this.newRow(item); this.rows.set(k,row); keep.add(k);
      this.updateRow(row,item);
      const group=lighting.has(item.key)?"lights":(["ambient","target","heat"].includes(item.key)?"primary":"extra");
      groups.get(group).push(row.el);
    }
    for(const [k,row] of this.rows)if(!keep.has(k)){row.el.remove();this.rows.delete(k);}
    for(const [name,nodes] of groups){const parent=this.findNode("."+name);nodes.forEach((node,i)=>{if(parent.children[i]!==node)parent.insertBefore(node,parent.children[i]||null);});}
    this.findNode("details").hidden=!groups.get("lights").length;
    const compact=this.size==="compact", medium=this.size==="medium";
    this.findNode("ha-card").dataset.size=this.size;
    const peek=this.findNode(".peek");
    peek.hidden=!compact;
    if (compact) {
      const ambient=items.find(i=>i.key==="ambient");
      const heat=items.find(i=>i.key==="heat");
      const readable=i=>i && !["unavailable","unknown"].includes(i.state.state);
      setText(peek,[readable(ambient) && (ambient.state.state+(ambient.state.attributes.unit_of_measurement??"")+" room"),
                    readable(heat) && ("Heat "+heat.state.state)].filter(Boolean).join(" · "));
    }
    const expand=this.findNode(".expand"), more=this.findNode(".more");
    expand.hidden=!compact || !this.rows.size;
    expand.setAttribute("aria-expanded",String(!!this.expanded));
    expand.setAttribute("aria-label",this.expanded?"Hide fireplace controls":"Show fireplace controls");
    this.expandIcon.icon=this.expanded?"mdi:chevron-up":"mdi:chevron-down";
    this.findNode(".content").hidden=compact && !this.expanded;
    more.hidden=!medium || !(groups.get("lights").length+groups.get("extra").length);
    more.setAttribute("aria-expanded",String(!!this.expanded));
    setText(more,this.expanded?"Fewer controls":"More controls");
    this.findNode("#secondary").hidden=medium && !this.expanded;
    const status=this.findNode(".report"); status.classList.toggle("error",!!this.problem);
    setText(status,this.problem||(!d?(this.config.device_id?"Configured fireplace is unavailable.":"Choose a fireplace in the card editor when its device is available.") : !items.length?"Waiting for fireplace entities.":""));
  }
}
class HomeGlowEditor extends HTMLElement {
  constructor(){
    super();this.attachShadow({mode:"open"});
    this.shadowRoot.innerHTML='<style>label{display:grid;gap:8px;margin-bottom:12px}select{font:inherit;color:inherit;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:8px;padding:10px}</style><label>Fireplace device<select></select></label><label>Card size<select class="size"></select></label>';
    this.input=this.shadowRoot.querySelector("select");
    this.input.onchange=()=>{const config={...this.config};if(this.input.value)config.device_id=this.input.value;else delete config.device_id;this.config=config;this.dispatchEvent(new CustomEvent("config-changed",{detail:{config},bubbles:true,composed:true}));};
    this.sizeInput=this.shadowRoot.querySelector(".size");
    syncOptions(this.sizeInput,sizes);
    this.sizeInput.onchange=()=>{this.config={...this.config,size:this.sizeInput.value};this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:this.config},bubbles:true,composed:true}));};
  }
  setConfig(config){this.config={...config};this.render();}
  set hass(hass){this._hass=hass;this.render();}
  render(){if(!this._hass||!this.config)return;
    const opts=candidates(this._hass).map(d=>[d.id,d.name_by_user||d.name]);
    if(this.config.device_id&&!opts.some(([id])=>id===this.config.device_id))opts.push([this.config.device_id,"Configured device (unavailable)"]);
    syncOptions(this.input,[["","Automatic"],...opts]);this.input.value=this.config.device_id||"";
    this.sizeInput.value=this.config.size??"full";
  }
}
if(!customElements.get(TAG))customElements.define(TAG,HomeGlowEditor);
if(!customElements.get(TYPE))customElements.define(TYPE,HomeGlowCard);
window.customCards=window.customCards||[];
if(!window.customCards.some(c=>c.type===TYPE))window.customCards.push({type:TYPE,name:"HomeGlow Fireplace",description:"Power, temperature, flame and lighting controls for a fireplace.",preview:true});
