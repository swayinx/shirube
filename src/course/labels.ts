import type {Modality,ObjectiveDimension,ReviewStatus} from './catalog';

export const modalityLabels:Record<Modality,string>={reading:'Lectura',listening:'Escucha',keyboard:'Entrada por teclado',handwriting:'Escritura manual','written-production':'Producción escrita',speaking:'Habla'};
export const dimensionLabels:Record<ObjectiveDimension,string>={'kana-decoding':'Lectura de kana','lexical-meaning-retrieval':'Significado','written-form-production':'Forma por teclado','kana-structure-retrieval':'Estructura de kana','written-structure-retrieval':'Construcción escrita','listening-comprehension':'Comprensión auditiva','inferential-comprehension':'Comprensión inferencial','register-production':'Producción de registro','orthographic-understanding':'Convenciones de escritura'};
export const levelLabel=(level:string)=>level==='F'?'Fundamentos':level==='T'?'Temas transversales':level;
export const unitReviewLabels:Record<ReviewStatus,string>={draft:'Borrador'};
