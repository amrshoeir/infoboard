import { redirect } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { deleteSession } from "$lib/server/session";

// the layout's Logout button is a plain <form method="POST" action="/logout">
export const POST = (async ({ cookies }) => {
  const token = cookies.get('session');
  // delete the row first: even a stolen copy of this token stops working
  if (token) await deleteSession(token);
  cookies.delete('session', { path: '/' });
  throw redirect(303, '/manage');
}) satisfies RequestHandler;
