import { applyTheme, resolveTheme } from '../src/theme';
import settings from './ui-settings.json';

export function readUiTheme() {
  try { return resolveTheme(localStorage.getItem(settings.themeStorageKey)??undefined,settings.defaultThemeId).id; }
  catch { return settings.defaultThemeId; }
}

/** La apariencia tiene su propia preferencia: no reescribe intentos ni el perfil base. */
export function applyUiTheme(id:string) {
  const theme=applyTheme(id,settings.defaultThemeId);
  try { localStorage.setItem(settings.themeStorageKey,theme.id); return true; }
  catch { return false; }
}

const validFontSize=(value:number)=>Number.isSafeInteger(value)&&value>=settings.japaneseFont.min&&value<=settings.japaneseFont.max&&(value-settings.japaneseFont.min)%settings.japaneseFont.step===0;
export function readUiFontSize(){
  try{const stored=localStorage.getItem(settings.fontStorageKey);const value=stored===null?settings.japaneseFont.initial:Number(stored);return validFontSize(value)?value:settings.japaneseFont.initial;}
  catch{return settings.japaneseFont.initial;}
}
export function saveUiFontSize(value:number){
  if(!validFontSize(value))throw new RangeError('Tamaño del japonés fuera de su rango.');
  try{localStorage.setItem(settings.fontStorageKey,String(value));return true;}catch{return false;}
}
