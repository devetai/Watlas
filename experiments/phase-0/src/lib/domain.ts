export function domainLabel(domain:string):string {
 return ({ai:"AI",development:"DEVELOPMENT","content-creation":"CONTENT CREATION"} as Record<string,string>)[domain]??domain;
}
