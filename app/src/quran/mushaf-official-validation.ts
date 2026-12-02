// Canonical verse numbering only; no dependency on QCF4 glyphs or page downloads.
export function validateOfficialVerseSequence(words:readonly {key:string;position:number;kind:string}[],counts:readonly number[]){
 if(!words.length)throw Error('Empty official page');
 let previous:typeof words[number]|undefined;
 for(const word of words){
  const [s,a]=word.key.split(':').map(Number);
  if(!Number.isInteger(s)||s<1||s>counts.length||!Number.isInteger(a)||a<1||a>counts[s-1]||word.key!==s+':'+a)throw Error('Invalid canonical verse');
  if(!Number.isInteger(word.position)||word.position<1||word.position>300||!['word','end'].includes(word.kind))throw Error('Invalid word identity');
  if(previous){
   if(previous.key===word.key){
    if(previous.kind==='end'||word.position!==previous.position+1)throw Error('Invalid word sequence');
   }else{
    const [ps,pa]=previous.key.split(':').map(Number);
    const next=pa===counts[ps-1]?(ps+1)+':1':ps+':'+(pa+1);
    if(previous.kind!=='end'||word.key!==next||word.position!==1)throw Error('Invalid verse transition');
   }
  }
  previous=word;
 }
}
