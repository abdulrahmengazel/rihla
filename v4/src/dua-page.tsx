import {useState} from 'react';
import {Button,Card,Stack,Typography,QuranText,TextField} from '../../rds/src/index';
import {duas,duaCategories} from './dua';
const normalize=(s:string)=>s.replace(/[\u064B-\u065F\u0670]/g,'').replace(/[أإآ]/g,'ا').trim();
export function DuaPage(){const [category,C]=useState(''),[query,Q]=useState('');
const filtered=duas.filter(d=>(!category||d.category===category)&&normalize(d.title+' '+d.text+' '+d.source).includes(normalize(query)));
return <Stack><Typography variant="headline">مكتبة الأدعية</Typography><TextField label="البحث في الأدعية" value={query} onChange={e=>Q(e.target.value)}/><label>التصنيف<select value={category} onChange={e=>C(e.target.value)}><option value="">جميع التصنيفات</option>{duaCategories.map(c=><option key={c}>{c}</option>)}</select></label><Typography variant="label">{filtered.length} أدعية</Typography>{!filtered.length&&<Typography>لا توجد نتائج مطابقة</Typography>}{filtered.map(d=><Card key={d.id}><Stack><Typography variant="title">{d.title}</Typography><QuranText>{d.text}</QuranText><Typography variant="label">{d.source}</Typography></Stack></Card>)}</Stack>}
