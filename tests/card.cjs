const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const path=require("node:path");
(async()=>{
 const launch={headless:true}; if(process.env.BROWSER_CHANNEL)launch.channel=process.env.BROWSER_CHANNEL;
 const browser=await chromium.launch(launch);
 try {
 const page=await browser.newPage({viewport:{width:440,height:740},deviceScaleFactor:1});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.setContent('<style>body{font:15px system-ui;margin:0;padding:16px;background:#f3f1ed;--card-background-color:#fffefa;--primary-text-color:#292b29;--divider-color:#e1dfd7;--secondary-text-color:#696c65;--secondary-background-color:#f6f4ed}homeglow-fireplace-card{max-width:408px;margin:auto}ha-card{box-shadow:0 3px 18px #29291d0d}</style>');
 await page.addScriptTag({path:path.join(__dirname,"..","homeglow-fireplace-card.js")});
 await page.evaluate(()=>{
   window.calls=[];
   const device={id:"mock",name:"HomeGlow Fireplace",area_id:"living"};
   const h={devices:{mock:device, tv:{id:"tv", name:"Fireplace TV"}},states:{},entities:{"sensor.fireplace_tv_status":{entity_id:"sensor.fireplace_tv_status",device_id:"tv",platform:"roku"}},areas:{living:{name:"Living room"}},callService:async(...args)=>window.calls.push(args)};
   window.add=(domain,label,state,attrs={})=>{const id=domain+".homeglow_"+label.toLowerCase().replaceAll(" ","_");h.entities[id]={entity_id:id,device_id:"mock",id:"reg-"+label,original_name:label,platform:"esphome"};h.states[id]={state,attributes:{friendly_name:label,...attrs}};return id;};
   add("switch","Power","on");add("sensor","Room temperature","71",{unit_of_measurement:"°F"});add("number","Target temperature","68",{min:62,max:82,step:1,unit_of_measurement:"°F"});
   const list=(prefix,size,base=1)=>Array.from({length:size},(_,i)=>prefix+(i+base));
   for(const [label,options,current] of [["Heat level",["Off","Low","High"],"Low"],["Flame color",list("F",16),"F6"],["Flame brightness",list("L",5),"L3"],["Strip color",list("C",16),"C9"],["Strip mode",list("LC",6,0),"LC1"],["Preset",["Work","Sleep","Recreation"],"Recreation"],["Shutoff timer",["Cancel",...list("",8).map(x=>x+" h")],"Cancel"]])add("select",label,current,{options});
   window.h=h;window.card=document.createElement("homeglow-fireplace-card");card.setConfig({});document.body.append(card);card.hass=h;
 });
 assert.equal(await page.locator("select").count(),7);
 if(process.env.RENDER_CARD){await page.locator("homeglow-fireplace-card").screenshot({path:path.join(__dirname,"../docs/card-light.png")});
 await page.addStyleTag({content:"body{background:#171a1b;--card-background-color:#252a2b;--primary-text-color:#f3efe7;--secondary-text-color:#bec2bc;--divider-color:#44494a;--secondary-background-color:#323839;color-scheme:dark}"});
 await page.locator("homeglow-fireplace-card").screenshot({path:path.join(__dirname,"../docs/card-dark.png")});}
 await page.getByLabel("Flame color",{exact:true}).selectOption("F2");
 await page.getByRole("button",{name:"Increase Target temperature"}).click();
 await page.getByRole("button",{name:"Power",exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>calls),[
   ["select","select_option",{entity_id:"select.homeglow_flame_color",option:"F2"}],
   ["number","set_value",{entity_id:"number.homeglow_target_temperature",value:69}],
   ["switch","turn_off",{entity_id:"switch.homeglow_power"}]
 ]);
 await page.getByText("Flame & lighting").click();
 await page.getByLabel("Heat level",{exact:true}).focus();
 assert.equal(await page.evaluate(()=>{let node=card.shadowRoot.activeElement; h.states["sensor.homeglow_room_temperature"].state="72";card.hass={...h};return node===card.shadowRoot.activeElement && !card.shadowRoot.querySelector("details").open;}),true);
 await page.evaluate(()=>{h.states["select.homeglow_heat_level"].attributes.options=["Off","Low"];card.hass={...h};});
 assert.equal(await page.getByLabel("Heat level",{exact:true}).locator("option").count(),2);
 await page.evaluate(()=>{const old="select.homeglow_heat_level",n="select.den_heater";h.entities[n]={...h.entities[old],name:"Heat output",entity_id:n};h.states[n]=h.states[old];delete h.entities[old];delete h.states[old];h.devices.mock.name_by_user="Den hearth";h.areas.living.name="Den";card.hass={...h};});
 assert.equal(await page.getByText("Den hearth",{exact:true}).count(),1);
 assert.equal(await page.getByRole("combobox",{name:"Heat output"}).count(),1);
 await page.evaluate(()=>{h.states["select.den_heater"].state="unavailable";add("sensor","Controller reading","24");card.hass={...h};});
 assert.equal(await page.getByRole("combobox",{name:"Heat output"}).isDisabled(),true);
 assert.equal(await page.getByText("Controller reading",{exact:true}).count(),1);
 await page.evaluate(()=>{delete h.entities["sensor.homeglow_controller_reading"];delete h.states["sensor.homeglow_controller_reading"];h.states["select.den_heater"].state="Low";card.hass={...h};});
 assert.equal(await page.getByText("Controller reading",{exact:true}).count(),0);
 assert.equal(await page.getByRole("combobox",{name:"Heat output"}).isDisabled(),false);
 await page.setViewportSize({width:320,height:650});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.evaluate(()=>{const cls=customElements.get("homeglow-fireplace-card");const ed=cls.getConfigElement();ed.id="editor";ed.setConfig(cls.getStubConfig(h));ed.hass=h;ed.addEventListener("config-changed",e=>window.edited=e.detail.config);document.body.append(ed);});
 await page.getByLabel("Fireplace device").selectOption("mock");assert.equal(await page.evaluate(()=>edited.device_id),"mock");
 const heights={};
 for(const size of ["full","medium","compact"]){
   await page.getByLabel("Card size").selectOption(size);
   await page.evaluate(()=>{card.setConfig(edited);});
   heights[size]=(await page.locator("homeglow-fireplace-card").boundingBox()).height;
   assert.equal(await page.getByRole("button",{name:"Power",exact:true}).isVisible(),true);
   assert.equal(await page.getByLabel("Increase Target temperature").isVisible(),size!=="compact");
   assert.equal(await page.getByLabel("Preset",{exact:true}).isVisible(),size==="full");
   if(size==="full")continue;
   const label=size==="medium"?"More controls":"Show fireplace controls";
   const toggle=page.getByRole("button",{name:label});
   await toggle.click();
   const preset=page.getByLabel("Preset",{exact:true});
   await preset.focus();
   await page.evaluate(()=>{h.states["sensor.homeglow_room_temperature"].state="73";card.hass={...h};});
   assert.equal(await preset.evaluate(el=>el===el.getRootNode().activeElement),true);
   assert.equal(await page.getByText("Flame & lighting").isVisible(),true);
   await page.getByRole("button",{name:size==="medium"?"Fewer controls":"Hide fireplace controls"}).click();
   assert.equal(await preset.isVisible(),false);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 }
 assert(heights.compact<heights.medium && heights.medium<heights.full,JSON.stringify(heights));
 assert.equal(await page.getByText("73°F room · Heat Low").isVisible(),true);
 assert.equal(await page.locator("#editor select option[value=tv]").count(),0);
 assert.equal(await page.evaluate(()=>window.customCards.some(c=>c.type==="homeglow-fireplace-card")),true);
 assert.deepEqual(errors,[]);console.log("PASS: picker, editor, all controls, actions, focus, expansion, rename, options, add/remove, unavailable/recovered, mobile width.");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
