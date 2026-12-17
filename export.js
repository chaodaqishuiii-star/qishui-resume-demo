// Same text layout and embedded Chinese font as the mini program. All PDF and photo processing is local.
let preparing;
async function prepare() {
  if (!preparing) preparing = (async () => {
    await Promise.all([import('./vendor/resume-pdf/pdf-font.js'), import('./vendor/resume-pdf/image-data.js'), import('./vendor/resume-pdf/resume-readiness.js')]);
    await import('./vendor/resume-pdf/pdf.js');
    const font = window.QishuiPDFFont;
    if (!font.bytes) {
      const response = await fetch(new URL('./vendor/resume-pdf/qishui-resume-font.bin',import.meta.url));
      if (!response.ok) throw Error('字体未能加载，请重新导出。');
      font.bytes = new Uint8Array(await response.arrayBuffer());
    }
  })().catch(error => {preparing = null; throw error;});
  return preparing;
}
export async function makePDF(text, photo) {
  if (!text.trim()) throw Error('当前稿为空，请先填写简历正文。');
  await prepare();
  const options = photo ? {photo} : {};
  return new Blob([window.ResumePDF.build(text, options)], {type:'application/pdf'});
}
export async function readPhoto(file) {
  if (!file || file.size > 10 * 1024 * 1024 || !/^image\/(jpeg|png|webp)$/i.test(file.type)) throw Error('请选择 10 MB 以内的 JPG、PNG 或 WebP 图片。');
  const url = URL.createObjectURL(file);
  try {
    const image=new Image();image.src=url;await image.decode();
    if(!image.naturalWidth || !image.naturalHeight)throw Error('照片无法读取，请重新选择。');
    const scale=Math.min(1,420/image.naturalWidth,540/image.naturalHeight);
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
    return {src:canvas.toDataURL('image/jpeg',0.84),width:canvas.width,height:canvas.height,encoding:'jpeg'};
  } catch { throw Error('照片无法读取，请选择 JPG、PNG 或 WebP 图片。'); }
  finally {URL.revokeObjectURL(url);}
}
