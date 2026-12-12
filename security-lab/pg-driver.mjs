// Local lab only. Explicit coordinates; no inherited connection string.
export function createLabPool(Pool,password){
  if(typeof password!=="string"||password.length<24)throw Error("Missing strong local runtime password");
  const pool=new Pool({host:"127.0.0.1",port:15432,database:"iraf_lab",user:"iraf_lab_runtime",password,ssl:false,max:4,connectionTimeoutMillis:5000,idleTimeoutMillis:10000,statement_timeout:5000,lock_timeout:2000,idle_in_transaction_session_timeout:5000});
  pool.on("error",()=>console.error("Idle PostgreSQL connection failed"));
  return pool;
}
export async function verifyLabPool(pool){
  const {rows}=await pool.query("SELECT current_user AS username,current_database() AS db, (SELECT rolsuper OR rolcreaterole OR rolcreatedb FROM pg_roles WHERE rolname=current_user) AS elevated, has_schema_privilege(current_user,'iraf_auth','CREATE') OR has_schema_privilege(current_user,'iraf_work','CREATE') AS ddl");
  const row=rows[0];
  if(!row||row.username!=="iraf_lab_runtime"||row.db!=="iraf_lab"||row.elevated!==false||row.ddl!==false)throw Error("Unexpected database identity or privileges");
  await pool.query("SELECT digest FROM iraf_auth.sessions LIMIT 0");
  await pool.query("SELECT id FROM iraf_work.tasks LIMIT 0");
}
