import {Home,Info,ClipboardList,Plane,MapPin,CalendarDays,Backpack,Languages,MessageCircleQuestion,Images,Music2,Phone,Settings,CloudSun} from 'lucide-react';
import type {PageKey} from '../i18n';
export type Page=PageKey;
export const validPages:Page[]=['home','details','apply','flight','about','schedule','packing','language','qa','gallery','music','emergency','weather','notices','settings','admin'];
export const menus:[Page,any][]=[['emergency',Phone],['home',Home],['weather',CloudSun],['details',Info],['apply',ClipboardList],['flight',Plane],['about',MapPin],['schedule',CalendarDays],['packing',Backpack],['language',Languages],['qa',MessageCircleQuestion],['gallery',Images],['music',Music2],['admin',Settings]];
