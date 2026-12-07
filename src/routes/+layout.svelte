<script lang="ts">
  import { page } from "$app/stores";
  import '@picocss/pico';
  import '../app.css';
  export let data;
  $: session = data.role;
  $: route = $page.url.pathname as string;
  $: userState=data.user? 'Content Panel':'';
    const format= (route)=>{
      let routeName = route.split('/') || '/';
      switch(routeName[routeName.length-1]){
        case 'content': return 'Content Panel'
        case 'user': return 'User Panel'
        case 'manage': return 'Login page'
        default: return 'InfoBoard'
    }

  }
</script>
<header>
  <nav class="nav">
    <ul>
      <li class="nav-elements">
        <a class="contrast routes" href="/">Homepage</a>
      </li>
      {#if userState}
        <li class="nav-elements">
          <a class="routes" href="/manage/content">{userState}</a>
        </li>
      {/if}
      {#if session}
        <li class="nav-elements">
          {#if session==='admin'}
            <a class="routes" href="/manage/user">User Panel</a>
          {/if}
        </li>
      {/if}
    </ul>
    <ul>
      {#if data.user}
        <li>
          Logged in: {data.user}
        </li>
        <li>
          <!-- plain form POST: works without JavaScript, and the full page load
               afterwards refreshes everything that depended on the old session -->
          <form method="POST" action="/logout" class="logout">
            <button type="submit">Logout</button>
          </form>
        </li>
      {:else}
        <li>
          <a role="button" href="/manage">Login</a>
        </li>
      {/if}
    </ul>
  </nav>
  <h4>
    {format(route)}
  </h4>
</header>
<main class="container">
  <slot/>
</main>
<style>
    .nav-elements{
      cursor:pointer;
      border-bottom:solid 1px rgba(0, 217, 255, 0.34);
    }
    .routes:hover{
        color: rgba(0, 172, 193, 0.25);
    }
    .nav{
        display:flex;
        height:2rem;
        padding:2rem;
        margin:0.5rem;
    }
    .logout{
        margin:0;
    }
    .logout button{
        margin:0;
        width:auto;
    }
    h4{
        margin:1rem;
        border-bottom:solid 1px rgba(221, 221, 221, 0.18);
    }
</style>