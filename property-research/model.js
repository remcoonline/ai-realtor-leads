// Shared by the page and by the tests. All money in dollars.
const S=[
 {id:'keep',n:'Keep and re-tenant',d:'Split the existing 9,092 sf building into storefronts',ret:.3788,units:0,sp:0,reno:1,st:'1 story'},
 {id:'retail',n:'New retail center',d:'10,000 sf of shops with about 40 surface spaces',ret:.4167,units:0,sp:0,st:'1 story'},
 {id:'mix3',n:'Shops + apartments, 3 stories',d:'6,000 sf retail, 32 apartments, 50 garage spaces',ret:.25,units:32/24000,sp:50/24000,st:'3 stories'},
 {id:'apt4',n:'Apartment complex, 4 stories',d:'40 apartments over 62 garage spaces, no retail',ret:0,units:40/24000,sp:62/24000,st:'4 stories'},
 {id:'mix6',n:'Shops + apartments, 6 stories',d:'5,000 sf retail, 70 apartments, 108 garage spaces',ret:.2083,units:70/24000,sp:108/24000,st:'6 stories'}];
const C={
 low:{rent:2375,rr:28,hard:300,rhard:225,sph:40000,cap:6.25,rcap:7.5,pilot:0},
 base:{rent:2500,rr:32,hard:270,rhard:190,sph:35000,cap:5.75,rcap:7,pilot:0},
 high:{rent:2700,rr:36,hard:215,rhard:160,sph:25000,cap:5.25,rcap:6.5,pilot:1}};
const K={gsf:1098,unitNet:900,soft:.18,fin:.07,site:15,reno:75,vac:.05,rvac:.07,opex:6500,other:100,tax:.02113,sell:.03,profit:.15,close:.02};
function run(s,a,lot,price){
 const sf=s.ret*lot,u=Math.floor(s.units*lot+1e-6),sp=Math.round(s.sp*lot);
 const rnoi=sf*a.rr*(1-K.rvac)*.95, rv=rnoi/(a.rcap/100);
 const egi=u*(a.rent+K.other)*12*(1-K.vac);
 const av=a.pilot?(egi*.9-u*K.opex)/(a.cap/100):(egi-u*K.opex)/(a.cap/100+K.tax);
 const value=rv+Math.max(0,av);
 const hard=s.reno?sf*K.reno:sf*a.rhard+u*K.gsf*a.hard+sp*a.sph+lot*K.site;
 const cost=hard*(1+K.soft)*(1+K.fin);
 const land=(value*(1-K.sell-K.profit)-cost)/(1+K.close);
 const profit=value*(1-K.sell)-cost-price*(1+K.close);
 return {sf,u,sp,noi:rnoi+av*(a.cap/100),value,hard,cost,land,profit};
}
if(typeof module!=='undefined')module.exports={S,C,K,run};
