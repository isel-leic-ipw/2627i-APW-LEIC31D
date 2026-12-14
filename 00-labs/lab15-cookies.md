# Lab 15 - HTTP Cookies

In this lab, you will build a small Express application that remembers the
visual theme chosen by each user: **light**, **dark**, or **mix**. The server
stores nothing about users. The preference travels in **HTTP cookies**, and you
will write and read those cookies **directly through HTTP headers**.

The application starts as a page that always uses the default theme and grows,
step by step, into a page that remembers a preference, extends its lifetime on
each request, and lets the user forget it.

> ⚠️ **Rule for this lab: no cookie middleware.**
>
> The only middleware allowed is `express.urlencoded({ extended: false })`,
> which parses the HTML form bodies into `req.body`.
>
> Do **not** use `cookie-parser`, `req.cookies`, `res.cookie()` or
> `res.clearCookie()`.
>
> Read the `Cookie` request header from `req.headers.cookie`, and write the
> `Set-Cookie` response header with `res.setHeader()`.

<details>
<summary>📚 Recall: HTTP headers</summary>

An HTTP message has a start line, a list of headers, an empty line, and an
optional body:

```http
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Content-Length: 1234

<!DOCTYPE html>...
```

Headers are `Name: value` pairs that describe the message. In Express:

* `req.headers` is an object with the request headers. Node.js converts their
  names to **lowercase**, so the `Cookie` header is `req.headers.cookie`.
* `res.setHeader(name, value)` sets a response header before the body is sent.
  `value` can be an **array** to send the same header several times.

</details>

## 1. The Skeleton

### Exercise 1.1 - Create the project

Create a new directory:

```text
lab15-cookies/
```

Initialize the project and install Express and Handlebars:

```bash
npm init -y
npm install express express-handlebars
npm pkg set type=module scripts.start="node app.js"
```

Create a `views/` directory and, inside it, `views/home.hbs`. It is a
complete HTML document: this lab does not use layouts.

Bootstrap 5.3 reads the `data-bs-theme` attribute to choose light or dark
colors. The **mix** theme uses a light page with a dark heading, so the view
receives two values: `page` and `header`.

```handlebars
<!DOCTYPE html>
<html lang="en" data-bs-theme="{{page}}">
  <head>
    <meta charset="utf-8">
    <title>Theme preferences</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css"
          rel="stylesheet">
  </head>
  <body class="container py-4">
    <h1 class="p-3 bg-body-tertiary text-body" data-bs-theme="{{header}}">
      🍪 Theme: {{theme}}
    </h1>

    {{#if maxAge}}
      <p>
        Your preference is kept for <strong>{{maxAge}} s</strong>, until
        <strong>{{expiresAt}}</strong>. Make a new request before then, or it
        is removed.
      </p>
    {{else}}
      <p>No preference stored. Using the default theme.</p>
    {{/if}}

    <form method="post" action="/theme">
      <button class="btn btn-primary" name="theme" value="light">light</button>
      <button class="btn btn-primary" name="theme" value="dark">dark</button>
      <button class="btn btn-primary" name="theme" value="mix">mix</button>
    </form>
  </body>
</html>
```

The three buttons belong to one form that posts to `/theme`. Only the clicked
button is submitted, so the request body contains `theme=light`,
`theme=dark`, or `theme=mix`.

Create `app.js`:

```javascript
import express from 'express'
import { engine } from 'express-handlebars'

const PORT = 3000
const DEFAULT_THEME = 'light'
const THEMES = {
  light: { page: 'light', header: 'light' },
  dark: { page: 'dark', header: 'dark' },
  mix: { page: 'light', header: 'dark' }
}

const app = express()

app.engine('hbs', engine({ extname: '.hbs', defaultLayout: false }))
app.set('view engine', 'hbs')
app.set('views', './views')

app.use(express.urlencoded({ extended: false }))

function homeContext(theme, maxAge) {
  return {
    theme,
    page: THEMES[theme].page,
    header: THEMES[theme].header,
    maxAge,
    expiresAt: maxAge
      ? new Date(Date.now() + maxAge * 1000).toLocaleTimeString('en-GB')
      : null
  }
}

app.get('/', (req, res) => {
  console.log(req.method, req.url, 'Cookie:', req.headers.cookie)
  res.render('home', homeContext(DEFAULT_THEME))
})

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
})
```

`defaultLayout: false` renders `home.hbs` on its own, without a layout.
`homeContext()` prepares everything the view needs. You will not have to
change the view until Section 6.

Start the server and open `http://localhost:3000`:

```bash
npm start
```

### Exercise 1.2 - Inspect the headers in the browser

Open the browser's developer tools and select the **Network** tab. Enable
**Preserve log** (Chrome) or **Persist Logs** (Firefox), then reload the page.

Select the request to `localhost` and find the **Request Headers** and
**Response Headers** sections. Enable the **Raw** view to see the headers as
they were sent.

Click one of the theme buttons and observe the new request in the Network tab.

### Questions

1. Does the request to `/` contain a `Cookie` header? Does the response
   contain a `Set-Cookie` header?
2. Which response headers did Express add without you writing them?
3. What status code does the server return when you click a theme button? Why?
4. Look at the server console. What does `req.headers.cookie` print?

### Exercise 1.3 - Inspect the headers with `curl`

`curl -i` shows the response headers before the body:

```bash
curl -i http://localhost:3000/
```

Add `-v` to also see the request headers sent by `curl`:

```bash
curl -v http://localhost:3000/ -o /dev/null
```

> 💡 **Think about it:** HTTP is a **stateless** protocol. If the server keeps
> no information between requests and the request carries none, how could the
> server ever know which theme you prefer?

## 2. Set a Cookie

A server asks the browser to store a cookie by sending a `Set-Cookie` response
header:

```http
Set-Cookie: theme=dark; Path=/
```

* `theme=dark` is the cookie's **name** and **value**.
* `Path=/` is an **attribute**. It tells the browser to send the cookie with
  every request whose path starts with `/`.

From then on, the browser adds a `Cookie` header to matching requests:

```http
Cookie: theme=dark
```

The server never sees the attributes again. The browser only sends
`name=value` pairs.

### Exercise 2.1 - Store the chosen theme

**Ex. 2.1** - Add a route `POST /theme` to `app.js` that:

1. Reads the theme name from `req.body.theme`. In Express 5, `req.body` is
   `undefined` when the request has no form body, so use `req.body?.theme`.
2. If the name is not a key of `THEMES`, sets the status code to `400`, sets
   `Content-Type: text/plain`, and ends the response with an error message.
3. Otherwise, sets the header:

   ```javascript
   res.setHeader('Set-Cookie', `theme=${name}; Path=/`)
   ```

4. Redirects to `/` with the status code `303 See Other`:

   ```javascript
   res.redirect(303, '/')
   ```

Restart the server, choose the **dark** theme, and observe the Network tab.

> 💡 **Notice:** The page is still **light**. The server stores the cookie but
> does not read it yet.

### Questions

1. Which response carries `Set-Cookie`: the `POST` or the `GET`?
2. Which request is the first one to carry the `Cookie` header?
3. Did the server write any code to make the browser send `Cookie` back?
4. Open **Application → Cookies** (Chrome) or **Storage → Cookies** (Firefox).
   Which columns are shown for the `theme` cookie? What is its expiry?
5. Which status code and headers did `res.redirect(303, '/')` write? Why does
   the route redirect instead of rendering the page directly? Try pressing **F5** after a `POST` that renders
   a page instead of redirecting.
6. Select the `POST` request and open its **Payload** (Chrome) or **Request**
   (Firefox) tab. What is the request's `Content-Type`, and what does its body
   contain? Which part of that body does `express.urlencoded()` turn into
   `req.body`?
7. Send `curl -i -d theme=purple http://localhost:3000/theme`. What happens?
   And with `curl -i -X POST http://localhost:3000/theme`, which has no body?
   What would happen if you wrote `req.body.theme` instead of
   `req.body?.theme`?

## 3. Read the Cookie

The `Cookie` header packs every cookie into one string, separated by `; `:

```http
Cookie: theme=dark; visits=3
```

The server must split that string into name-value pairs. This is the work
`cookie-parser` usually does for you.

### Exercise 3.1 - Parse the `Cookie` header

**Ex. 3.1** - Implement:

```javascript
function parseCookies(header) {
  // your code
}
```

It must:

1. Return an empty object `{}` when `header` is `undefined`.
2. Split the header on `;`.
3. Split each pair at the **first** `=` only.
4. Trim spaces from the name and value.
5. Decode the value with `decodeURIComponent()`.

Test it with:

```javascript
console.log(parseCookies('theme=dark; visits=3; note=a%3Db'))
```

Expected output:

```js
{ theme: 'dark', visits: '3', note: 'a=b' }
```

### Exercise 3.2 - Render the stored theme

**Ex. 3.2** - Update `GET /`:

1. Parse `req.headers.cookie`.
2. If `cookies.theme` is a key of `THEMES`, render the page with that theme.
3. Otherwise, render it with `DEFAULT_THEME`.

Choose each theme and confirm that the page and its heading change. The
**mix** theme should show a dark heading on a light page.

### Questions

1. In developer tools, edit the cookie value to `purple` and reload. What
   happens? What would happen without the check against `THEMES`?
2. Send a request with a cookie that the browser never stored:

   ```bash
   curl -i -H "Cookie: theme=dark" http://localhost:3000/
   ```

   Which theme appears in `data-bs-theme`? Who controls the content of a
   cookie?
3. Restart the server and reload the page. Is the theme still remembered? Why?
4. Close **every** browser window and open the page again. Is the theme still
   remembered?

> 💡 **Notice:** A cookie without an expiry is a **session cookie**. The
> browser deletes it when the browsing session ends. Some browsers restore
> sessions at startup, which also restores session cookies.

## 4. Persistent Cookies with `Max-Age`

The `Max-Age` attribute gives a cookie a lifetime in seconds:

```http
Set-Cookie: theme=dark; Max-Age=20; Path=/
```

After 20 seconds the **browser** deletes the cookie and stops sending it. The
older `Expires` attribute does the same with an absolute date, which depends on
the client's clock being correct.

### Exercise 4.1 - Give the preference a lifetime

**Ex. 4.1** - Add constants to `app.js`:

```javascript
const BASE_AGE = 20 // seconds
```

Implement:

```javascript
function serializeCookie(name, value, maxAge) {
  // your code
}
```

It must return a `Set-Cookie` value with the encoded value
(`encodeURIComponent()`), `Max-Age`, and `Path=/`:

```javascript
serializeCookie('theme', 'dark', 20)
// 'theme=dark; Max-Age=20; Path=/'
```

Use it in `POST /theme` with `BASE_AGE`.

Choose a theme, look at the cookie's **Expires / Max-Age** column, and then
**wait more than 20 seconds without reloading**. Then reload.

### Questions

1. Which theme do you see after waiting? Which request headers did the browser
   send?
2. Who deleted the cookie: the server or the browser? Did the server receive
   any message when the cookie expired?
3. Does the browser send `Max-Age` back in the `Cookie` header? Can the server
   know how much life a received cookie still has?

## 5. Extend the Lifetime on Each Request

Now the preference should stay alive while the user keeps using the site. On
each request to `/`, the server will send the cookie **again** with a slightly
**larger** `Max-Age`:

```text
POST /theme      → Max-Age=20
GET /            → Max-Age=25
GET /            → Max-Age=30
GET /            → Max-Age=35
        ...
(no request for 35 s) → cookie removed by the browser
```

To grow the lifetime, the server must know how many requests were made with
this preference. It keeps that number in a second cookie, `visits`.

### Exercise 5.1 - Send two cookies

**Ex. 5.1** - In `POST /theme`, send two cookies at once:

```javascript
res.setHeader('Set-Cookie', [
  serializeCookie('theme', name, BASE_AGE),
  serializeCookie('visits', 0, BASE_AGE)
])
```

Observe the response headers of the `POST`.

### Questions

1. How many `Set-Cookie` lines does the response contain?
2. Other headers can combine several values with commas, as in
   `Accept: text/html, application/json`. Why would that be dangerous for
   `Set-Cookie`? Hint: write an `Expires` date.
3. How many `Cookie` headers does the next request contain?

### Exercise 5.2 - Increase `Max-Age` on each request

**Ex. 5.2** - Add a second constant:

```javascript
const STEP = 5 // seconds added on each request
```

Update `GET /` so that, when a valid theme cookie exists, it:

1. Computes `visits` as the received `visits` value plus one (treat a missing or
   invalid value as `0`).
2. Computes `maxAge = BASE_AGE + STEP * visits`.
3. Sends **both** cookies again with the new `maxAge`.
4. Renders the page with `homeContext(theme, maxAge)`.

When no valid theme cookie exists, it renders the default theme without
sending any cookie.

The page now shows how many seconds the preference has left and the time it
expires. Reload several times and watch `Max-Age` grow in the response headers
and in the cookie table. Then wait until the displayed time has passed and
reload.

### Questions

1. After the `POST` and three reloads, what is the `Max-Age`?
2. Why must the server send the **complete** cookie again to change only its
   lifetime?
3. What happens if the server refreshes `theme` but forgets to refresh
   `visits`?
4. Does a request for `/favicon.ico` carry the cookies? Does it extend their
   lifetime? Why?
5. A user edits the `visits` cookie to `100000`. What happens? What does this
   tell you about storing values such as permissions, prices, or user IDs in
   plain cookies?

## 6. Delete the Cookie

HTTP has no "delete cookie" header. To delete a cookie, the server sends it
again with an expiry in the past, or with `Max-Age=0`:

```http
Set-Cookie: theme=; Max-Age=0; Path=/
```

The browser identifies a cookie by its **name**, **domain**, and **path**.
The deleting cookie must match all three.

### Exercise 6.1 - Forget the preference

**Ex. 6.1** - Add this form to `home.hbs`, after the theme form:

```handlebars
<form method="post" action="/reset">
  <button class="btn btn-danger mt-3">Forget my preference</button>
</form>
```

Implement `POST /reset` so that it deletes both cookies and redirects to `/`
with `res.redirect(303, '/')`.

Click the button and observe the response headers and the cookie table.

### Questions

1. Change the deleting cookie to `theme=; Max-Age=0; Path=/other`. Is the
   `theme` cookie deleted? Why?
2. Why does deleting use `POST` instead of a link to `GET /reset`? Think about
   browsers that prefetch links.
3. Could the server "forget" the preference without sending any header, for
   example by ignoring the cookie? What is the difference for the user?

## 7. Protecting Cookies: `HttpOnly` and `SameSite`

### Exercise 7.1 - Read cookies from JavaScript

With a theme selected, open the **Console** in developer tools and run:

```javascript
document.cookie
```

**Ex. 7.1** - Add `HttpOnly` and `SameSite=Lax` to the value returned by
`serializeCookie()`:

```text
theme=dark; Max-Age=25; Path=/; HttpOnly; SameSite=Lax
```

Choose the theme again and run `document.cookie` once more.

### Questions

1. What did `document.cookie` show before and after `HttpOnly`?
2. Does `HttpOnly` change what the browser sends to the server?
3. An attacker injects a script into a page of your site. Why does `HttpOnly`
   matter for a session identifier cookie?
4. Look up `SameSite=Lax` on
   [MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie).
   Is the cookie sent when another site submits a `POST` form to
   `http://localhost:3000/theme`?

## Summary of Headers Used

```http
GET / HTTP/1.1
Cookie: theme=dark; visits=2
```

```http
HTTP/1.1 200 OK
Set-Cookie: theme=dark; Max-Age=35; Path=/; HttpOnly; SameSite=Lax
Set-Cookie: visits=3; Max-Age=35; Path=/; HttpOnly; SameSite=Lax
```

```http
HTTP/1.1 303 See Other
Set-Cookie: theme=; Max-Age=0; Path=/
Set-Cookie: visits=; Max-Age=0; Path=/
Location: /
```

## What You Should Understand After This Lab

By the end of this lab, you should be able to explain:

- how cookies add state to a stateless protocol
- the roles of the `Set-Cookie` response header and the `Cookie` request header
- why the server only receives `name=value` pairs and never the attributes
- the difference between a session cookie and a persistent cookie
- how `Max-Age` and `Expires` work, and who removes an expired cookie
- how to extend a cookie's lifetime by sending it again
- how to delete a cookie, and why its path must match
- why cookie values are untrusted input
- what `HttpOnly` and `SameSite` protect against
