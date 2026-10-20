import contract from './theme-contract.json';

export type Theme = {id:string;name:string;scheme:'light'|'dark';colors:Record<string,string>};
export const themes = Object.values(import.meta.glob<Theme>('./themes/*.json',{eager:true,import:'default'}));
export const defaultThemeId = contract.defaultThemeId;

export function resolveTheme(id?:string, fallback=defaultThemeId):Theme {
  const theme=themes.find(candidate=>candidate.id===id)??themes.find(candidate=>candidate.id===fallback);
  if(!theme)throw new Error(`No está instalado el tema de respaldo: ${fallback}`);
  return theme;
}

/** Único punto que instala la paleta; los adaptadores solo crean alias semánticos. */
export function applyTheme(id?:string, fallback=defaultThemeId) {
  const theme=resolveTheme(id,fallback),root=document.documentElement;
  for(const [key,value] of Object.entries(theme.colors)) {
    root.style.setProperty(`--${key}`,value);
    root.style.setProperty(`--${key}-rgb`,[value.slice(1,3),value.slice(3,5),value.slice(5,7)].map(channel=>parseInt(channel,16)).join(','));
  }
  root.dataset.theme=theme.id;
  root.dataset.bsTheme=theme.scheme;
  root.style.colorScheme=theme.scheme;
  return theme;
}
