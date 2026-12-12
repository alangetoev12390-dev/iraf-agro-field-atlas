import { readFile } from "node:fs/promises";
import pg from "pg";
import * as oidc from "openid-client";
import { createRequire } from "node:module";
import { createLabPool,verifyLabPool } from "./pg-driver.mjs";
import { createHttpsLab } from "./https-server.mjs";
import { createKeycloakLabClient } from "./oidc.mjs";
const require=createRequire(import.meta.url);
const {createSqlDatabase}=require("./build/security/sql-pool.server.js");
const {createLabGateway}=require("./build/security/lab-gateway.server.js");
if(process.env.IRAF_LOCAL_LAB!=="yes")throw Error("Explicit local lab opt-in required");
const [key,cert]=await Promise.all([readFile(new URL("./tls/local.key",import.meta.url)),readFile(new URL("./tls/local.pem",import.meta.url))]);
const pool=createLabPool(pg.Pool,process.env.LAB_RUNTIME_DB_PASSWORD);
try{
  await verifyLabPool(pool);
  const provider=await createKeycloakLabClient(oidc);
  const server=createHttpsLab({key,cert,gateway:createLabGateway(createSqlDatabase(pool),provider)});
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(18443,"127.0.0.1",resolve);});
  console.log("Local lab: https://localhost:18443");
  let closing=false;
  const stop=()=>{if(closing)return;closing=true;server.close(async()=>{await pool.end();});};
  process.once("SIGINT",stop);process.once("SIGTERM",stop);
}catch(error){await pool.end();throw new Error("Local lab startup failed",{cause:undefined});}
