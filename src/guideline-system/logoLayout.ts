import type { LogoAsset, SvgViewBox } from '../types/guideline';

export type LogoFrame = { x:number; y:number; width:number; height:number };
export type LogoFitMode = 'standard' | 'exact';

function valid(box:SvgViewBox | undefined): box is SvgViewBox {
  return !!box && [box.x,box.y,box.width,box.height].every(Number.isFinite)
    && box.width>0 && box.height>0
    && Number.isFinite(box.width/box.height) && box.width/box.height>0;
}

/** Crop redundant canvas whitespace, never artwork extending beyond its source viewport. */
export function visibleLogoBox(asset:LogoAsset):SvgViewBox {
  const canvas=valid(asset.viewBox)?asset.viewBox:{x:0,y:0,width:1,height:1};
  const measured=asset.analysis?.geometry?.visualBounds;
  if(!valid(measured))return canvas;
  const epsilon=Math.max(canvas.width,canvas.height)*.002;
  if(measured.x<canvas.x-epsilon || measured.y<canvas.y-epsilon ||
     measured.x+measured.width>canvas.x+canvas.width+epsilon ||
     measured.y+measured.height>canvas.y+canvas.height+epsilon)return canvas;
  const pad=Math.max(measured.width,measured.height)*.025;
  const left=Math.max(canvas.x,measured.x-pad),top=Math.max(canvas.y,measured.y-pad);
  const right=Math.min(canvas.x+canvas.width,measured.x+measured.width+pad);
  const bottom=Math.min(canvas.y+canvas.height,measured.y+measured.height+pad);
  const cropped={x:left,y:top,width:right-left,height:bottom-top};
  return valid(cropped)?cropped:canvas;
}

/** A bounded, proportional fit in document units, independent of source units.
 * The frame is a maximum design area, not a target to fill at any cost.
 * Measurement diagrams use exact mode to avoid applying optical padding twice.
 */
export function fitLogoFrame(asset:LogoAsset|null,frame:LogoFrame,mode:LogoFitMode='standard'):LogoFrame {
  const {x,y,width,height}=frame;
  const source=asset?visibleLogoBox(asset):{x:0,y:0,width:1,height:1};
  const ratio=source.width/source.height;
  const orientation=ratio>=2.2?'wide':ratio<=.72?'tall':ratio>=.85&&ratio<=1.2?'compact':'balanced';
  const limits=mode==='exact'?[1,1]:orientation==='wide'?[.86,.86]:orientation==='tall'?[.80,.82]:orientation==='compact'?[.78,.78]:[.84,.84];
  const w=Math.min(width*limits[0],height*limits[1]*ratio);
  const h=w/ratio;
  return {x:x+(width-w)/2,y:y+(height-h)/2,width:w,height:h};
}
