import {readFile} from "node:fs/promises"
let abonadoDni=8500000000000n
export function syntheticAbonado(){const dni=String(abonadoDni++);return {dni,correo:`abonado${dni}@example.test`}}

export function demoDirectory(){
 const name=process.env.WATER7_E2E_DATA_NAME
 if(!name||!/^security-e2e-[a-z0-9-]+$/.test(name))throw new Error("La prueba requiere la carpeta aislada de Playwright")
 return new URL(`../../Backend/.local/${name}/`,import.meta.url)
}
export async function demoPassword(){return (JSON.parse(await readFile(new URL("credentials.json",demoDirectory()),"utf8")) as {password:string}).password}
