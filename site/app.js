{
// Token swaps nobody finished. Each one was tested onchain before it was added.
// spender: contract to approve first. rate: new tokens per old one (null = not shown).
const SWAPS=[
 {name:'Golem',old:'GNT',now:'GLM',token:'0xa74476443119A942dE498590Fe1f2454d7D4aC0d',newToken:'0x7DD9c5Cba05E151C895FDe1CF355C9A1D5DA6429',to:'0xa74476443119A942dE498590Fe1f2454d7D4aC0d',fn:'migrate(uint256)',rate:1,test:true},
 {name:'Polygon',old:'MATIC',now:'POL',token:'0x7D1AfA7B718fb893dB30A3aBc0Cfc608AaCfeBB0',newToken:'0x455e53CBB86018Ac2B8092FdCd39d8444aFFC3F6',to:'0x29e7DF7b6A1B2b07b731457f499E1696c60E2C4e',fn:'migrate(uint256)',rate:1},
 {name:'Maker',old:'MKR',now:'SKY',token:'0x9f8F72aA9304c8B593d555F12eF6589cC3A579A2',newToken:'0x56072C95FAA701256059aa122697B133aDEd9279',to:'0xA1Ea1bA18E88C381C724a75F23a130420C403f9a',fn:'mkrToSky(address,uint256)',rate:24000,fee:true},
 {name:'Augur',old:'REP v1',now:'REP v2',token:'0x1985365e9f78359a9B6AD760e32412f4a445E862',newToken:'0x221657776846890989a759BA2973e427DfF5C9bB',to:'0x221657776846890989a759BA2973e427DfF5C9bB',fn:'migrateFromLegacyReputationToken()',rate:1},
 {name:'Kyber',old:'KNCL',now:'KNC',token:'0xdd974D5C2e2928deA5F71b9825b8b646686BD200',newToken:'0xdeFA4e8a7bcBA345F687a2f1456F5Edd9CE97202',to:'0xdeFA4e8a7bcBA345F687a2f1456F5Edd9CE97202',fn:'mintWithOldKnc(uint256)',rate:null},
 {name:'Rocket Pool',old:'old RPL',now:'RPL',token:'0xB4EFd85c19999D84251304bDA99E90B92300Bd93',newToken:'0xD33526068D116cE69F19A9ee46F0bd304F21A51f',to:'0xD33526068D116cE69F19A9ee46F0bd304F21A51f',fn:'swapTokens(uint256)',rate:1},
 {name:'Maker Sai',old:'SAI',now:'WETH',token:'0x89d24A6b4CcB1B6fAA2625fE562bDD9a23260359',newToken:'0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',to:'0xBda109309f9FafA6Dd6A9CB9f1Df4085B27Ee8eF',fn:'cash(uint256)',rate:0.005285551943761727}];
// Where finder's fees go. The box stays hidden until address is filled in.
const PAY={name:'',address:'0x309B4a9a97155B47f076B0C4340dc60Fa334ADa7'},FEE=.1;
const OP='0x4200000000000000000000000000000000000006';
// name, node, coin, price id, wrapped ETH contract
const CHAINS=[['Base','base','ETH','ethereum',OP],['Arbitrum One','arbitrum-one','ETH','ethereum','0x82aF49447D8a07e3bd95BD0d56f35241523fBab1'],['Optimism','optimism','ETH','ethereum',OP],['Polygon','polygon-bor','POL','polygon-ecosystem-token'],['BNB Chain','bsc','BNB','binancecoin'],['Avalanche','avalanche-c-chain','AVAX','avalanche-2'],['Gnosis','gnosis','xDAI','xdai'],['Linea','linea','ETH','ethereum','0xe5D7C2a44FfDDf6b295A15c148167daaAf5Cf34f'],['Scroll','scroll','ETH','ethereum','0x5300000000000000000000000000000000000004'],['Unichain','unichain','ETH','ethereum',OP],['Soneium','soneium','ETH','ethereum',OP]];
// Ethereum validators. Kiln holds rewards and exited stake until the owner calls withdraw.
const VAL=[['Kiln staking','Validator rewards and stake'],['Rocket Pool nodes','Validator rewards'],['Ethereum validators','Solo staking']];
const KILNS=['0x1e68238cE926DEC62b3FBC99AB06eB1D85CE0270','0xdc71affc862fceb6ad32be58e098423a7727bebd'],RP='0x1d8f8f00cfa6758d7bE78336684788Fb0ee0Fa46',MC='0xcA11bde05977b3631167028862bE2a173976CA11',SCOUT='https://eth.blockscout.com/api',BEACON='https://ethereum-beacon-api.publicnode.com/eth/v1/beacon/states/head/validators?id=';
const getJ=async(u,k=0)=>{const r=await timeout(fetch(u),20000);if(r.status===429&&k<3&&!(+r.headers.get('x-ratelimit-reset')>20000)){await new Promise(z=>setTimeout(z,1500*(k+1)));return getJ(u,k+1)}if(r.status===404)return{};if(!r.ok)throw Error('http '+r.status);return r.json()};
const hexs=x=>x.reduce((s,k)=>s+k.slice(2),'0x');
const many=async(eth,calls)=>{const c=new ethers.Contract(MC,['function aggregate3((address target,bool allowFailure,bytes callData)[]) view returns((bool success,bytes returnData)[])'],eth),o=[];for(let i=0;i<calls.length;i+=300)o.push(...await timeout(c.aggregate3(calls.slice(i,i+300).map(([t,d])=>({target:t,allowFailure:true,callData:d}))),20000));return o.map(x=>x.success&&x.returnData.length>=66?BigInt(x.returnData.slice(0,66)):null)};
const asAddr=n=>n?ethers.getAddress('0x'+n.toString(16).padStart(40,'0').slice(-40)):null;
const VI=self.ethers&&new ethers.Interface(['function getEthBalance(address)','function getCLFeeRecipient(bytes)','function getELFeeRecipient(bytes)','function getWithdrawer(bytes)','function getGlobalFee()','function getExitRequestedFromRoot(bytes32)','function getAddress(bytes32)','function getNodeExists(address)','function getProxyAddress(address)','function getNodeShare()','function getNodeMinipoolCount(address)','function getNodeMinipoolAt(address,uint256)','function calculateNodeShare(uint256)','function getNodeRefundBalance()']);
const enc=(f,...x)=>VI.encodeFunctionData(f,x);
// Validators this wallet paid for. Kiln stakes are in here too.
async function deposits(a){const q=`${SCOUT}/v2/addresses/${a}/beacon/deposits`,ids=new Set();let u=q,more=false;
 for(let i=0;i<4&&u;i++){const j=await getJ(u);for(const d of j.items||[])ids.add(d.pubkey);const x=j.next_page_params;u=x?q+'?'+new URLSearchParams(x):null;if(i===3&&u)more=true}return{keys:[...ids],more}}
async function kiln(eth,a,dep,known){const{keys}=await dep;return keys.length?(await Promise.all(KILNS.map(K=>kilnAt(eth,a,keys,K,known)))).flat():null}
async function kilnAt(eth,a,keys,K,known){
 const r=await many(eth,keys.flatMap(k=>[[K,enc('getCLFeeRecipient',k)],[K,enc('getELFeeRecipient',k)],[K,enc('getWithdrawer',k)]])),mine=keys.map((k,i)=>({k,cl:asAddr(r[i*3]),el:asAddr(r[i*3+1]),w:asAddr(r[i*3+2])})).filter(x=>x.w===a&&x.cl&&x.el);
 mine.forEach(x=>known.add(x.k.toLowerCase()));
 const b=await many(eth,mine.flatMap(x=>[[MC,enc('getEthBalance',x.cl)],[MC,enc('getEthBalance',x.el)]]));mine.forEach((x,i)=>{x.c=b[i*2]||0n;x.e=b[i*2+1]||0n;x.full=x.c>=31n*10n**18n});
 if(!mine.length)return[];
 // Without an exit request on record, the contract charges commission on the whole stake
 const q=await many(eth,[[K,enc('getGlobalFee')],...mine.map(x=>[K,enc('getExitRequestedFromRoot',ethers.sha256(x.k+'0'.repeat(32)))])]),rate=q[0]==null?null:Number(q[0])/1e4;mine.forEach((x,i)=>x.asked=q[i+1]===1n);
 // Kiln rejects a combined call when either side is empty, so split them
 const G=[true,false].flatMap(full=>[['batchWithdraw',x=>x.c&&x.e],['batchWithdrawCLFee',x=>x.c&&!x.e],['batchWithdrawELFee',x=>!x.c&&x.e]].map(([f,t])=>({f,full,l:mine.filter(x=>x.full===full&&t(x)&&x.c+x.e>10n**14n)}))).filter(g=>g.l.length);
 const cut=l=>Array.from({length:Math.ceil(l.length/20)},(_,i)=>hexs(l.slice(i*20,i*20+20).map(x=>x.k)));
 return Promise.all(G.map(async({f,full,l})=>{const pks=cut(l),ask=full?cut(l.filter(x=>!x.asked)):[],C=new ethers.Contract(K,[`function ${f}(bytes)`,'function requestValidatorsExit(bytes)'],eth);
  const test=await Promise.all([...pks.map(k=>timeout(C.getFunction(f).staticCall(k,{from:a}),20000)),...ask.map(k=>timeout(C.requestValidatorsExit.staticCall(k,{from:a}),20000))]).then(()=>true,no);
  const held=Number(l.reduce((s,x)=>s+x.c+x.e,0n))/1e18,free=full?l.length*32:0;return{kind:'kiln',f,K,full,n:l.length,held,rate,eth:rate==null?held:held-Math.max(0,held-free)*rate,test,pks,ask}}))}
async function rocket(eth,a){const key=n=>[RP,enc('getAddress',ethers.id('contract.address'+n))],[nm,df,mm]=(await many(eth,['rocketNodeManager','rocketNodeDistributorFactory','rocketMinipoolManager'].map(key))).map(asAddr);
 const[ex,px,cnt]=await many(eth,[[nm,enc('getNodeExists',a)],[df,enc('getProxyAddress',a)],[mm,enc('getNodeMinipoolCount',a)]]);if(!ex)return null;const d=asAddr(px),n=Math.min(Number(cnt||0n),250);
 const mp=(await many(eth,Array.from({length:n},(_,i)=>[mm,enc('getNodeMinipoolAt',a,i)]))).map(asAddr).filter(Boolean),b=await many(eth,[[d,enc('getNodeShare')],...mp.map(m=>[MC,enc('getEthBalance',m)])]);
 const f=await many(eth,mp.map(m=>[m,enc('getNodeRefundBalance')])),B=mp.map((m,i)=>{const x=b[i+1]||0n,y=f[i]||0n;return x>y?x-y:0n}),s=await many(eth,mp.map((m,i)=>[m,enc('calculateNodeShare',B[i])]));let pool=0n,k=0;mp.forEach((m,i)=>{const v=(B[i]?s[i]||0n:0n)+((b[i+1]||0n)?f[i]||0n:0n);if(v>10n**14n){pool+=v;k++}});
 const tot=(b[0]||0n)+pool;return tot>10n**15n?{kind:'rocket',eth:Number(tot)/1e18,dist:Number(b[0]||0n)/1e18,d,k,pool:Number(pool)/1e18}:null}
async function solo(eth,a,dep,known,kp){const d=await dep,paid=new Set(d.keys.map(k=>k.toLowerCase())),more=d.more,ids=new Set(d.keys);
 for(const w of(await getJ(`${SCOUT}/v2/addresses/${a}/withdrawals`)).items||[])ids.add(String(w.validator_index));
 const L=[...ids],seen=new Map();for(let i=0;i<L.length;i+=40)for(const v of(await getJ(BEACON+L.slice(i,i+40).join(','))).data||[])seen.set(v.index,v);
 await Promise.resolve(kp).catch(()=>{});const g={bls:[],out:[],extra:[],on:[]},away=[];for(const v of seen.values()){const c=v.validator.withdrawal_credentials,b=+v.balance/1e9,own=c.slice(-40)===a.slice(2).toLowerCase();if(!own&&!c.startsWith('0x00')){const k=v.validator.pubkey.toLowerCase();if(paid.has(k)&&!known.has(k))away.push([v.index,b,ethers.getAddress('0x'+c.slice(-40))]);continue}if(b<.001)continue;
  if(c.startsWith('0x00'))g.bls.push([v.index,b]);else if(/^(withdrawal|exited)/.test(v.status))g.out.push([v.index,b]);else{g.on.push([v.index,b]);if(c.startsWith('0x02')&&b>32.01)g.extra.push([v.index,b-32])}}
 // Money can sit in the contract a validator pays to, so read those too
 const to=[...new Set(away.map(x=>x[2]))],W=ethers.id('getWithdrawer()').slice(0,10),q=to.length?await many(eth,to.flatMap(t=>[[t,W],[MC,enc('getEthBalance',t)]])):[],pots=to.map((t,i)=>({t,w:asAddr(q[i*2]),v:Number(q[i*2+1]||0n)/1e18}));
 const pool=pots.filter(x=>x.w===a&&x.v>.001),skip=new Set(pots.filter(x=>x.w===a).map(x=>x.t)),rest=away.filter(x=>!skip.has(x[2])),ex=[];
 if(pool.length)ex.push({kind:'pool',n:pool.length,eth:pool.reduce((s,x)=>s+x.v,0),to:pool.map(x=>x.t)});
 if(rest.length)ex.push({kind:'away',n:rest.length,eth:rest.reduce((s,x)=>s+x[1],0),ids:rest.slice(0,6).map(x=>x[0]),to:[...new Set(rest.map(x=>x[2]))]});
 return Object.entries(g).filter(x=>x[1].length).map(([k,l])=>({kind:k,n:l.length,eth:l.reduce((s,x)=>s+x[1],0),ids:l.slice(0,6).map(x=>x[0]),more})).concat(ex)}
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
function valHit(v,E,add){const amt=fmt(v.eth)+' ETH',val=E?v.eth*E:null,b=[],nums=()=>para(`Validator ${v.n===1?'number':'numbers'}: `,...v.ids.flatMap((i,k)=>[k?', ':'',lnk(i,'https://beaconcha.in/validator/'+i)]),v.n>v.ids.length?` and ${v.n-v.ids.length} more.`:'.');
 if(v.kind==='kiln'){if(v.test)add(val);const at=lnk('the Kiln contract',S+v.K+'#writeProxyContract'),vals=l=>l.map(x=>{const c=el('code',x);c.style.cssText='display:block;max-height:120px;overflow:auto;margin:8px 0';return c}),each=l=>l.length>1?`, once for each of these ${l.length} values:`:', with this value:';
  b.push(el('span',v.test?'Claim tested just now: it works':'The claim test did not pass, so this is not in the total. Message us before you try.','ok'),para(`${plural(v.n,'validator')} staked through Kiln, a service many wallets and apps use. `+(v.full?'They have exited, and the stake is waiting for you to ask for it.':'Rewards wait there until you ask for them.')),
   para(`The contract holds ${fmt(v.held)} ETH. `+(v.rate==null?'The amount shown is before commission.':`The amount shown is what is left after its ${fmt(v.rate*100)}% commission on rewards.`)));
  if(v.ask.length){b.push(el('p',`Send the exit request first. Skip it and you lose ${v.rate==null?'commission on the whole stake':`about ${fmt(32*v.rate)} ETH more for each validator`}.`,'warn'),para(`Step 1. From this wallet, call `,el('code','requestValidatorsExit(bytes)'),' on ',at,each(v.ask)),...vals(v.ask),para(`This records the exit. If you skip it, the contract also takes ${v.rate==null?'commission':fmt(v.rate*100)+'%'} of the stake itself${v.rate==null?'':`, about ${fmt(32*v.rate)} ETH per validator`}. If you claim in an app instead, ask them about this first.`),para('Step 2. When step 1 has confirmed, call ',el('code',v.f+'(bytes)'),' on the same contract'+each(v.pks)),...vals(v.pks))}
  else b.push(para('First look for a claim or withdraw button in the app you staked with. Or from this wallet, call ',el('code',v.f+'(bytes)'),' on ',at,each(v.pks)),...vals(v.pks));
  return hit(v.full?'Kiln stake: exited, never withdrawn':'Kiln rewards: never withdrawn',amt,usd(val),b)}
 if(v.kind==='rocket'){add(val);if(v.dist>.0001)b.push(para(`${fmt(v.dist)} ETH in your fee distributor. Call `,el('code','distribute()'),' on ',lnk('your distributor contract',S+v.d),'.'));if(v.k)b.push(para(`${fmt(v.pool)} ETH across ${plural(v.k,'minipool')}, by the contracts' own maths. Use the Rocket Pool node software to distribute or close them.`));b.push(para('This is the node operator share only.'));return hit('Rocket Pool node: not distributed',amt,usd(val),b)}
 if(v.kind==='bls'){b.push(el('p','Never type your staking seed words into any website, ours included.','warn'),para((v.num?'No':'This wallet paid the deposit, but no')+' withdrawal address was ever set. Until one is set, the ETH cannot come out.'),nums(),para('If the validators are yours, use the original seed words, offline, with the official Ethereum staking tool to set a withdrawal address. Never type them into any website, ours included.'),v.num?'':para('Not in the total, because the wallet that paid is not always the owner.'));return hit(`${plural(v.n,'validator')} with no withdrawal address`,amt,usd(val),b)}
 const tos=()=>para('Paid to: ',...v.to.slice(0,4).flatMap((t,k)=>[k?', ':'',lnk(t,S+t)]),v.to.length>4?` and ${v.to.length-4} more.`:'.');
 if(v.kind==='pool'){b.push(para('This ETH sits in staking contracts that name this wallet as the owner. We could not test the claim, so it is not in the total. ',lnk('Message OrionScope',ORION),' and we will work out the steps.'),tos());return hit('Staking contract: ETH waiting',amt,usd(val),b)}
 if(v.kind==='away'){b.push(para('This wallet paid for these validators, but they pay out to another address. Check that address here too. Not in the total.'),tos(),nums());return hit(`${plural(v.n,'validator')} paying another address`,amt,usd(val),b)}
 if(v.kind==='out'){b.push(para('These have exited. The balance is sent to this wallet automatically. Nothing to claim.'),nums());return hit(`${plural(v.n,'validator')} paying out`,amt,usd(val),b)}
 if(v.kind==='extra'){b.push(para('These are compounding validators holding more than 32 ETH each. The extra stays there until you request a partial withdrawal from this wallet.'),nums(),lnk('Open the official Ethereum launchpad','https://launchpad.ethereum.org/en/validator-actions'));return hit(`${plural(v.n,'validator')} with extra ETH to withdraw`,amt,usd(val),b)}
 b.push(para('Still staked, with this wallet set to receive it. To get the full amount back, exit the validator.'),nums());if(v.more)b.push(para('This wallet has many validators, so we only looked at the first 200 deposits.'));return hit(`${plural(v.n,'validator')} still staking`,amt,usd(val),b)}
// Well-known apps, read live. r: how to read the balance. f: the claim, tested live before it counts.
// b: Compound market. end: position of the expiry date. i: position of the amount.
const APPS=[
 {n:'Blur bidding pool',c:'0x0000000000A39bb272e79075ade125fd351887Ac',r:'balanceOf(address) view returns(uint256)',s:'ETH',p:'ethereum',f:'withdraw(uint256)',x:v=>[v]},
 {n:'CryptoPunks market',c:'0xb47e3cd837dDF8e4c57F05d70Ab865de6e193BBB',r:'pendingWithdrawals(address) view returns(uint256)',s:'ETH',p:'ethereum',f:'withdraw()',x:()=>[]},
 {n:'Zora creator rewards',c:'0x7777777F279eba3d3Ad8F4E708545291A6fDBA8B',r:'balanceOf(address) view returns(uint256)',s:'ETH',p:'ethereum',f:'withdraw(address,uint256)',x:(v,a)=>[a,v],on:['base','optimism']},
 {n:'0xSplits',c:'0x2ed6c4B5dA6378c7897AC67Ba9e43102Feb694EE',r:'getETHBalance(address) view returns(uint256)',s:'ETH',p:'ethereum',f:'withdraw(address,uint256,address[])',x:(v,a)=>[a,v,[]],on:['base','optimism','arbitrum-one']},
 {n:'Liquity: leftover collateral',c:'0x3D32e8b97Ed5881324241Cf03b2DA5E2EBcE5521',r:'getCollateral(address) view returns(uint256)',s:'ETH',p:'ethereum',f:'claimCollateral()',x:()=>[],to:'0x24179CD81c9e782A4096035f7eC97fB8B783e007'},
 {n:'Liquity: Stability Pool',c:'0x66017D22b0f8556afDd19FC67041899Eb65a21bb',r:'getCompoundedLUSDDeposit(address) view returns(uint256)',s:'LUSD',p:'0x5f98805A4E8be255a32880FDeC7F6728C6568bA0',f:'withdrawFromSP(uint256)',x:v=>[v]},
 {n:'Liquity: LQTY staking',c:'0x4f9Fbb3f1E99B56e0Fe2892e623Ed36A76Fc605d',r:'stakes(address) view returns(uint256)',s:'LQTY',p:'0x6DEA81C8171D0bA574754EF6F8b412F2Ed88c54D',f:'unstake(uint256)',x:v=>[v]},
 {n:'Curve: expired CRV lock',c:'0x5f3b5DfEb7B28CDbD7FAba78963EE202a494e2A2',r:'locked(address) view returns(int128,uint256)',end:1,s:'CRV',p:'0xD533a949740bb3306d119CC777fa900bA034cd52',f:'withdraw()',x:()=>[]},
 {n:'Curve: old 3CRV fees',c:'0xA464e6DCda8AC41e03616F95f4BC98a13b8922Dc',r:'claim(address) returns(uint256)',s:'3CRV',p:'0x6c3F90f043a72FA612cbac8115EE7e52BDe6E490',f:'claim(address)',x:(v,a)=>[a]},
 {n:'Curve: crvUSD fees',c:'0xD16d5eC345Dd86Fb63C6a9C43c517210F1027914',r:'claim(address) returns(uint256)',s:'crvUSD',p:'0xf939E0A03FB07F59A73314E73794Be0E57ac1b4E',f:'claim(address)',x:(v,a)=>[a]},
 {n:'Balancer: expired veBAL lock',c:'0xC128a9954e6c874eA3d62ce62B468bA073093F25',r:'locked(address) view returns(int128,uint256)',end:1,s:'B-80BAL-20WETH',p:'0x5c6Ee304399DBdB9C8Ef030aB642B10820DB8F56',f:'withdraw()',x:()=>[]},
 {n:'Frax: expired FXS lock',c:'0xc8418aF6358FFddA74e09Ca9CC3Fe03Ca6aDC5b0',r:'locked(address) view returns(int128,uint256)',end:1,s:'FXS',p:'0x3432B6A60D23Ca0dFCa7761B7ab56459D9C964D0',f:'withdraw()',x:()=>[]},
 {n:'Yearn: expired YFI lock',c:'0x90c1f9220d90d3966FbeE24045EDd73E1d588aD5',r:'locked(address) view returns(uint256,uint256)',end:1,s:'YFI',p:'0x0bc529c00C6401aEF6D220BE8C6Ea1667F6Ad93e',f:'withdraw()',x:()=>[]},
 {n:'Pendle: expired lock',c:'0x4f30A9D41B80ecC5B94306AB4364951AE3170210',r:'positionData(address) view returns(uint128,uint128)',end:1,s:'PENDLE',p:'0x808507121B80c02388fAd14726482e061B8da827',f:'withdraw()',x:()=>[]},
 {n:'Convex: expired CVX lock',c:'0x72a19342e8F1838460eBFCCEf09F6585e32db86E',r:'lockedBalances(address) view returns(uint256,uint256)',i:1,s:'CVX',p:'0x4e3FBD56CD56c3e72c1403e103b45Db9da5B9D2B',f:'processExpiredLocks(bool)',x:()=>[false]},
 {n:'Ethena: finished unstake',c:'0x9D39A5DE30e57443BfF2A8307A4256c8797A3497',r:'cooldowns(address) view returns(uint104,uint152)',i:1,end:0,s:'USDe',p:'0x4c9EDD5852cd905f086C759E8383e09bff1E68B3',f:'unstake(address)',x:(v,a)=>[a]},
 {n:'Maker: Dai Savings (old)',c:'0x373238337Bfe1146fb49989fc222523f83081dDb',r:'daiBalance(address) returns(uint256)',s:'DAI',p:'0x6B175474E89094C44Da98b954EedeAC495271d0F',f:'exitAll(address)',x:(v,a)=>[a]},
 {n:'Maker: old voting (2019)',c:'0x9eF05f7F6deB616fd37aC3c959a2dDD25A54E4F5',r:'deposits(address) view returns(uint256)',s:'MKR',p:'0x9f8F72aA9304c8B593d555F12eF6589cC3A579A2',f:'free(uint256)',x:v=>[v]},
 {n:'Maker: voting (2020)',c:'0x0a3f6849f78076aefaDf113F5BED87720274dDC0',r:'deposits(address) view returns(uint256)',s:'MKR',p:'0x9f8F72aA9304c8B593d555F12eF6589cC3A579A2',f:'free(uint256)',x:v=>[v]},
 {n:'Compound v2: ETH',c:'0x4Ddc2D193948926D02f9B1fE9e1daa0718270ED5',r:'balanceOfUnderlying(address) returns(uint256)',s:'ETH',p:'ethereum',b:1},
 {n:'Compound v2: DAI',c:'0x5d3a536E4D6DbD6114cc1Ead35777bAB948E3643',r:'balanceOfUnderlying(address) returns(uint256)',s:'DAI',p:'0x6B175474E89094C44Da98b954EedeAC495271d0F',b:1},
 {n:'Compound v2: USDC',c:'0x39AA39c021dfbaE8faC545936693aC917d5E7563',r:'balanceOfUnderlying(address) returns(uint256)',s:'USDC',d:6,p:'0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',b:1},
 {n:'Compound v2: USDT',c:'0xf650C3d88D12dB855b8bf7D11Be6C55A4e07dCC9',r:'balanceOfUnderlying(address) returns(uint256)',s:'USDT',d:6,p:'0xdAC17F958D2ee523a2206206994597C13D831ec7',b:1},
 {n:'Compound v2: WBTC',c:'0xccF4429DB6322D5C611ee964527D42E5d685DD6a',r:'balanceOfUnderlying(address) returns(uint256)',s:'WBTC',d:8,p:'0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',b:1},
 {n:'Compound v2: old WBTC',c:'0xC11b1268C1A384e55C48c2391d8d480264A3A7F4',r:'balanceOfUnderlying(address) returns(uint256)',s:'WBTC',d:8,p:'0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',b:1},
 {n:'Compound v2: UNI',c:'0x35A18000230DA775CAc24873d00Ff85BccdeD550',r:'balanceOfUnderlying(address) returns(uint256)',s:'UNI',p:'0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984',b:1},
 {n:'Compound v2: BAT',c:'0x6C8c6b02E7b2BE14d4fA6022Dfd6d75921D90E4E',r:'balanceOfUnderlying(address) returns(uint256)',s:'BAT',p:'0x0D8775F648430679A709E98d2b0Cb6250d2887EF',b:1},
 {n:'Compound v2: ZRX',c:'0xB3319f5D18Bc0D84dD1b4825Dcde5d5f7266d407',r:'balanceOfUnderlying(address) returns(uint256)',s:'ZRX',p:'0xE41d2489571d322189246DaFA5ebDe1F4699F498',b:1},
 {n:'Compound: unclaimed COMP',c:'0x3d9819210A31b4961b30EF54bE2aeD79B9c9Cd3B',r:'compAccrued(address) view returns(uint256)',s:'COMP',p:'0xc00e94Cb662C3520282E6f5717214004A7f26888',f:'claimComp(address)',x:(v,a)=>[a]},
 {n:'Aave: unclaimed staking rewards',c:'0x4da27a545c0c5B758a6BA100e3a049001de870f5',r:'getTotalRewardsBalance(address) view returns(uint256)',s:'AAVE',p:'0x7Fc66500c84A76Ad7e9c93437bFc5Ac33E2DDaE9',f:'claimRewards(address,uint256)',x:(v,a)=>[a,v]},
 {n:'Aave v1: DAI',c:'0xfC1E690f61EFd961294b3e1Ce3313fBD8aa4f85d',r:'balanceOf(address) view returns(uint256)',s:'DAI',p:'0x6B175474E89094C44Da98b954EedeAC495271d0F',f:'redeem(uint256)',x:v=>[v]},
 {n:'Aave v1: USDC',c:'0x9bA00D6856a4eDF4665BcA2C2309936572473B7E',r:'balanceOf(address) view returns(uint256)',s:'USDC',d:6,p:'0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',f:'redeem(uint256)',x:v=>[v]},
 {n:'Aave v1: USDT',c:'0x71fc860F7D3A592A4a98740e39dB31d25db65ae8',r:'balanceOf(address) view returns(uint256)',s:'USDT',d:6,p:'0xdAC17F958D2ee523a2206206994597C13D831ec7',f:'redeem(uint256)',x:v=>[v]},
 {n:'Aave v1: WBTC',c:'0xFC4B8ED459e00e5400be803A9BB3954234FD50e3',r:'balanceOf(address) view returns(uint256)',s:'WBTC',d:8,p:'0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',f:'redeem(uint256)',x:v=>[v]},
 {n:'Aave v1: LINK',c:'0xA64BD6C70Cb9051F6A9ba1F163Fdc07E0DfB5F84',r:'balanceOf(address) view returns(uint256)',s:'LINK',p:'0x514910771AF9Ca656af840dff83E8264EcF986CA',f:'redeem(uint256)',x:v=>[v]},
 {n:'LooksRare staking',c:'0xBcD7254A1D759EFA08eC7c3291B2E85c5dCC12ce',r:'calculateSharesValueInLOOKS(address) view returns(uint256)',s:'LOOKS',p:'0xf4d2888d29D722226FafA5d9B24F9164c092421E',f:'withdrawAll(bool)',x:()=>[true]},
 {n:'PoolTogether v3: DAI',c:'0x334cBb5858417Aee161B53Ee0D5349cCF54514CF',r:'balanceOf(address) view returns(uint256)',s:'DAI',p:'0x6B175474E89094C44Da98b954EedeAC495271d0F',f:'withdrawInstantlyFrom(address,uint256,address,uint256)',to:'0xEBfb47A7ad0FD6e57323C8A42B2E5A6a4F68fc1a',x:(v,a)=>[a,v,'0x334cBb5858417Aee161B53Ee0D5349cCF54514CF',v]},
 {n:'PoolTogether v3: USDC',c:'0xD81b1A8B1AD00Baa2D6609E0BAE28A38713872f7',r:'balanceOf(address) view returns(uint256)',s:'USDC',d:6,p:'0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',f:'withdrawInstantlyFrom(address,uint256,address,uint256)',to:'0xde9ec95d7708B8319CCca4b8BC92c0a3B70bf416',x:(v,a)=>[a,v,'0xD81b1A8B1AD00Baa2D6609E0BAE28A38713872f7',v]},
];
const LIDO='0x889edC2eDab5f40e902b864aD4d7AdE8E412F9B1',APPN=[...new Set(['Lido withdrawals',...APPS.map(p=>p.n.split(':')[0])])];
async function readApps(pv,a,list,chain){const F=list.map(p=>new ethers.Interface(['function '+p.r])),c=new ethers.Contract(MC,['function aggregate3((address target,bool allowFailure,bytes callData)[]) view returns((bool success,bytes returnData)[])'],pv),o=[];
 for(let i=0;i<list.length;i+=20)o.push(...await timeout(c.aggregate3(list.slice(i,i+20).map((p,k)=>({target:p.c,allowFailure:true,callData:F[i+k].encodeFunctionData(p.r.split('(')[0],[a])}))),20000));
 const now=BigInt(Math.floor(Date.now()/1000));
 return(await Promise.all(list.map(async(p,i)=>{let v;try{if(!o[i].success)return{bad:p.n};v=F[i].decodeFunctionResult(p.r.split('(')[0],o[i].returnData)}catch{return{bad:p.n}}
  const raw=v[p.i||0];if(raw<=0n||(p.end!=null&&v[p.end]>=now))return null;const n=Number(raw)/10**(p.d||18);if(n<1e-5)return null;
  let f=p.f,x=p.x;if(p.b){const cb=await timeout(new ethers.Contract(p.c,['function balanceOf(address) view returns(uint256)'],pv).balanceOf(a),15000);f='redeem(uint256)';x=()=>[cb]}
  const args=x(raw,a),to=p.to||p.c,test=await timeout(new ethers.Contract(to,['function '+f+(p.b?' returns(uint256)':'')],pv).getFunction(f.split('(')[0]).staticCall(...args,{from:a}),20000).then(z=>!p.b||z===0n,no).catch(()=>null);if(test===null)return{bad:p.n};
  return{kind:'app',n:p.n,amt:n,s:p.s,p:p.p,f,args,to,test,chain}}))).filter(Boolean)}
async function apps(eth,a){return readApps(eth,a,APPS)}
async function appsOn(ch,a){const pv=node(ch);try{return await readApps(pv,a,APPS.filter(p=>p.on?.includes(ch)),ch)}finally{pv.destroy()}}
async function lido(eth,a){const c=new ethers.Contract(LIDO,['function getWithdrawalRequests(address) view returns(uint256[])','function getWithdrawalStatus(uint256[]) view returns(tuple(uint256 st,uint256 sh,address owner,uint256 t,bool fin,bool done)[])','function getLastCheckpointIndex() view returns(uint256)','function findCheckpointHints(uint256[],uint256,uint256) view returns(uint256[])','function getClaimableEther(uint256[],uint256[]) view returns(uint256[])','function claimWithdrawals(uint256[],uint256[])'],eth);
 const all=[...await timeout(c.getWithdrawalRequests(a),15000)];if(!all.length)return null;const st=await timeout(c.getWithdrawalStatus(all),15000),ids=all.filter((_,i)=>st[i].fin&&!st[i].done).sort((x,y)=>x<y?-1:1);if(!ids.length)return null;
 const hint=[...await timeout(c.findCheckpointHints(ids,1n,await c.getLastCheckpointIndex()),15000)],e=await timeout(c.getClaimableEther(ids,hint),15000),test=await timeout(c.claimWithdrawals.staticCall(ids,hint,{from:a}),20000).then(()=>true,no);
 return{kind:'lido',n:ids.length,eth:Number([...e].reduce((x,y)=>x+y,0n))/1e18,test,since:new Date(Number(all.map((id,i)=>[id,st[i].t]).filter(x=>ids.includes(x[0])).reduce((m,x)=>x[1]<m?x[1]:m,9999999999n))*1000).getFullYear()}}
const SCAN={base:['Base','https://basescan.org/address/'],optimism:['Optimism','https://optimistic.etherscan.io/address/'],'arbitrum-one':['Arbitrum One','https://arbiscan.io/address/']};
function appHit(v,P,add){const b=[],bad='The claim test did not pass, so this is not in the total. It may be backing a loan, need extra steps, or be paused.',ok='Claim tested just now: it works';
 if(v.kind==='lido'){const val=P.ethereum?v.eth*P.ethereum:null;if(v.test)add(val);b.push(el('span',v.test?ok:bad,'ok'),para(`${plural(v.n,'withdrawal')} from Lido finished and never collected, the oldest from ${v.since}. The ETH stays with Lido until this wallet claims it.`),where(LIDO),...official(UI['Lido withdrawals']));return hit('Lido: withdrawal never collected',fmt(v.eth)+' ETH',usd(val),b)}
 const pr=P[v.p.toLowerCase()],val=pr?v.amt*pr:null,sc=v.chain?SCAN[v.chain]:null;if(v.test)add(val);
 const u=UI[v.n.split(':')[0]],base=sc?sc[1]:S;b.push(el('span',v.test?ok:bad,'ok'),where(v.to,base,'Contract to use'),...(u&&!(v.n.startsWith('Aave v1')||/old/.test(v.n)||/Maker/.test(v.n))?[...official(u),el('p','Or straight from the contract:')]:[]),el('h5','On '+(SITEN[base]||'Etherscan')),ol([li('Open ',lnk('the contract',base+v.to+'#writeContract'),', press "Contract", "Write Contract" (or "Write as Proxy"), then "Connect to Web3".'),li('Open ',el('code',v.f.split('(')[0]),v.args.length?' and fill in, in this order:':'. There is nothing to fill in.',...(v.args.length?[(()=>{const u=el('ul');u.append(...v.args.map(x=>{const t=Array.isArray(x)?'[]':String(x);return li(el('code',t),copy(t))}));return u})()]:[])),li('Press "Write", check your wallet shows 0 ETH going out plus the network fee, and confirm.')]));
 return hit(v.n+(sc?` on ${sc[0]}`:''),fmt(v.amt)+' '+v.s,usd(val),b)}
// Bridge withdrawals: started on another chain, never finished on Ethereum. Always confirmed on the Ethereum side.
const BR=[['Arbitrum bridge','Unclaimed withdrawals'],['Optimism bridge','Unclaimed withdrawals'],['Base bridge','Unclaimed withdrawals'],['Scroll bridge','Unclaimed withdrawals']];
const EV={tx:'L2ToL1Tx(address,address,uint256,uint256,uint256,uint256,uint256,uint256,bytes)',old:'L2ToL1Transaction(address,address,uint256,uint256,uint256,uint256,uint256,uint256,uint256,bytes)',tok:'WithdrawalInitiated(address,address,address,uint256,uint256,uint256)',op:'WithdrawalInitiated(address,address,address,address,uint256,bytes)',doneEth:'OutBoxTransactionExecuted(address,address,uint256,uint256)',doneTok:'WithdrawalFinalized(address,address,address,uint256,uint256)'};
const logs=async(host,ev,n,a,ad)=>{const j=await getJ(`https://${host}/api?module=logs&action=getLogs&fromBlock=0&toBlock=latest&topic0=${ethers.id(EV[ev])}&topic${n}=0x${a.slice(2).toLowerCase().padStart(64,'0')}&topic0_${n}_opr=and${ad?'&address='+ad:''}`);return j.result||[]};
// The newer Blockscout address log, which has far higher limits
const logs2=async(host,ad,a)=>{const u=`https://${host}/api/v2/addresses/${ad}/logs?topic=0x${a.slice(2).toLowerCase().padStart(64,'0')}`,o=[];let q=u;for(let i=0;i<4&&q;i++){const j=await getJ(q);for(const l of j.items||[])o.push({topics:l.topics.filter(Boolean),data:l.data,blockNumber:l.block_number,timeStamp:Date.parse(l.block_timestamp)/1e3});q=j.next_page_params?u+'&'+new URLSearchParams(j.next_page_params):null}return o};
const used=async(ch,a)=>{const pv=node(ch);try{return await timeout(pv.getTransactionCount(a),12000)>0}finally{pv.destroy()}};
const dec=(t,d)=>ethers.AbiCoder.defaultAbiCoder().decode(t,d),NITRO=22207817,ZERO='0x'+'0'.repeat(40);
async function bridgeHit(eth,name,url,items,steps){if(!items.length)return null;const toks=[...new Set(items.map(x=>x.tok).filter(t=>t!==ZERO))],info={[ZERO]:{s:'ETH',d:18}};
 const pr={};await Promise.all([...toks.map(async t=>{const c=new ethers.Contract(t,['function symbol() view returns(string)','function decimals() view returns(uint8)'],eth);const[s,d]=await Promise.all([timeout(c.symbol(),9000).catch(()=>'tokens'),timeout(c.decimals(),9000).catch(()=>18n)]);info[t]={s:String(s).slice(0,12),d:Number(d)}}),toks.length?getJ('https://coins.llama.fi/prices/current/'+toks.slice(0,40).map(t=>'ethereum:'+t).join(',')).then(j=>{for(const k in j.coins||{})pr[k.slice(9).toLowerCase()]=j.coins[k].price}).catch(()=>{}):0]);
 const by={};for(const x of items){const k=x.tok+x.ready;(by[k]=by[k]||{kind:'bridge',name,url,steps,tok:x.tok,ready:x.ready,n:0,raw:0n,t:x.t}).n++;by[k].raw+=x.v;by[k].t=Math.min(by[k].t,x.t)}
 return Object.values(by).map(g=>({...g,s:info[g.tok].s,amt:Number(g.raw)/10**info[g.tok].d,pr:pr[g.tok.toLowerCase()]})).filter(g=>g.amt>1e-5)}
async function arbBridge(eth,a){if(!await used('arbitrum-one',a))return null;const E='eth.blockscout.com',me='0x'+a.slice(2).toLowerCase().padStart(64,'0'),I=[],T=l=>Number(l.timeStamp),all=(await Promise.all(['0x0000000000000000000000000000000000000064','0x09e9222E96E7B4AE2a407B98d48e330053351EEe','0x096760F208390250649E3e8763348E783AEF5562','0x6c411aD3E74De3E7Bd422b94A27770f5B86C623B','0x467194771dAe2967Aef3ECbEDD3Bf9a310C76C65'].map(x=>logs2('arbitrum.blockscout.com',x,a)))).flat(),pick=ev=>all.filter(l=>l.topics[0]===ethers.id(EV[ev])&&l.topics[1]===me),tx=pick('tx'),tok=pick('tok'),old=pick('old');
 for(const l of tx)I.push({id:BigInt(l.topics[3]),tok:ZERO,v:dec(['address','uint256','uint256','uint256','uint256','bytes'],l.data)[4],t:T(l)});
 const oldTok=[];for(const l of tok){const[t,ex,v]=dec(['address','uint256','uint256'],l.data);(Number(l.blockNumber)<NITRO?oldTok:I).push({id:BigInt(l.topics[3]),tok:ethers.getAddress(t),v,t:T(l),ex})}
 const F=new ethers.Interface(['function isSpent(uint256)']),sp=I.length?await many(eth,I.map(x=>['0x0B9857ae2D4A3DBe74ffE1d7DF045bb7F96E4840',F.encodeFunctionData('isSpent',[x.id])])):[];let open=I.filter((x,i)=>sp[i]===0n&&x.v>0n);
 // Before August 2022 Arbitrum used another system, so look for the finishing transaction instead
 if(old.length){const d={};for(const l of await logs(E,'doneEth',1,a)){const k=BigInt(l.topics[3]);d[k]=(d[k]||0)+1}
  // The two sides number items inside a batch differently, so match by batch and count
  for(const l of old){const k=BigInt(l.topics[3]);if(d[k]>0){d[k]--;continue}const x=dec(['address','uint256','uint256','uint256','uint256','uint256','bytes'],l.data);if(x[5]>0n)open.push({tok:ZERO,v:x[5],t:T(l)})}}
 if(oldTok.length){const d=new Set((await logs(E,'doneTok',1,a)).map(l=>{const x=dec(['address','uint256'],l.data);return BigInt(l.topics[3])+'-'+x[1]}));open.push(...oldTok.filter(x=>!d.has(x.ex+'-'+x.v)))}
 const now=Date.now()/1e3;return bridgeHit(eth,'Arbitrum','https://bridge.arbitrum.io/',open.map(x=>({...x,ready:now-x.t>8*86400})),'one transaction')}
async function opBridge(eth,a,name,host,portal,ch){if(!await used(ch,a))return null;const L=(await logs(host,'op',3,a,'0x4200000000000000000000000000000000000010')).slice(-20),I=[];
 for(let i=0;i<L.length;i+=4)await Promise.all(L.slice(i,i+4).map(async l=>{const[,v]=dec(['address','uint256','bytes'],l.data),t=await getJ(`https://${host}/api/v2/transactions/${l.transactionHash}`),w=(t.op_withdrawals||[])[0];if(!w||w.l1_transaction_hash||/relayed/i.test(w.status))return;
  const hash=ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['uint256','address','address','uint256','uint256','bytes'],[w.msg_nonce_raw,w.msg_sender_address_hash,w.msg_target_address_hash,w.msg_value,w.msg_gas_limit,w.msg_data]));I.push({hash,tok:/^0x0{24}(0{40}|0*deaddead.*)$/i.test(l.topics[1])?ZERO:asAddr(BigInt(l.topics[1])),v,t:Number(l.timeStamp)})}));
 if(!I.length)return null;const F=new ethers.Interface(['function finalizedWithdrawals(bytes32)']),f=await many(eth,I.map(x=>[portal,F.encodeFunctionData('finalizedWithdrawals',[x.hash])])),now=Date.now()/1e3;
 return bridgeHit(eth,name,'https://superbridge.app/',I.filter((x,i)=>f[i]===0n).map(x=>({...x,ready:now-x.t>8*86400})),'two transactions about a week apart, called prove and finalize')}
async function scrollBridge(eth,a){const j=await getJ(`https://mainnet-api-bridge-v2.scroll.io/api/l2/unclaimed/withdrawals?address=${a}&page=1&page_size=100`);if(j.errcode)throw Error('scroll');
 return bridgeHit(eth,'Scroll','https://scroll.io/bridge',(j.data?.results||[]).filter(x=>x.token_amounts?.[0]).map(x=>({tok:x.token_type===1||!x.l1_token_address?ZERO:ethers.getAddress(x.l1_token_address),v:BigInt(x.token_amounts[0]),t:x.block_timestamp||0,ready:x.claim_info?.claimable!==false})),'one transaction')}
function brHit(v,P,add){const pr=v.tok===ZERO?P.ethereum:v.pr,val=pr?v.amt*pr:null,when=v.t?new Date(v.t*1e3).toLocaleDateString('en-GB',{month:'long',year:'numeric'}):'';if(v.ready)add(val);
 return hit(`${v.name} bridge: withdrawal ${v.ready?'never claimed':'on its way'}`,fmt(v.amt)+' '+v.s,usd(val),[el('span',v.ready?'Checked on Ethereum just now: not claimed yet':'Still in the waiting period, so not in the total','ok'),para(`${plural(v.n,'withdrawal')} left ${v.name}${when?(v.n>1?', the oldest in ':' in ')+when:''} and ${v.ready?'never reached Ethereum. The money is waiting in the bridge.':'can be claimed on Ethereum about a week after it was sent.'}`),...(v.ready?[para('Claim on ',lnk('the bridge website',v.url),` with this wallet connected. It takes ${v.steps}, and needs a little ETH on Ethereum for the network fee.`)]:[])])}
const CAT={dex:'Old exchange',ico:'Token sale refund',gambling:'Old onchain game',defi:'Old DeFi',found:'Found by our own search',nft:'Old NFT market',token:'Old token',masterchef:'Old farm',options:'Options',dao:'DAO refund',lending:'Lending',hack_recovery:'Hack recovery'};
let out;const $=i=>document.getElementById(i),el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
const lnk=(x,h)=>{const a=el('a',x);a.href=h;a.target='_blank';a.rel='noopener';return a};
const fmt=n=>n===0?'0':n<.0001?'under 0.0001':Number(n).toLocaleString('en-US',n<1?{maximumSignificantDigits:4}:{maximumFractionDigits:n<1000?2:0});
const usd=v=>v==null?'':v<1?'under $1':'$'+v.toLocaleString('en-US',{maximumFractionDigits:0});
const timeout=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(Error('timeout')),ms))]);
const S='https://etherscan.io/address/';
const ORION='https://x.com/Orion_Scope',PERSON='https://x.com/FoundbyOrion';

out=$('out');
// Project list
$('np').textContent=STATS.projects+SWAPS.length+VAL.length+APPN.length+BR.length;$('nc').textContent=CHAINS.length+1;
function entryOf(p){const c=ethers.getAddress(p[1].toLowerCase());return[p[0],CAT[p[2]]||'Old contract',()=>[where(c,S,p[7]&&p[7].some(x=>x[0][0]==='@')?'Old token contract':undefined),el('h4','How to claim'),...guide(p[0],c,p[7],{},S,p[8],p[9])],p[1].toLowerCase()]}
const slug=n=>n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const PORTAL={'Arbitrum bridge':'0x0B9857ae2D4A3DBe74ffE1d7DF045bb7F96E4840','Optimism bridge':'0xbEb5Fc579115071764c7423A4f12eDde41f106Ed','Base bridge':'0x49048044D57e1C92A77f79988d21Fa8fAF74E97e','Scroll bridge':'0x6774Bcbd5ceCeF1336b5300fb5186a12DDD8b367'};
const ALL=[...SWAPS.map(p=>[p.name+' '+p.old,p.old+' to '+p.now+' swap',()=>[where(p.token,S,p.old+' token contract'),...(p.to!==p.token?[where(p.to,S,'Swap contract')]:[]),...swapGuide(p)]]),
 ...APPN.map(n=>[n,'Read live',()=>{if(n==='Lido withdrawals')return[where(LIDO),...official(UI[n])];const L=APPS.filter(p=>p.n.split(':')[0]===n),u=UI[n];return[...L.map(p=>where(p.to||p.c,S,p.n.includes(':')?p.n.split(':')[1].trim().replace(/^./,x=>x.toUpperCase()):'Contract')),...(u&&n!=='Maker'?official(u):[]),para((u&&n!=='Maker'?'Or check':'Check')+' your wallet at the top of this page. If something is waiting, you get the exact numbers to enter on Etherscan, tested for your wallet.')]}]),
 ...VAL.map(v=>[...v,()=>[...(v[0]==='Kiln staking'?KILNS.map((k,i)=>where(ethers.getAddress(k),S,'Kiln contract '+(i+1))):[]),para('The steps depend on your validators. Check your wallet at the top of this page and we list every step, with the values to enter.')]]),
 ...BR.map(v=>[...v,()=>[where(PORTAL[v[0]],S,'Bridge contract on Ethereum'),...official(UI[v[0]])]]),
 ...CHAINS.map(c=>[c[0],'Chain balances',()=>[para(`Money here is already in your wallet, so there is no contract and nothing to claim. Open your wallet, switch the network to ${c[0]}, and you can send it or bridge it.`)]]),
 ...PROJ.filter(p=>p[6]).map(p=>entryOf(p))];
let infoP;const info=()=>infoP||=new Promise(ok=>{if(self.INFO)return ok(self.INFO);const x=el('script');x.src='data/info.js?v=14';x.onload=()=>ok(self.INFO||{});x.onerror=()=>{infoP=null;ok({})};document.head.append(x)});
async function openProject(a){const d=$('proj'),b=$('projb');b.replaceChildren(el('h3',a[0]),el('p',a[1],'sub'),...a[2]());d.showModal();d.scrollTop=0;if(a[3]){const i=(await info())[a[3]]||(self.INFO2||{})[a[3]];if(i&&b.firstChild?.textContent===a[0]){const x=[];if(i[0])x.push(el('p',i[0]));if(i[2]>=.01)x.push(el('p',`At the last scan it still held about ${fmt(i[2])} ETH${i[3]?` for ${i[3].toLocaleString('en-US')} ${i[3]===1?'wallet':'wallets'}`:''}.`,'sub'));b.children[1].after(...x)}}}
$('projx').addEventListener('click',()=>$('proj').close());$('proj').addEventListener('click',e=>{if(e.target===$('proj'))$('proj').close()});
$('projc').addEventListener('click',()=>{$('proj').close();$('addr').focus();$('addr').scrollIntoView({block:'center'})});
let full=false;
const list=()=>{const q=$('q').value.trim().toLowerCase(),m=ALL.filter(a=>!q||a.join(' ').toLowerCase().includes(q)),v=full||q?m:m.slice(0,24);
 $('list').replaceChildren(...v.map(a=>{const d=el('button',a[0]);d.type='button';d.append(el('span',a[1]));d.addEventListener('click',()=>openProject(a));return d}));if(!m.length)$('list').append(el('p','No match. Message us and we will look into it.'));
 $('more').hidden=q||full;$('more').textContent=`Show all ${ALL.length}`};
$('q').addEventListener('input',list);$('more').addEventListener('click',()=>{full=true;list()});list();

// Index: 16 files, one per first character of the address
const IDX={};self.FO=(k,d)=>{IDX[k]=d};
const shard=k=>self.ORION_SHARD?self.ORION_SHARD(k,IDX):IDX[k]?Promise.resolve(IDX[k]):new Promise((ok,no)=>{const s=el('script');s.src=`data/${k}.js`;s.onload=()=>IDX[k]?ok(IDX[k]):no(Error('index'));s.onerror=()=>no(Error('index'));document.head.append(s)});
const lookup=async a=>{const x=a.toLowerCase(),e=(await shard(x.slice(2,3)))[x.slice(3)]||[],r=[];for(let i=0;i<e.length;){const h={p:PROJ[e[i]],eth:e[i+1],toks:[]};i+=2;if(typeof e[i]==='string')h.toks=e[i++].split(',').map(t=>{const[s,n]=t.split(':');return[s,+n]});r.push(h)}return r};
const TOKID={UNI:'uniswap',DAI:'dai',USDC:'usd-coin',USDT:'tether',WBTC:'wrapped-bitcoin',WETH:'ethereum'};
const prices=async()=>{try{const k=[...new Set([...Object.values(TOKID),...CHAINS.map(c=>c[3])])].map(i=>'coingecko:'+i).concat([...new Set([...SWAPS.map(s=>s.newToken),...APPS.map(p=>p.p).filter(p=>p!=='ethereum')])].map(t=>'ethereum:'+t)),r=await timeout(fetch('https://coins.llama.fi/prices/current/'+k.join(',')),7000),c=(await r.json()).coins,o={};for(const i in c)o[i.replace(/^(coingecko|ethereum):/,'').toLowerCase()]=c[i].price;return o}catch{return{}}};
// Every chain has backup servers. A question goes to the next one if a server fails or refuses it.
const ALT={ethereum:['https://rpc.mevblocker.io','https://eth.drpc.org','https://eth-mainnet.public.blastapi.io'],'arbitrum-one':['https://arbitrum.drpc.org'],'polygon-bor':['https://polygon.drpc.org'],'avalanche-c-chain':['https://avalanche.drpc.org']};
const real=e=>e&&(e.code===3||/revert/i.test(e.message||''));
const ask=async(u,b)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{const r=await fetch(u,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b),signal:c.signal});if(!r.ok)throw Error('http '+r.status);return await r.json()}finally{clearTimeout(t)}};
const Node=self.ethers&&class extends ethers.JsonRpcProvider{constructor(n,id){super(`https://${n}-rpc.publicnode.com`,id,{staticNetwork:!!id,batchMaxCount:20});this.urls=[`https://${n}-rpc.publicnode.com`,...(ALT[n]||[`https://${n}.drpc.org`])]}
 async _send(p){const L=Array.isArray(p)?p:[p],got=new Map(),bad=()=>L.filter(x=>!got.has(x.id)||(got.get(x.id).error&&!real(got.get(x.id).error)));let err;
  try{const j=await ask(this.urls[0],p);for(const x of Array.isArray(j)?j:[j])if(x&&x.id!=null)got.set(x.id,x)}catch(e){err=e}
  for(const u of this.urls.slice(1)){const m=bad();if(!m.length)break;await Promise.all(m.slice(0,40).map(async x=>{try{const j=await ask(u,x);if(j&&(j.result!==undefined||real(j.error)||!got.has(x.id)))got.set(x.id,{...j,id:x.id})}catch(e){err=e}}))}
  if(!got.size)throw err||Error('no answer');return L.map(x=>got.get(x.id)||{id:x.id,error:{code:-32000,message:'no answer'}})}};
const node=(n,id)=>new Node(n,id);
// Only a real refusal from the contract means a claim fails. Anything else is "not checked".
const no=e=>{if(e?.code==='CALL_EXCEPTION')return false;throw e};

function hit(title,amount,value,body){const d=el('details',null,'hit'),s=el('summary');s.append(el('span',title),el('span',amount+(value?' · '+value:'')));const b=el('div');b.append(...body);d.append(s,b);return d}
const para=(...x)=>{const p=el('p');p.append(...x);return p};
const copy=(t,l='Copy')=>{const b=el('button',l,'cp');b.type='button';b.onclick=()=>navigator.clipboard.writeText(t).then(()=>{b.textContent='Copied';setTimeout(()=>{b.textContent=l},1500)},()=>{b.textContent='Select it to copy'});return b};
// The contract that holds the money, written out in full
const where=(a,base=S,label='Contract holding the money')=>{const p=el('p',null,'addr');p.append(el('b',label),el('code',a),copy(a),lnk('Open on '+(SITEN[base]||'Etherscan'),base+a));return p};
const SITEN={'https://basescan.org/address/':'BaseScan','https://optimistic.etherscan.io/address/':'Optimistic Etherscan','https://arbiscan.io/address/':'Arbiscan'};
// Projects whose own page still does the claim. Everything else goes through Etherscan.
const UI={'ENS Old Registrar':['https://reclaim.ens.domains','ENS deposit page','Press Prepare next to the name, then approve in your wallet. Only the wallet that made the bid in 2017 can do it.'],'Lido withdrawals':['https://stake.lido.fi/withdrawals/claim','Lido claim page','Pick the finished withdrawals and press Claim.'],'Blur bidding pool':['https://blur.io','Blur','Open your wallet menu, find the bidding pool balance and withdraw it.'],'CryptoPunks market':['https://cryptopunks.app','CryptoPunks','Open your account page and withdraw the ETH waiting there.'],'Zora creator rewards':['https://zora.co','Zora','Open your profile and withdraw your rewards.'],'0xSplits':['https://app.splits.org','Splits','Open your account and withdraw your balance.'],'Liquity':['https://www.liquity.org/frontend-v1','Liquity list of websites','Pick a website from the list and open the part named in the result.'],'Curve':['https://www.curve.finance','Curve','Open the CRV locker or fee claim page.'],'Balancer':['https://balancer.fi/vebal','Balancer veBAL page','Find your expired lock and withdraw it.'],'Yearn':['https://veyfi.yearn.fi','Yearn veYFI page','Find your expired lock and withdraw it.'],'Pendle':['https://app.pendle.finance/vependle/overview','Pendle vePENDLE page','Find your expired lock and withdraw it.'],'Convex':['https://curve.convexfinance.com/lock-cvx','Convex lock page','Withdraw your expired lock.'],'Ethena':['https://app.ethena.fi','Ethena','Find the finished unstake and claim it.'],'Aave':['https://app.aave.com/staking','Aave staking page','Claim the rewards shown for your wallet.'],'Arbitrum bridge':['https://bridge.arbitrum.io','Arbitrum bridge','Open your transaction history and press Claim.'],'Optimism bridge':['https://superbridge.app','Superbridge','Open your activity. It takes two steps, prove then finalize, about a week apart.'],'Base bridge':['https://superbridge.app','Superbridge','Open your activity. It takes two steps, prove then finalize, about a week apart.'],'Scroll bridge':['https://scroll.io/bridge','Scroll bridge','Open your transaction history and press Claim.'],'Maker':['https://upgrademkrtosky.sky.money','Sky upgrade page','Choose how much MKR to turn into SKY and confirm.'],'Polygon':['https://portal.polygon.technology','Polygon Portal','Choose the MATIC to POL upgrade and confirm.']};
const li=(...x)=>{const e=el('li');e.append(...x);return e},ol=l=>{const e=el('ol',null,'steps1');e.append(...l);return e};
const official=u=>[el('h5','On the official website'),ol([li('Open ',lnk(u[1],u[0]),'. The address must be ',el('code',u[0].replace('https://','').split('/')[0]),'.'),li('Connect the wallet that owns the money.'),li(u[2]),li('Read what your wallet shows before you confirm. It should not ask you to send any ETH, only the small network fee.')])];
// One plain instruction for each thing the contract asks for
const NEEDS={A:['the amount, in the smallest unit',v=>v.raw],S:['your balance, in the smallest unit',v=>v.sh],Z:['the token. All zeros means ETH',()=>'0x0000000000000000000000000000000000000000'],H:['your own wallet address',v=>v.me],1:['true, or 1',()=>null]};
function onScan(first,steps,v={},base=S){const l=[],name=SITEN[base]||'Etherscan',host=base.replace('https://','').split('/')[0];let at=null,conn=false;
 for(let st of steps){let to=first;if(st[0][0]==='!'){l.push(li(`Wait ${st[0].slice(1)} days. The contract has a waiting period. Then come back for the last step.`));continue}
  if(st[0][0]==='@'){to=st[0].slice(1);st=st.slice(1)}
  if(to!==at){l.push(li('Open ',lnk('the '+(to===first?'contract':'second contract')+' on '+name,base+to+'#writeContract'),'. Check that the website is ',el('code',host),' and the contract is ',el('code',to),'.'));at=to}
  if(!conn){l.push(li('Press "Contract", then "Write Contract", then "Connect to Web3". Connect the wallet that owns the money.'));conn=true}
  const e=li('Open ',el('code',st[0].split('(')[0]),st.length>1?' and fill in:':'. There is nothing to fill in.');
  if(st.length>1){const u=el('ul');st.slice(1).forEach(x=>{const n=NEEDS[x],val=n?n[1](v):x,i=li();if(n){i.append(n[0]+': ');if(val!=null&&val!=='')i.append(el('code',String(val)),copy(String(val)));else if(x==='A'||x==='S')i.append('check your wallet at the top of this page and we fill in the exact number for you')}else if(/^0x/.test(x))i.append('the address of the second contract: ',el('code',x),copy(x));else i.append(x);u.append(i)});e.append(u)}
  l.push(e);l.push(li('Press "Write". Your wallet should show 0 ETH going out, plus the network fee. Confirm it.'))}
 l.push(li('When it confirms, the money is in your wallet.'));return[el('h5','On '+name),ol(l)]}
const byHand=()=>[para('This one needs a step made just for your wallet, so there is no simple button for it. ',lnk('Message us',PERSON),' and a person will send you the exact steps. It is free to ask.')];
function guide(name,c,steps,v,base,second,nv){const u=UI[name],o=[];if(u)o.push(...official(u));if(steps){if(u)o.push(el('p','Or straight from the contract:'));o.push(...onScan(c,steps,v,base));if(second)o.push(para('If you also hold tokens of this project, ',el('code',second),' sells them and pays everything out in one go.'));if(nv)o.push(para('If Etherscan shows no "Write Contract" button here, ',lnk('message us',PERSON),' and we will help you do it another way.'))}else if(!u)o.push(...byHand());return o}
function block(title,note,hits){if(!hits.length)return;const s=el('section');s.append(el('h4',title),para(note),...hits);out.append(s)}

let claimable=0;
function fee(R){if(R.example||!PAY.address||claimable<1)return;const d=el('div',null,'fee'),c=el('button','Copy address','btn');c.type='button';c.onclick=()=>navigator.clipboard.writeText(PAY.address).then(()=>c.textContent='Copied',()=>c.textContent='Select and copy it');
 d.append(el('h4','Did we help you find this?'),para(`Claim first. Once the money is in your wallet, a 10% finder's fee would be very much appreciated. That is about ${usd(claimable*FEE)} if you claim everything above.`),el('code',(PAY.name?PAY.name+'  ':'')+PAY.address),c,para("It's your choice. Nothing is taken automatically, and we will never ask you to pay before you claim."));out.append(d)}
const swapGuide=(p,raw)=>{const q=raw==null?'':String(raw),amt=()=>q?[' ',el('code',q),copy(q)]:[' your '+p.old+' balance, in the smallest unit'],o=[],u=UI[p.name],par=p.fn.slice(p.fn.indexOf('(')+1,-1).split(',').filter(Boolean),l=[];if(u)o.push(...official(u),el('p','Or straight from the contract:'));
 if(p.to!==p.token)l.push(li('Open ',lnk('the '+p.old+' token on Etherscan',S+p.token+'#writeContract'),', press "Contract", "Write Contract", then "Connect to Web3".'),li('Open ',el('code','approve'),'. Spender: ',el('code',p.to),copy(p.to),'. Amount:',...amt(),'. Press "Write" and confirm.'));
 l.push(li('Open ',lnk('the swap contract on Etherscan',S+p.to+'#writeContract'),' and connect the same wallet.'),li('Open ',el('code',p.fn.split('(')[0]),...(par.length?['. Fill in:',...par.flatMap((t,i)=>[i?', then':'',...(t==='address'?[' your own wallet address']:amt())])]:['. There is nothing to fill in']),'. Press "Write" and confirm.'),li('The new '+p.now+' arrives in the same wallet.'));o.push(el('h5','On Etherscan'),ol(l));return o};
const LIVE=[];const addLive=l=>{for(const p of l||[]){if(!Array.isArray(p)||!/^0x[0-9a-fA-F]{40}$/.test(p[1])||!Array.isArray(p[7])||PROJ.some(x=>x[1].toLowerCase()===p[1].toLowerCase())||LIVE.some(x=>x[1].toLowerCase()===p[1].toLowerCase()))continue;LIVE.push(p);ALL.push(entryOf(p))}};
function render(R){
 out.replaceChildren();const P=R.price,E=P.ethereum;let total=0,priced=true,claim=0;
 const add=v=>{if(v==null)priced=false;else total+=v;return v};
 const old=R.index.map(h=>{let v=0,ok=true;if(h.eth>0){if(E)v+=h.eth*E;else ok=false}for(const[s,n]of h.toks){const p=P[TOKID[s]];if(p)v+=n*p;else ok=false}
  const amt=[h.eth>0?fmt(h.eth)+' ETH':'',...h.toks.map(t=>fmt(t[1])+' '+t[0])].filter(Boolean).join(' + ');return{h,amt,v:add(ok?v:null)}}).sort((a,b)=>(b.v??b.h.eth)-(a.v??a.h.eth)).map(({h,amt,v})=>{const b=[];
   b.push(el('span',h.live==='yes'?'Balance re-checked live just now':`From our index, last scanned ${h.p[5]||'in 2026'}. Confirm before you claim.`,'ok'));
   if(h.claim)b.push(el('p',h.paid?'Claim played through just now without sending anything: the money reaches this wallet.':'Claim tested for this wallet just now: it works.','ok'));
   b.push(where(h.p[1],S,h.p[7]&&h.p[7].some(x=>x[0][0]==='@')?'Old token contract':undefined),...guide(h.p[0],h.p[1],h.p[7],{raw:h.raw,sh:h.sh,me:R.me},S,h.p[8],h.p[9]));
   return hit(h.p[0],amt,usd(v),b)});
 const sw=R.swaps.map(({p,n,fee,test,raw})=>{const got=p.rate==null?null:n*p.rate*(1-fee),pr=P[p.newToken.toLowerCase()],v=add(got!=null&&pr?got*pr:null),b=[];
   if(got!=null)b.push(para(`Swaps for ${fmt(got)} ${p.now}${fee?`, after a ${fmt(fee*100)}% late fee set by the contract`:''}.`));
   if(p.test)b.push(el('span',test?'Claim tested just now: it works':'The claim test did not pass. Do not send a transaction until you know why.','ok'));
   if(p.to!==p.token)b.push(el('p','Approve only the exact amount, never "unlimited".','warn'));
   b.push(where(p.to,S,'Swap contract'),...swapGuide(p,raw));
   return hit(`${p.name}: ${p.old} never swapped`,fmt(n)+' '+p.old,usd(v),b)});
 const br=(R.vals||[]).filter(v=>v.kind==='bridge').map(v=>brHit(v,P,add)),ap=(R.vals||[]).filter(v=>v.kind==='app'||v.kind==='lido').map(v=>appHit(v,P,add)),va=(R.vals||[]).filter(v=>!['app','lido','bridge'].includes(v.kind)).map(v=>valHit(v,E,add));
 claim=total;
 const ch=R.chains.map(c=>{const pr=P[c.id];return{c,v:add(pr?c.n*pr:null)}}).sort((a,b)=>(b.v||0)-(a.v||0)).map(({c,v})=>hit(c.chain,fmt(c.n)+' '+c.coin,usd(v),[para(`These funds are already in the wallet on ${c.chain}. Nothing to claim: switch your wallet to ${c.chain} to use them.`)]));
 claimable=claim;const n=old.length+sw.length+ch.length+va.length+ap.length+br.length;
 if(R.example)out.append(el('span','Example, not a real wallet','eg'));
 if(!n){out.append(el('h3',R.missed.length?'Nothing found in what we could reach':'Nothing found this time'),el('p',"Try any older wallets you used. Most forgotten crypto sits in the ones people stopped opening.",'usd'))}
 else{out.append(el('h3',total>=1?`${usd(total)}${priced?'':'+'}. Found by Orion.`:`${n} ${n===1?'thing':'things'} found by Orion.`),el('p',`${n} ${n===1?'result':'results'}. Tap one to see where it is and how to get it.`,'usd'))}
 block('Left in old contracts','Money these projects still hold in your name.',old);
 block('Stuck in bridges','Withdrawals you started but never finished.',br);
 block('Waiting in apps you used','Deposits, rewards and finished withdrawals you can still collect.',ap);
 block('Ethereum validators','Staked ETH and rewards.',va);
 block('Swaps you never finished','Old tokens that can still become new ones.',sw);
 block('Sitting on other chains','Balances on networks you may have stopped using.',ch);
 if('scam'in R&&!R.many)out.append(shield(R.scam));
 if(n&&!R.many&&!R.example){const p=el('section');p.className='person';p.append(el('h4','Not sure? Claim it with a person'),para('Someone from our team will go through it with you, step by step. You keep control of your wallet the whole time, and we never ask for your seed phrase.'),lnk('Talk to a person',PERSON));out.append(p)}
 if(!R.many)fee(R);
 if(R.missed.length)out.append(para('Not checked this time: '+R.missed.join(', ')+'. Try again later for a full result.'));
 return{total,claimable,n};
}

async function scan(eth,a,lite){const missed=[],guard=lite?null:timeout(scams(a),30000).catch(()=>null);
  const [price,vals,index,swaps,chains]=await Promise.all([prices(),
   (dep=>{dep.catch(()=>{});const known=new Set();let kp;return Promise.all([['Kiln',()=>kp=kiln(eth,a,dep,known)],['Rocket Pool nodes',()=>rocket(eth,a)],['Ethereum validators',()=>solo(eth,a,dep,known,kp)],['Lido',()=>lido(eth,a)],['well-known apps',()=>apps(eth,a)],['Arbitrum bridge',()=>arbBridge(eth,a)],['Optimism bridge',()=>opBridge(eth,a,'Optimism','explorer.optimism.io','0xbEb5Fc579115071764c7423A4f12eDde41f106Ed','optimism')],['Base bridge',()=>opBridge(eth,a,'Base','base.blockscout.com','0x49048044D57e1C92A77f79988d21Fa8fAF74E97e','base')],['Scroll bridge',()=>scrollBridge(eth,a)],...['base','optimism','arbitrum-one'].map(c=>['apps on '+SCAN[c][0],()=>appsOn(c,a)])].map(async([n,f])=>{try{return await timeout(f().catch(async()=>{await new Promise(z=>setTimeout(z,1200));return f()}),45000)}catch{missed.push(n);return null}})).then(l=>l.flat().filter(v=>{if(v?.bad)missed.push(v.bad);return v&&!v.bad}))})(deposits(a)),
   lookup(a).catch(()=>{missed.push('the old-contract index');return[]}).then(l=>Promise.all(l.concat(LIVE.map(p=>({p,eth:0,toks:[],extra:true}))).map(async h=>{const f=h.p[3];if(f)try{const two=f.includes(','),c=new ethers.Contract(h.p[1],[`function ${f} view returns(uint256)`],eth),raw=await timeout(two?c.getFunction(f)(ethers.ZeroAddress,a):c.getFunction(f)(a),15000);
      if(raw===0n)return null;h.raw=raw;h.live='yes';h.eth=Number(raw)/1e18;
      }catch{}
     const st=h.p[7];if(!st)return h.extra?null:h;try{if(st.some(x=>x.includes('S')))h.sh=await timeout(new ethers.Contract(h.p[1],['function balanceOf(address) view returns(uint256)'],eth).balanceOf(a),15000);
      if(st.length===1&&(h.raw||!st[0].includes('A'))){const f=st[0][0],ty=f.slice(f.indexOf('(')+1,-1).split(','),V={A:h.raw,S:h.sh,Z:ethers.ZeroAddress,H:a},args=st[0].slice(1).map((x,i)=>V[x]!==undefined?V[x]:ty[i]==='bool'?x==='1':ty[i]==='bytes32'?ethers.ZeroHash:x);h.claim=await timeout(new ethers.Contract(h.p[1],['function '+f],eth).getFunction(f).staticCall(...args,{from:a}),15000).then(()=>true,no);
       // Play the claim through on a copy of the chain and see what really reaches the wallet. Nothing is sent.
       if(h.claim)try{const d=new ethers.Interface(['function '+f]).encodeFunctionData(f,args),z=await timeout(eth.send('eth_simulateV1',[{blockStateCalls:[{stateOverrides:{[a]:{balance:'0x56bc75e2d63100000'}},calls:[{from:a,to:h.p[1],data:d}]}],traceTransfers:true,validation:false},'latest']),15000),c=z[0].calls[0];
        if(c.status==='0x1'){let e=0n,any=false;for(const l of c.logs||[])if(l.topics?.length===3&&l.topics[0]==='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'&&l.topics[2].slice(-40).toLowerCase()===a.slice(2).toLowerCase()&&l.data!=='0x'&&BigInt(l.data)>0n){any=true;if(/^0xe{40}$/i.test(l.address))e+=BigInt(l.data)}
         if(!any)return null;h.paid=true;if(!h.live&&e>0n&&!h.toks.length){h.eth=Number(e)/1e18;h.live='yes'}}}catch{}}
}catch{}return h.extra&&h.live!=='yes'?null:h}))).then(l=>l.filter(Boolean)),
   Promise.all(SWAPS.map(async p=>{try{const c=new ethers.Contract(p.token,['function balanceOf(address) view returns(uint256)'],eth),raw=await timeout(c.balanceOf(a),15000);if(raw<10n**15n)return null;let fee=0,test;
     if(p.fee)fee=Number(await timeout(new ethers.Contract(p.to,['function fee() view returns(uint256)'],eth).fee(),15000))/1e18;
     if(p.test)test=await timeout(new ethers.Contract(p.to,['function '+p.fn],eth).getFunction(p.fn).staticCall(raw,{from:a}),15000).then(()=>true,no);
     return{p,n:Number(raw)/1e18,raw,fee,test}}catch{missed.push(p.old);return null}})).then(l=>l.filter(Boolean)),
   Promise.all(CHAINS.map(async([chain,n,coin,pid,w])=>{const pv=node(n);try{await timeout(pv._detectNetwork(),9000);const[b,x]=await Promise.all([timeout(pv.getBalance(a),12000),w?timeout(new ethers.Contract(w,['function balanceOf(address) view returns(uint256)'],pv).balanceOf(a),12000):0n]);
      const r=[];if(b>2n*10n**14n)r.push({chain,coin,id:pid,n:Number(b)/1e18});if(x>2n*10n**14n)r.push({chain,coin:'WETH',id:'ethereum',n:Number(x)/1e18});return r}catch{missed.push(chain);return[]}finally{pv.destroy()}})).then(l=>l.flat())]);
  return{me:a,price,vals,index,swaps,chains,missed,...(lite?{}:{scam:await guard})}}
// Scammers send fake transfers from addresses made to look like ones you use, hoping you copy the wrong one
const alike=(x,y)=>{x=x.slice(2).toLowerCase();y=y.slice(2).toLowerCase();if(x===y)return false;let p=0,q=0;while(x[p]===y[p])p++;while(x[39-q]===y[39-q])q++;return p>=3&&q>=3&&p+q>=7};
// Hidden characters, and letters from other alphabets that pass for ours
const ODD=/[\u0300-\u052f\u0c80-\u0cff\u1200-\u167f\u1780-\u17ff\u1d00-\u1dbf\u200b-\u200f\u2060-\u214f\u2c80-\u2cff\ua4d0-\ua4ff\ufe00-\ufe0f\ufeff]/;
async function scams(a){const get=async(p,n)=>{let q='',o=[];for(let i=0;i<n;i++){const j=await getJ(`${SCOUT}/v2/addresses/${a}/${p}${q&&(p.includes('?')?'&':'?')+q}`);o.push(...j.items||[]);if(!j.next_page_params)break;q=new URLSearchParams(j.next_page_params).toString()}return o};
 const[tx,tk]=await Promise.all([get('transactions',3),get('token-transfers?type=ERC-20',4)]),real=new Map(),sent=new Map(),odd=new Map(),put=(m,k,d)=>{if(k&&k!==a&&!m.has(k))m.set(k,d)};
 for(const t of tx){const v=+t.value/1e18,me=t.from?.hash===a,o=me?t.to?.hash:t.from?.hash;if(me&&v>0){put(sent,o,t.timestamp);put(real,o,t.timestamp)}else if(!me)put(v>=.0005?real:odd,o,t.timestamp)}
 let fakes=0;for(const t of tk){const out=t.from?.hash===a,o=out?t.to?.hash:t.from?.hash,worth=(+t.token?.exchange_rate||0)*(+(t.total?.value||0)/10**(+t.total?.decimals||0)),sy=t.token?.symbol||'';
  if(!+t.token?.exchange_rate&&(ODD.test(sy)||/^(ETH|USDC|USDT|DAI|WETH|WBTC)$/i.test(sy)))fakes++;
  // Real money can't leave without the owner's say, so only transfers worth nothing can be faked
  if(worth>=1){put(real,o,t.timestamp);if(out)put(sent,o,t.timestamp)}else put(odd,o,t.timestamp)}
 const pairs=[],bad=[];for(const[f,d]of odd)if(!real.has(f))for(const g of real.keys())if(alike(f,g)){pairs.push({fake:f,real:g,d});break}
 const S=[...sent.keys()];S.forEach((x,i)=>S.slice(i+1).forEach(y=>{if(alike(x,y))bad.push([x,y])}));
 return{pairs:pairs.sort((x,y)=>x.d<y.d?1:-1),bad,fakes,seen:tx.length+tk.length}}
const split=(x,y)=>{let p=2,q=0;while(x[p]?.toLowerCase()===y[p]?.toLowerCase()&&p<42)p++;while(x[41-q]?.toLowerCase()===y[41-q]?.toLowerCase()&&q<40)q++;return[x.slice(0,p),x.slice(p,42-q),x.slice(42-q)]};
const pair=(x,y)=>{const c=el('code'),[p,m,q]=split(x,y);c.append(p,el('mark',m),q);return c};
function shield(s){const o=el('section');o.className='shield';if(!s){o.append(el('h4','Scam check'),para("We couldn't read this wallet's history just now, so the scam check didn't run."));return o}
 const n=s.pairs.length;o.append(el('h4',s.bad.length?'Look at this first':n?`${n} look-alike ${n===1?'address':'addresses'} in this wallet's history`:'Scam check: no look-alike addresses found'));
 for(const[x,y]of s.bad.slice(0,3))o.append(el('p','This wallet has sent money to two addresses that look almost the same. One may belong to a scammer. Check both before you send again.','warn'),para(pair(x,y)),para(pair(y,x)));
 if(n){o.append(para('Someone is putting fake transfers in your history, from addresses made to look like ones you really use. They hope you copy theirs by mistake. Never copy an address from your history. Copy it from the wallet itself, and check the middle.'));
  for(const p of s.pairs.slice(0,3))o.append(para('Real: ',pair(p.real,p.fake)),para('Fake: ',pair(p.fake,p.real)));if(n>3)o.append(para(`And ${n-3} more.`))}
 if(s.fakes)o.append(para(`${plural(s.fakes,'transfer')} of tokens that look like fakes of well-known coins. Treat them as worthless. Don't try to swap them or visit any site they name.`));
 if(!n&&!s.bad.length)o.append(para(s.seen?`We read the last ${s.seen} transfers on Ethereum. That is a good sign, not a guarantee.`:'This wallet has no transfers on Ethereum yet.'));
 return o}
// Many wallets at once
const parse=v=>[...new Set((v.match(/0x[0-9a-f]{40}(?![0-9a-f])|[^\s,;]+\.eth\b/gi)||[]).map(x=>x.toLowerCase()))];
async function checkMany(list){const id=++run,here=()=>id===run,L=list.slice(0,50);$('go').disabled=true;const eth=node('ethereum',1),rows=[];let done=0;const root=$('out'),bar=el('p',`Checking ${L.length} wallets. This takes a few minutes. Keep this page open.`);root.replaceChildren(bar);
 const show=end=>{if(!here())return;rows.sort((x,y)=>y.total-x.total);const T=rows.reduce((s,x)=>s+x.total,0),hits=rows.filter(x=>x.n);claimable=rows.reduce((s,x)=>s+x.claimable,0);root.replaceChildren(...(end?[]:[el('p',`Checked ${done} of ${L.length} wallets…`)]),el('h3',T>=1?`${usd(T)} across ${plural(hits.length,'wallet')}. Found by Orion.`:end?'Nothing found this time':'Looking…'));
  const s=el('section');s.append(...hits.map(x=>{const d=hit(x.label,plural(x.n,'result'),usd(x.total),[x.box]);d.classList.add('wal');return d}));root.append(s);
  if(end){const no=rows.filter(x=>!x.n&&!x.err&&!x.missed.length).length,part=rows.filter(x=>x.missed.length),bad=rows.filter(x=>x.err);if(no)root.append(para(`${plural(no,'wallet')} with nothing found.`));if(part.length)root.append(para(`${plural(part.length,'wallet')} could not be checked in full, because a data source was busy: ${part.map(x=>x.label).join(', ')}. Check those again on their own.`));if(bad.length)root.append(para('Could not check: '+bad.map(x=>x.label).join(', ')));if(list.length>50)root.append(para(`We checked the first 50 of ${list.length}. Paste the rest next.`));
   const b=el('button','Download as a spreadsheet','btn');b.type='button';b.onclick=()=>{const c=x=>'"'+String(x).replace(/"/g,'""').replace(/^([=+@-])/,"'$1")+'"',u=URL.createObjectURL(new Blob([[['Wallet','Address','What','Amount and value','Wallet total USD','Not checked'],...rows.flatMap(x=>(x.items.length?x.items:[['','']]).map(i=>[x.label,x.a||'',i[0],i[1],x.total.toFixed(2),x.missed.join('; ')]))].map(r=>r.map(c).join(',')).join('\n')],{type:'text/csv'})),l=el('a');l.href=u;l.download='found-by-orion.csv';l.click();setTimeout(()=>URL.revokeObjectURL(u),5000)};root.append(b);out=root;fee({})}};
 const q=[...L];await Promise.all([0,1].map(async()=>{while(q.length&&here()){const v=q.shift(),row={label:v.startsWith('0x')?v.slice(0,8)+'…'+v.slice(-6):v,total:0,claimable:0,n:0,items:[],missed:[]};try{row.a=v.startsWith('0x')?ethers.getAddress(v):await timeout(eth.resolveName(v),15000);if(!row.a)throw Error('name');const R=await scan(eth,row.a,true);R.many=true;row.missed=R.missed;row.box=el('div');const keep=out;out=row.box;Object.assign(row,render(R));out=keep;row.items=[...row.box.querySelectorAll('summary')].map(x=>[...x.children].map(c=>c.textContent))}catch{row.err=true}rows.push(row);done++;show(false)}}));
 show(true);if(here())$('go').disabled=false}
let run=0;
async function check(v){const id=++run,here=()=>id===run,say=t=>{if(here())out.replaceChildren(el('p',t))};say('Looking…');$('go').disabled=true;
 try{let a=v.trim();const missed=[];
  if(!window.ethers)return say("The checker didn't load. Refresh the page and try again.");
  const eth=node('ethereum',1);
  if(/^0x[0-9a-f]{40}$/i.test(a)){try{a=ethers.getAddress(a)}catch{return say('That address has a typo. Copy it again from your wallet.')}}
  else if(/^[^\s]+\.[^\s]+$/.test(a)){const n=a;try{a=await timeout(eth.resolveName(n),15000)}catch{return say(`We couldn't look up ${n}. Paste the 0x address instead.`)}if(!a)return say(`${n} doesn't point to a wallet. Paste the 0x address instead.`)}
  else if(/^(\d{1,8}|0x[0-9a-f]{96})$/i.test(a)){say('Looking up that validator…');let v;try{v=(await getJ(BEACON+a.toLowerCase())).data?.[0]}catch{return say("We couldn't reach the validator data. Try again in a minute.")}if(!v)return say('No validator with that number or key.');
   const c=v.validator.withdrawal_credentials;if(c.startsWith('0x00')){if(here())render({price:await prices(),vals:[{kind:'bls',num:true,n:1,eth:+v.balance/1e9,ids:[v.index]}],index:[],swaps:[],chains:[],missed:[]});return}
   let w=null;try{w=asAddr((await many(eth,KILNS.map(K=>[K,enc('getWithdrawer',v.validator.pubkey)]))).find(x=>x))}catch{}a=w&&w!==ethers.ZeroAddress?w:ethers.getAddress('0x'+c.slice(-40))}
  else return say('Paste a full 0x address (42 characters), a name ending in .eth, or a validator number.');
  say('Searching old contracts, bridges, apps, validators, token swaps and other chains…');
  await timeout(feed(),4000).catch(()=>0);const R=await scan(eth,a);if(here())render(R);
 }catch(e){say('Something went wrong, so this is not a result. Try again in a minute.')}
 finally{if(here())$('go').disabled=false}}
const start=v=>{const l=parse(v);out=$('out');return l.length>1?checkMany(l):check(l.length===1&&v.trim().length>50&&!/^0x[0-9a-f]{96}$/i.test(v.trim())?l[0]:v)};
$('f').addEventListener('submit',e=>{e.preventDefault();start($('addr').value)});
// A one-line box drops line breaks, so keep pasted lists apart
$('addr').addEventListener('paste',e=>{const t=e.clipboardData?.getData('text')||'';if(/\n/.test(t.trim())){e.preventDefault();$('addr').value=t.trim().split(/\s+/).join(' ')}});
self.Orion={addLive,KNOWN:()=>[...PROJ.map(p=>p[1]),...LIVE.map(p=>p[1]),...APPS.flatMap(p=>[p.c,p.to].filter(Boolean)),...SWAPS.flatMap(p=>[p.token,p.newToken,p.to]),...KILNS,LIDO,...Object.values(PORTAL),MC],scan,render,scams,node,ALL,slug,setOut:x=>{out=x},timeout};
$('eg').addEventListener('click',()=>{run++;out=$('out');$('go').disabled=false;const g=n=>PROJ.find(p=>p[0]===n);
 render({example:true,missed:[],price:{ethereum:1600,[SWAPS[0].newToken.toLowerCase()]:.07},index:[{p:g('EtherDelta v2'),eth:1.42,toks:[],live:'no'},{p:g('Token.Store'),eth:.31,toks:[],live:'no'}].filter(h=>h.p),swaps:[{p:{...SWAPS[0],test:false},n:12500,fee:0}],chains:[{chain:'Base',coin:'ETH',id:'ethereum',n:.12}]})});
// What's new, read live from our own bot, so the page never needs an update for it
const FEED='https://foundbyorion-bot.netlify.app/latest';
const ago=t=>{const d=Math.floor((Date.now()-t)/864e5);return d<1?'today':d===1?'yesterday':d<45?d+' days ago':Math.round(d/30)+' months ago'},dmy=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const open_=n=>{const a=ALL.find(x=>slug(x[0])===n);return a?()=>openProject(a):null};
const row=(top,sub,go)=>{const d=el(go?'button':'div',top,'row1');if(go){d.type='button';d.addEventListener('click',go)}d.append(el('span',sub));return d};
let feedP;const feed=()=>feedP||=timeout(fetch(FEED).then(r=>r.json()),9000).then(j=>{addLive((j.added||[]).map(x=>x.p));self.INFO2=Object.fromEntries((j.added||[]).filter(x=>x.p).map(x=>[x.p[1].toLowerCase(),[x.about,'',x.eth,x.own]]));$('np').textContent=+$('np').textContent+LIVE.length;list();return j}).catch(()=>null);
async function latest(){const j=await feed();if(!j)return;const C=(j.claimed||[]).slice(0,7),A=(j.added||[]),N=(j.closing||[]);
 $('l1').replaceChildren(...(C.length?C.map(m=>row(`${fmt(m.eth)} ETH (${usd(m.usd)}) came out of ${m.name}`,ago(m.at),open_(m.slug))):[para('Nothing in the last few days.')]));
 $('l2').replaceChildren(...A.slice(0,7).map(x=>row(x.p?x.p[0]:x.name,'Added '+dmy(x.date)+(x.eth>=1?`, about ${fmt(x.eth)} ETH inside`:x.note?', '+x.note:''),x.p?open_(slug(x.p[0])):x.slug?open_(x.slug):null)));
 $('l3').replaceChildren(...(N.length?N.map(x=>{const d=row(x.name,x.at?dmy(x.at)+'. '+x.text:x.text);if(/^https:/.test(x.url||''))d.append(lnk('Official page',x.url));return d}):[para('Nothing we know of right now.')]));
 $('latest').hidden=false;if(self.location.hash==='#latest')$('latest').scrollIntoView()}
if(self.location&&$('l1'))latest();
// Links like foundbyorion.com/#0x… open with that wallet. The part after # is never sent to a server.
const hs=decodeURIComponent((self.location?.hash||'').slice(1));if(/^(0x[0-9a-f]{40}|[a-z0-9.-]+\.eth)$/i.test(hs)){$('addr').value=hs;start(hs)}else if(hs&&!document.getElementById(hs)){const a=ALL.find(x=>slug(x[0])===hs);if(a)openProject(a);else feed().then(()=>{const b=ALL.find(x=>slug(x[0])===hs);if(b)openProject(b)})}
const h=window.claude?.hot;h?.snapshot?.(()=>({a:$('addr').value}));h?.ready?.(d=>{if(d?.a)$('addr').value=d.a});
}
