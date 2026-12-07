// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
import type { SessionUser } from '$lib/server/session';

declare global {
	namespace App {
		// interface Error {}
		// set by hooks.server.ts on every request. null = not logged in
		interface Locals {
			user: SessionUser | null;
		}
		// interface PageData{content:any, [key:string]:any}
		// interface Platform {}
	}
}

export {};
