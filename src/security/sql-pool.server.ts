// Pool adapter compatible with a reviewed node-postgres pool wrapper.
// Never pass the migration superuser credentials to this adapter.
import type { SqlClient, SqlDatabase } from "./postgres-auth.server";
type Connection = SqlClient & { release(error?: Error): void };
export interface ConnectionPool extends SqlClient { connect(): Promise<Connection> }
export function createSqlDatabase(pool:ConnectionPool):SqlDatabase{
  return {
    query: (sql,params)=>pool.query(sql,params),
    async transaction<T>(work:(tx:SqlClient)=>Promise<T>):Promise<T>{
      const client=await pool.connect();
      let bad:Error|undefined;
      let committing=false;
      try{
        await client.query("BEGIN",[]);
        const result=await work(client);
        committing=true;
        await client.query("COMMIT",[]);
        return result;
      }catch(error){
        // COMMIT failure can mean an unknown transaction outcome. Do not reuse or retry.
        if(committing)bad=new Error("Commit outcome unknown");
        try{await client.query("ROLLBACK",[]);}catch{bad=new Error("Rollback failed");}
        throw error;
      }finally{client.release(bad);}
    }
  };
}
