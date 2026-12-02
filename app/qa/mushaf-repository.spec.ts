import {test,expect} from '@playwright/test';
import {validatePage,pageUrl,requiredFonts,pageVerseKeys,loadMushafPage, type MushafPage} from '../src/quran/mushaf-repository';

// Artificial fixture: tests structure only, never used as Quran content.
function fixture():MushafPage{return {page:3,font:'QCF4_Hafs_01',surahs:[{id:2,name:'fixture',name_arabic:'fixture',verse_start:6,verse_end:6}],lines:Array.from({length:15},(_,i)=>({line:i+1,words:[{code:0xf100+i,char:String.fromCodePoint(0xf100+i),font:'QCF4_Hafs_01',text:'fixture',type:i===14?'end':'word',verse_key:'2:6',position:i+1}]}))}}
test('page repository accepts ordered synthetic glyph data and rejects malformed data',()=>{
 const data=fixture();
 expect(validatePage(data,3)).toBe(true);
 expect(validatePage(data,4)).toBe(false);
 expect(validatePage({...data,lines:data.lines.slice(1)},3)).toBe(false);
 const wrong=fixture();wrong.lines[1].words[0].position=4;expect(validatePage(wrong,3)).toBe(false);
 const glyph=fixture();glyph.lines[0].words[0].char='x';expect(validatePage(glyph,3)).toBe(false);
 const font=fixture();font.lines[0].words[0].font='QCF4_Hafs_48';expect(validatePage(font,3)).toBe(false);
 expect(requiredFonts(data)).toEqual(['QCF4_Hafs_01']);
 expect(pageVerseKeys(data)).toEqual(['2:6']);
 expect(pageUrl(1)).toContain('/001.json');expect(pageUrl(604)).toContain('/604.json');expect(()=>pageUrl(0)).toThrow();expect(()=>pageUrl(605)).toThrow();
});
test('page loader rejects wrong page and unsuccessful response',async()=>{
 const good:typeof fetch=async()=>new Response(JSON.stringify(fixture()));
 await expect(loadMushafPage(3,good)).resolves.toMatchObject({page:3});
 await expect(loadMushafPage(4,good)).rejects.toThrow('Invalid Mushaf page data');
 const failed:typeof fetch=async()=>new Response('',{status:503});
 await expect(loadMushafPage(3,failed)).rejects.toThrow('503');
});
