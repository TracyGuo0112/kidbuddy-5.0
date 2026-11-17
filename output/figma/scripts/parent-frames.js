const page = await figma.getNodeByIdAsync('0:1');
await figma.setCurrentPageAsync(page);
if (page.children.some(n => n.name.startsWith('phone.home /'))) throw new Error('Parent frames already exist; inspect before retrying.');
await Promise.all(['Regular', 'Bold'].map(style => figma.loadFontAsync({ family:'Noto Sans SC', style })));
const C = { ink:'#25362D', muted:'#78816F', bg:'#F7F7F2', white:'#FFFFFF', green:'#3F6145', pale:'#EDF3DD', line:'#E0E4D8', amber:'#FFF1D5', red:'#BF5B4C' };
const color = hex => ({ r:parseInt(hex.slice(1,3),16)/255, g:parseInt(hex.slice(3,5),16)/255, b:parseInt(hex.slice(5,7),16)/255 });
const paint = hex => [{type:'SOLID',color:color(hex)}];
const createdRoots = [], screens = {}, links = [], hotspotMap = {};
const text = (parent, label, size=14, bold=false, tone=C.ink, width=326) => {
  const n=figma.createText(); n.name=label; n.fontName={family:'Noto Sans SC',style:bold?'Bold':'Regular'}; n.fontSize=size; n.lineHeight={unit:'PERCENT',value:145}; n.characters=label; n.fills=paint(tone); n.textAutoResize='HEIGHT'; n.resize(width,Math.ceil(size*1.45)); parent.appendChild(n); return n;
};
const stack = (parent,name,width=358,gap=12,bg=null,padding=0,direction='VERTICAL') => {
  const n=figma.createAutoLayout(direction); n.name=name; n.resize(width,10); n.primaryAxisSizingMode=direction==='HORIZONTAL'?'FIXED':'AUTO'; n.counterAxisSizingMode=direction==='HORIZONTAL'?'AUTO':'FIXED'; n.itemSpacing=gap; n.paddingLeft=n.paddingRight=n.paddingTop=n.paddingBottom=padding; n.fills=bg?paint(bg):[]; if(bg)n.cornerRadius=20; parent.appendChild(n); return n;
};
const component = (name,width,bg) => {
 const n=figma.createComponent(); n.name=name; n.layoutMode='VERTICAL'; n.resize(width,50); n.primaryAxisSizingMode='AUTO'; n.counterAxisSizingMode='FIXED'; n.itemSpacing=8; n.paddingLeft=n.paddingRight=n.paddingTop=n.paddingBottom=16; n.cornerRadius=20; n.fills=paint(bg); page.appendChild(n); n.x=6500+createdRoots.length*420; n.y=-700; createdRoots.push(n); return n;
};
const buttonMain = component('家长 / 按钮',326,C.green);
buttonMain.layoutMode='HORIZONTAL';buttonMain.primaryAxisAlignItems='CENTER';buttonMain.counterAxisAlignItems='CENTER';buttonMain.paddingTop=buttonMain.paddingBottom=12;buttonMain.cornerRadius=14;
const buttonLabel=text(buttonMain,'按钮',14,true,C.white,294);buttonLabel.textAlignHorizontal='CENTER';
const labelKey=buttonMain.addComponentProperty('文字','TEXT','按钮');buttonLabel.componentPropertyReferences={characters:labelKey};
const button=(parent,label,width=326,target=null,key=null,kind='primary')=>{
 const n=buttonMain.createInstance();n.name=key||label;parent.appendChild(n);n.resize(width,46);n.setProperties({[labelKey]:label});
 const labelNode=n.findAllWithCriteria({types:['TEXT']})[0];labelNode.resize(width-32,22);
 if(kind!=='primary'){n.fills=paint(kind==='danger'?C.red:C.pale);labelNode.fills=paint(kind==='danger'?C.white:C.green);}
 if(target)links.push({node:n,target}); if(key)hotspotMap[key]=n.id;return n;
};
const deviceMain=component('家长 / 设备状态卡',358,C.white);
text(deviceMain,'朵朵的陪伴机',12,false,C.muted);
text(deviceMain,'Kid Buddy',20,true);
const online=text(deviceMain,'在线 · 电量 68%',12,true,C.green);
const onlineKey=deviceMain.addComponentProperty('连接状态','TEXT','在线 · 电量 68%');online.componentPropertyReferences={characters:onlineKey};
text(deviceMain,'最后同步 11:59',11,false,C.muted);
const playing=stack(deviceMain,'当前播放',326,4,C.bg,12);
text(playing,'正在播放',11,false,C.muted,302);text(playing,'西游记 · 大闹天宫',15,true,C.ink,302);
const contacts=stack(deviceMain,'联系孩子',326,10,null,0,'HORIZONTAL');
button(contacts,'语音通话',158,null,'component.call');button(contacts,'发语音',158,null,'component.voice','secondary');
const device=(parent,key,offline=false)=>{
 const n=deviceMain.createInstance();n.name='设备状态与联系';parent.appendChild(n);
 if(offline)n.setProperties({[onlineKey]:'离线 · 电量 68%'});
 const children=n.findAllWithCriteria({types:['INSTANCE']});
 children.forEach(child=>{if(child.name==='component.call'){if(!offline)links.push({node:child,target:'phone.calling'});hotspotMap[key+'.call']=child.id;}if(child.name==='component.voice'){links.push({node:child,target:'phone.messages'});hotspotMap[key+'.voice']=child.id;}});
 return n;
};
const nav=(root,active)=>{
 const n=stack(root,'底部导航',358,6,C.white,0,'HORIZONTAL');n.cornerRadius=14;
 [['主页','phone.home'],['听故事','phone.content'],['消息','phone.messages'],['管理','phone.manage']].forEach(([label,target])=>button(n,label,85,target,null,active===target?'primary':'secondary'));
};
const screen=(key,title,index,active='phone.home')=>{
 const root=figma.createAutoLayout('VERTICAL');root.name=key+' / '+title;root.resize(390,844);root.primaryAxisSizingMode='FIXED';root.counterAxisSizingMode='FIXED';root.paddingLeft=root.paddingRight=16;root.paddingTop=root.paddingBottom=16;root.itemSpacing=12;root.fills=paint(C.bg);root.cornerRadius=28;root.clipsContent=true;page.appendChild(root);root.x=6500+(index%4)*470;root.y=Math.floor(index/4)*960;createdRoots.push(root);
 text(root,'11:59                                         ●  ▰',11,true,C.muted,358);
 const heading=stack(root,'页头',358,3);text(heading,title,21,true,C.ink,358);
 const body=stack(root,'可滚动页面内容',358,14);body.resize(358,600);body.layoutSizingVertical='FILL';body.clipsContent=true;body.overflowDirection='VERTICAL';
 nav(root,active);screens[key]={frame:root,body};return body;
};
const asset=(parent,name,hash,size)=>{const n=figma.createRectangle();n.name=name;n.resize(size,size);n.cornerRadius=12;n.fills=[{type:'IMAGE',imageHash:hash,scaleMode:'FIT'}];parent.appendChild(n);return n;};
const card=(parent,title,copy,bg=C.white)=>{const c=stack(parent,title,358,7,bg,16);text(c,title,16,true);if(copy)text(c,copy,13,false,C.muted);return c;};
const row=(parent,title,status,target,key)=>{const c=stack(parent,title,326,4,C.bg,12);text(c,title,14,true,C.ink,302);text(c,status,11,false,C.muted,302);if(target)button(c,'查看与设置',302,target,key,'secondary');return c;};
let p=screen('phone.home','朵朵的 Kid Buddy',0);device(p,'phone.home');
let c=card(p,'孩子请你看看','想听《西游记》 · 1 条收听请求',C.amber);button(c,'查看收听请求',326,'phone.messages','phone.home.request','secondary');
c=card(p,'好故事，不止能听','和啵啵一起，听故事聊故事',C.pale);asset(c,'啵啵','112e715d457f3ce06c3027d0ea1f6220422f343b',76);button(c,'给朵朵挑故事',326,'phone.content','phone.home.content');
p=screen('phone.manage','设备管理',1,'phone.manage');device(p,'phone.manage');
c=card(p,'使用管理','下发结果由设备确认');row(c,'上课禁用','已生效 · 设备已确认','phone.manage-offline','phone.manage.focus');row(c,'拍照识物','已开启');button(c,'家庭成员',326,'phone.family','phone.manage.family','secondary');button(c,'定时熏听',326,'phone.schedule','phone.manage.schedule','secondary');
p=screen('phone.manage-offline','设备管理 · 离线',2,'phone.manage');device(p,'phone.manage-offline',true);c=card(p,'上课禁用已开启','离线待生效 · 联网后下发',C.amber);text(c,'设置已保存，尚未收到设备确认。',13,false,C.muted);button(c,'设备恢复在线',326,'phone.manage','phone.offline.reconnect','secondary');c=card(p,'其他管控','拍照识物 · 音量 · 亮度');text(c,'只保留每项最新设置，避免旧命令覆盖。',13,false,C.muted);
p=screen('phone.messages','朵朵的消息',3,'phone.messages');c=card(p,'孩子请你看看《西游记》','孩子发来收听请求，由你决定是否开通。',C.amber);button(c,'查看价格与权益',326,'phone.membership','phone.messages.request');c=card(p,'今天 11:58','妈妈发送的语音');button(c,'▶   8 秒',326,null,'phone.messages.play','secondary');c=card(p,'联系孩子','按住说话，松开发送；向上滑动取消。');button(c,'按住说话',326,'phone.voice-sent','phone.messages.record','secondary');button(c,'语音通话',326,'phone.calling','phone.messages.call');
p=screen('phone.calling','语音通话',4,'phone.messages');c=card(p,'朵朵','正在呼叫 Kid Buddy…',C.pale);asset(c,'啵啵','112e715d457f3ce06c3027d0ea1f6220422f343b',100);text(c,'等待孩子按 AI 键接听',18,true);text(c,'30 秒未接听后结束本次呼叫。',13,false,C.muted);button(c,'查看设备来电',326,null,'phone.calling.device','secondary');button(c,'挂断',326,'phone.home','phone.calling.hangup','danger');
p=screen('phone.membership','会员中心',5,'phone.messages');c=card(p,'让喜欢的故事继续陪伴','VIP 已到期 · 家长管理',C.pale);c=card(p,'孩子请你看看','想听《西游记》 · 是否开通，由你来决定。',C.amber);c=card(p,'选择适合的时长','单次购买，不自动续费。');const plans=stack(c,'套餐',326,7,null,0,'HORIZONTAL');button(plans,'年卡 ¥188',104,'phone.confirmation','phone.membership.annual');button(plans,'月卡 ¥25',104,'phone.confirmation-monthly','phone.membership.monthly','secondary');button(plans,'季卡 ¥78',104,'phone.confirmation-quarterly','phone.membership.quarterly','secondary');text(c,'年卡 365 天 · 月卡 30 天 · 季卡 90 天',11,false,C.muted);text(c,'在期续费会保留剩余天数。',11,false,C.muted);c=card(p,'开通后可以','收听全部 VIP 内容，并同步到孩子的设备。');button(c,'¥188  查看并确认',326,'phone.confirmation','phone.membership.review');text(p,'原型演示价格 · 不产生真实扣款',11,false,C.muted,358);
p=screen('phone.confirmation','请家长确认',6,'phone.messages');c=card(p,'确认开通会员','开通后，孩子可以继续听《西游记》。',C.white);text(c,'会员套餐          年卡 · 365 天',15,true);text(c,'本次金额          ¥188',19,true);text(c,'有效期至          2027-11-13',13,false,C.muted);text(c,'单次购买，不自动续费。此操作仅演示，不产生真实扣款。',12,false,C.muted);button(c,'确认开通',326,'phone.unlocked','phone.confirmation.submit');button(c,'再想想',326,'phone.membership','phone.confirmation.cancel','secondary');
p=screen('phone.unlocked','会员已开通',7,'phone.messages');c=card(p,'好故事，准备好了','西游记已解锁，可以继续收听。',C.pale);text(c,'VIP 在期 · 已同步本次购买',15,true);text(c,'孩子的收听请求已处理。',13,false,C.muted);button(c,'查看孩子设备',326,null,'phone.unlocked.device');button(c,'去听故事',326,'phone.content','phone.unlocked.content','secondary');button(c,'回到主页',326,'phone.home','phone.unlocked.home','secondary');
p=screen('phone.family','家庭成员',8,'phone.manage');c=card(p,'一起陪伴孩子成长','仅家庭联系人可来电');row(c,'妈妈','管理员 · 管理设备');row(c,'爸爸','家庭成员');row(c,'奶奶','家庭成员');button(c,'邀请成员',326,null,'phone.family.invite');text(c,'分享家庭邀请二维码，邀请家人加入。',12,false,C.muted);button(p,'返回设备管理',358,'phone.manage','phone.family.back','secondary');
p=screen('phone.schedule','定时熏听',9,'phone.manage');c=card(p,'睡前故事时间','20:30',C.pale);text(c,'重复：周一至周日',14,true);text(c,'播放内容：睡前故事',14,true);button(c,'保存',326,'phone.schedule','phone.schedule.save');text(c,'已保存，待设备支持定时播放',12,false,C.muted);button(p,'返回设备管理',358,'phone.manage','phone.schedule.back','secondary');
p=screen('phone.content','听故事',10,'phone.content');c=card(p,'啵啵陪你听','故事 · 儿歌 · 科普 · 国学 · 英语',C.pale);c=card(p,'西游记','孙悟空的奇妙冒险 · VIP 内容');button(c,'在设备播放',326,null,'phone.content.cast');button(c,'查看会员权益',326,'phone.membership','phone.content.membership','secondary');c=card(p,'每天一个好故事','睡前故事 · 儿歌精选 · 科学小问号');button(c,'回到主页',326,'phone.home',null,'secondary');
p=screen('phone.voice-sent','朵朵的消息',11,'phone.messages');c=card(p,'语音已发送 · 演示','妈妈 · 8 秒',C.pale);button(c,'▶   播放语音',326,null,'phone.voice-sent.play','secondary');text(c,'孩子可以在设备上查看并播放消息。',13,false,C.muted);button(c,'查看孩子设备',326,null,'phone.voice-sent.device');button(c,'继续聊天',326,'phone.messages','phone.voice-sent.back','secondary');
for(const [key,title,price,days,expiry,index] of [['phone.confirmation-monthly','月卡',25,30,'2026-12-13',12],['phone.confirmation-quarterly','季卡',78,90,'2027-02-11',13]]){p=screen(key,'请家长确认',index,'phone.messages');c=card(p,'确认开通会员','开通后，孩子可以继续听《西游记》。');text(c,`会员套餐          ${title} · ${days}天`,15,true);text(c,`本次金额          ¥${price}`,19,true);text(c,`有效期至          ${expiry}`,13,false,C.muted);text(c,'单次购买，不自动续费。此操作仅演示，不产生真实扣款。',12,false,C.muted);button(c,'确认开通',326,'phone.unlocked',key+'.submit');button(c,'再想想',326,'phone.membership',key+'.cancel','secondary');}
let actualTransitions=0;
for(const {node,target} of links){let owner=node;while(owner.parent&&owner.parent.id!==page.id)owner=owner.parent;if(owner.id===screens[target].frame.id)continue;await node.setReactionsAsync([{trigger:{type:'ON_CLICK'},actions:[{type:'NODE',destinationId:screens[target].frame.id,navigation:'NAVIGATE',transition:null}]}]);actualTransitions++;}
const entries=new Map(page.flowStartingPoints.map(entry=>[entry.nodeId,entry]));entries.set(screens['phone.home'].frame.id,{nodeId:screens['phone.home'].frame.id,name:'家长端 · 设备与收听请求'});page.flowStartingPoints=[...entries.values()];
const all=createdRoots.flatMap(root=>[root,...root.findAll(()=>true)]);const types=all.reduce((counts,n)=>(counts[n.type]=(counts[n.type]||0)+1,counts),{});
return {createdNodeIds:all.map(n=>n.id),mutatedNodeIds:[page.id],frames:Object.fromEntries(Object.entries(screens).map(([key,{frame}])=>[key,{id:frame.id,x:frame.x,y:frame.y,width:frame.width,height:frame.height}])),hotspots:hotspotMap,components:[buttonMain.id,deviceMain.id],nodeTypes:types,images:all.filter(n=>Array.isArray(n.fills)&&n.fills.some(p=>p.type==='IMAGE')).map(n=>({id:n.id,name:n.name,width:n.width,height:n.height})),fonts:[...new Set(all.filter(n=>n.type==='TEXT').map(n=>n.fontName.family))],localTransitions:actualTransitions};
