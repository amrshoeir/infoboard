import db from "$database/orm/Operations"
import { createSession, SESSION_DAYS } from "$lib/server/session";
import { dev } from "$app/environment";
import type {Actions} from "@sveltejs/kit";
import {error, redirect} from "@sveltejs/kit";


export const actions = {
    login: async ({request,cookies}) =>{
        const data = await request.formData()
        const email = data.get("email") as string;
        const password = data.get("password") as string;
        // checks if empty
        if(email&&password) {
            if(await db.verifyPassword(email, password)) {
                const role = await db.checkRole(email) as string;
                if(role!="admin" && role!="content_creator"){
                    throw error(403,{message:"Denied Access"})
                }
                const id = await db.getIdByKey('user',"email",email)
                const token = await createSession(id);
                cookies.set("session", token, {
                    path: '/',                           // sent on every page, not just /manage
                    httpOnly: true,                      // page JavaScript can't read it (XSS)
                    sameSite: 'lax',                     // not sent on cross-site POSTs (CSRF)
                    secure: !dev,                        // HTTPS-only in production
                    maxAge: 60 * 60 * 24 * SESSION_DAYS  // seconds, same lifetime as the DB row
                })
                throw redirect(303, role=="admin" ? '/manage/user' : '/manage/content')
            }else {
                console.log("verification went wrong ig")
            }
        }else {
            console.log("provide email or password")
        }
    }
}satisfies Actions;
