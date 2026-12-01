export interface PlateKit { bar:number; plates:{weight:number; pairs:number}[] }
export const defaultPlateKit:PlateKit={bar:20,plates:[25,20,15,10,5,2.5,1.25].map(weight=>({weight,pairs:2}))};
export function calculatePlates(target:number,kit:PlateKit){
 if(!Number.isFinite(target)||target<0||!Number.isFinite(kit.bar)||kit.bar<0||kit.bar>50||kit.bar*4%1||kit.plates.length>12||kit.plates.some(p=>!Number.isFinite(p.weight)||p.weight<.25||p.weight>50||p.weight*4%1||!Number.isInteger(p.pairs)||p.pairs<0||p.pairs>20))throw new Error('Ungültige Scheibenkonfiguration');
 const weights=[...new Set(kit.plates.map(p=>p.weight))].sort((a,b)=>b-a);
 const ceiling=Math.max(0,Math.ceil((target-kit.bar)*2))+Math.max(0,...weights)*4;
 const available=new Map(weights.map(w=>[w,kit.plates.filter(p=>p.weight===w).reduce((n,p)=>n+p.pairs,0)]));
 // Bounded subset sum in 250 g units, storing the fewest plates for each side.
 const sums=new Map<number,number[]>([[0,[]]]);
 for(const weight of weights){const before=[...sums];for(const [sum,combination] of before)for(let n=1;n<=(available.get(weight)??0);n++){const next=sum+weight*4*n;if(next>ceiling)break;const candidate=[...combination,...Array(n).fill(weight)];if(!sums.has(next)||sums.get(next)!.length>candidate.length)sums.set(next,candidate);}}
 const options=[...sums].map(([sum,plates])=>({total:kit.bar+sum/2,plates})).sort((a,b)=>a.total-b.total);
 const exact=options.find(o=>Math.abs(o.total-target)<.00001);
 return {exact,lower:options.filter(o=>o.total<target).at(-1),upper:options.find(o=>o.total>target)};
}
