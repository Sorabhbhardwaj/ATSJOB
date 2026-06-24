import {Pool} from "pg";

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "jobportal",
  password: "mypassword",
  port: 5433,
});

export default pool;