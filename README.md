# Met Museum

A simple Metropolitan Museum demo built with a local Node.js backend and a static frontend.

## Run

```bash
npm start
```

Then open:

```text
http://127.0.0.1:8080/
```

If port 8080 is already in use, run it on another port:

```bash
PORT=9090 npm start
```

## Features

- Collection category highlights
- Backend proxy for the Met Museum Collection API
- In-memory visit reservations

## Note

GitHub Pages can host static files, but it cannot run the `server.js` backend in this project. To use the search and reservation APIs, run the Node.js server locally or deploy it to a Node-compatible hosting platform.
