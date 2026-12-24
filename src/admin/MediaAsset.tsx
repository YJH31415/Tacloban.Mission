import {useEffect,useState} from 'react';
import {resolveMedia} from './media';
type Props={src:string;kind:'image'|'audio';alt?:string;className?:string;controls?:boolean};
export default function MediaAsset({src,kind,alt='',className,controls=true}:Props){const [url,setUrl]=useState('');useEffect(()=>{let live=true;let objectUrl='';resolveMedia(src).then(v=>{if(!live)return;objectUrl=v.startsWith('blob:')?v:'';setUrl(v)}).catch(()=>setUrl(''));return()=>{live=false;if(objectUrl)URL.revokeObjectURL(objectUrl)}},[src]);if(!url)return null;return kind==='image'?<img src={url} alt={alt} className={className}/>:<audio src={url} controls={controls} preload="none" className={className}/> }
