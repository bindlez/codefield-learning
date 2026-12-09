export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/' || url.pathname === '') {
      return Response.redirect(new URL('/app/', url).toString(), 302);
    }
    return env.ASSETS.fetch(request);
  }
};
