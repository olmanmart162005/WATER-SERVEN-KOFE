import {readFile} from "node:fs/promises"
let abonadoDni=8500000000000n
export function syntheticAbonado(){const dni=String(abonadoDni++);return {dni,correo:`abonado${dni}@example.test`}}

export function demoDirectory(){
 const name=process.env.WATER7_E2E_DATA_NAME
 if(!name||!/^security-e2e-[a-z0-9-]+$/.test(name))throw new Error("La prueba requiere la carpeta aislada de Playwright")
 return new URL(`../../Backend/.local/${name}/`,import.meta.url)
}
export async function demoPassword(){return (JSON.parse(await readFile(new URL("credentials.json",demoDirectory()),"utf8")) as {password:string}).password}
/** Avisos de la aplicación (librería sileo): fichas con data-sileo-toast, sin rol ARIA propio. */
export const aviso=(page:import("@playwright/test").Page,texto:string|RegExp)=>page.locator('[data-sileo-toast]').filter({hasText:texto})
/** Navega por el menú lateral: abre el grupo si está cerrado y entra al enlace (los módulos con varias pantallas son grupos desplegables). */
export async function irA(page:import("@playwright/test").Page,grupo:string|null,enlace:string){
 if(grupo){const boton=page.getByRole("button",{name:grupo,exact:true});if((await boton.getAttribute("aria-expanded"))==="false")await boton.click()}
 await page.getByRole("link",{name:enlace,exact:true}).click()
}

/** Administración general (solo superadmin): se entra por el selector de juntas y de ahí a la pantalla elegida. */
export async function irAAdministracion(page:import("@playwright/test").Page,enlace:string){
 await page.getByRole("button",{name:"Cambiar de junta",exact:true}).click()
 await page.getByRole("menuitem",{name:"Administración general",exact:true}).click()
 await page.getByRole("link",{name:enlace,exact:true}).click()
}
