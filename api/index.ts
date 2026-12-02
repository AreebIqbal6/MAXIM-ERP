import { handle } from 'hono/vercel';
import { erpApp } from '../src/server/app';

export default handle(erpApp);
