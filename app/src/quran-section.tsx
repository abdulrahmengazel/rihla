import {useEffect} from 'react';
import {publicReaderHref} from './quran/mushaf-public-config';
export function QuranSection(){
 useEffect(()=>{location.replace(publicReaderHref())},[]);
 return <p role="status">جارٍ فتح المصحف… <a href={publicReaderHref()}>فتح المصحف</a></p>;
}
