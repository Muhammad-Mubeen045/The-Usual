export const limits={tone:7,hair:6,cut:5,beard:3,glasses:2,width:4,chin:4,eyes:4,nose:4,mouth:4,brows:4,build:4,height:4,top:3,extra:3};
export function valid(a){return !!a&&Object.keys(a).length===Object.keys(limits).length&&Object.entries(limits).every(([k,n])=>Number.isInteger(a[k])&&a[k]>=0&&a[k]<=n);}
