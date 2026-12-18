# Server

    src/config       settings and database pool
    src/models       database queries (one file per table)
    src/controllers  request handling, one file per feature
    src/services     Google, encryption, tokens, SMS parser
    src/middleware   auth, error handling
    src/views        HTML pages the server returns
    src/routes       URL map

Add a feature: model (if it needs data) + controller + one line in `routes/index.js`.
Run: `pnpm install`, copy `.env.example` to `.env`, `pnpm start`. Test the parser: `pnpm test`.
