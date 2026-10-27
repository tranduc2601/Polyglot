import type {Page} from '@playwright/test';
export async function bounds(page:Page,includeGeometry=false){return page.evaluate((includeGeometry)=>{
 const width=innerWidth,issues:{kind:string;node:string;text:string;left:number;right:number}[]=[];
 const geometry:string[]=[];
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 let node:Node|null;
 while((node=walker.nextNode())){
  if(!node.textContent?.trim())continue;const parent=node.parentElement;if(!parent||parent.closest('script,style,svg,[aria-hidden="true"]'))continue;
  const css=getComputedStyle(parent);if(css.visibility==='hidden'||css.display==='none')continue;
  const range=document.createRange();range.selectNodeContents(node);
  const rects=Array.from(range.getClientRects()).filter(rect=>rect.width&&rect.height);
  for(const rect of rects){
   if(includeGeometry)geometry.push([rect.left,rect.right,rect.top,rect.bottom].map(value=>Math.round(value*4)).join(','));
   const control=parent.closest('button,legend'),controlBox=control?.getBoundingClientRect();
   if(controlBox&&controlBox.width&&getComputedStyle(control!).textOverflow!=='ellipsis'&&(rect.left<controlBox.left-1||rect.right>controlBox.right+1))
    issues.push({kind:'control-text',node:control!.tagName+'.'+control!.className,text:node.textContent.trim().slice(0,90),left:Math.round(rect.left),right:Math.round(rect.right)});
   if(rect.left>=-1&&rect.right<=width+1)continue;
   let clipped=false;
   for(let ancestor:HTMLElement|null=parent;ancestor;ancestor=ancestor.parentElement){
    const style=getComputedStyle(ancestor),box=ancestor.getBoundingClientRect();
    if(['auto','scroll'].includes(style.overflowX)&&box.left>=-1&&box.right<=width+1){clipped=true;break;}
   }
   if(!clipped)issues.push({kind:'text',node:parent.tagName+'.'+parent.className,text:node.textContent.trim().slice(0,90),left:Math.round(rect.left),right:Math.round(rect.right)});
  }
 }
 return {width,scrollWidth:document.documentElement.scrollWidth,issues,...(includeGeometry?{geometry:geometry.join(';')}: {})};
},includeGeometry);}
