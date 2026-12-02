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

/** Actual measured artwork inside the optical crop; fall back to the crop
 * when the measurement is invalid or extends outside the source viewport. */
export function measuredLogoBox(asset:LogoAsset|null):SvgViewBox {
  if(!asset)return {x:0,y:0,width:1,height:1};
  const crop=visibleLogoBox(asset),m=asset.analysis?.geometry?.visualBounds;
  if(!valid(m)||m.x<crop.x||m.y<crop.y||m.x+m.width>crop.x+crop.width||m.y+m.height>crop.y+crop.height)return crop;
  return m;
}
export function placeMeasuredLogo(asset:LogoAsset|null,cx:number,cy:number,visualWidth:number) {
  const m=measuredLogoBox(asset),crop=asset?visibleLogoBox(asset):m;
  const scale=visualWidth/m.width,visualHeight=m.height*scale;
  const visual={x:cx-visualWidth/2,y:cy-visualHeight/2,width:visualWidth,height:visualHeight};
  const viewport={x:visual.x+(crop.x-m.x)*scale,y:visual.y+(crop.y-m.y)*scale,width:crop.width*scale,height:crop.height*scale};
  return {visual,viewport};
}
export function clearSpaceLayout(asset:LogoAsset|null,frame:LogoFrame,rule:number) {
  const m=measuredLogoBox(asset),ratio=m.width/m.height;
  const k=Number.isFinite(rule)?Math.max(.1,Math.min(2,rule)):.25;
  const height=Math.min(frame.width/(ratio+2*k),frame.height/(1+2*k));
  const placed=placeMeasuredLogo(asset,frame.x+frame.width/2,frame.y+frame.height/2,height*ratio);
  const space=placed.visual.height*k;
  return {...placed,space,protected:{x:placed.visual.x-space,y:placed.visual.y-space,width:placed.visual.width+2*space,height:placed.visual.height+2*space}};
}
/** Both minimum-size specimens share one diagram magnification. CSS pixels
 * use the nominal 96 px/in conversion for comparison, not physical screen DPI. */
export function minimumSizeLayout(asset:LogoAsset|null,mm:number,px:number,maxWidth=600,maxHeight=270) {
  const m=measuredLogoBox(asset),ratio=m.width/m.height;
  const printUnits=Math.max(1,Number.isFinite(mm)?mm:10)*10;
  const digitalUnits=Math.max(1,Number.isFinite(px)?px:40)*25.4/96*10;
  const maxUnits=Math.max(printUnits,digitalUnits);
  const magnification=Math.min(4,maxWidth/maxUnits,maxHeight*ratio/maxUnits);
  return {printWidth:printUnits*magnification,digitalWidth:digitalUnits*magnification,magnification};
}
