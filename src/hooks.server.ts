import { start_mysql } from "$database/db"
import db from "$database/orm/dbInitialize";
import { validateSession } from "$lib/server/session";
import type { Handle } from "@sveltejs/kit";
import {redirect} from "@sveltejs/kit";

const unprotectedRoutes: string[]=[
    '/',
    '/manage'
];
export const handle:Handle = (async ({ event,resolve }):Promise<Response> => {
    // the cookie only holds a random token. Who the user is (and their role)
    // always comes from the database.
    const token = event.cookies.get('session');
    event.locals.user = token ? await validateSession(token) : null;
    // unknown, expired or deactivated session: drop the stale cookie
    if (token && !event.locals.user)
        event.cookies.delete('session', { path: '/' });

    if (!event.locals.user && !unprotectedRoutes.includes(event.url.pathname))
        throw redirect(303, '/manage');
    if (event.url.pathname == '/manage' && event.locals.user)
        throw redirect(303, '/');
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
