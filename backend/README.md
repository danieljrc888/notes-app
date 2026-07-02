# Notes App — Backend

Django 5 + DRF API for the notes app. See `../docs/API_CONTRACT.md`.

Requires Python 3.13 and [uv](https://docs.astral.sh/uv/).

```sh
uv sync                                # install dependencies
uv run python manage.py migrate        # create the SQLite database
uv run python manage.py seed_demo      # demo user: demo@example.com / notes-demo-123
uv run python manage.py runserver 8000 # serve http://localhost:8000/api
uv run python manage.py test           # run the test suite
```

Auth is DRF token auth: `Authorization: Token <token>`. CORS allows
`http://localhost:3000`. Set `DJANGO_SECRET_KEY` to override the dev key.
