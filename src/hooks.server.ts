import { start_mysql } from "$database/db"
import db from "$database/orm/dbInitialize";
import type { Handle } from "@sveltejs/kit";
import {redirect} from "@sveltejs/kit";

const unprotectedRoutes: string[]=[
    '/',
    '/manage'
];
export const handle:Handle = (async ({ event,resolve }):Promise<Response> => {
    const session = event.cookies.get('session');
    if ((!session || session == 'inactive') && !unprotectedRoutes.includes(event.url.pathname))
        throw redirect(303, '/manage');
    if(event.url.pathname=='/manage' && (session != 'inactive' && session)){
        throw redirect (303,'/')
    }
    return resolve(event)
})
start_mysql().then(async ()=>{
    console.log("MYSQL Connected")
    console.log("Initializing DB..");
    await db.initializeDB();
    const isFresh = !(await db.checkIfExists('user'));
    await db.initializeTables();
    if(isFresh){
        await db.seed();
        console.log("Tables created and seeded. :) you're good to go.")
    }else{
        await db.updateAdmin();
        console.log('admin updated');
    }
});


