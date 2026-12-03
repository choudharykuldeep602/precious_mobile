# Precious Mobile Gallery

Mobiles and all types of electronic instruments, an online shop built with Django, SQL (SQLite), HTML, CSS and JavaScript.

**Owner:** Piyush Kharwar  
**Address:** 150/1 Aanand Nagar, Chitwad Road, Indore (M.P.) 452001  
**Phone:** 7509937602  
**Instagram:** @preciousmobilegallery  
(Edit these in `backend/config/settings.py` under `SHOP`.)

## Folder structure

```
PreciousMobileGallery/
├── backend/            Django project (API, database models, admin panel)
│   ├── config/         settings, urls
│   └── shop/           models, views, admin, seed data
├── frontend/           index.html, css/style.css, js/app.js
├── requirements.txt
├── run.bat             one click run on Windows
└── run.sh              one click run on Mac or Linux
```

## Run in VS Code

1. Install Python 3.10 or newer (tick "Add Python to PATH" while installing).
2. In VS Code: File > Open Folder > select `PreciousMobileGallery`.
3. Open the terminal (Ctrl + `) and run:
   - Windows: `run.bat`
   - Mac or Linux: `./run.sh`
4. Open http://127.0.0.1:8000 in the browser.

The script creates a virtual environment, installs Django, creates the database, adds sample products and starts the server.

Later runs: press F5 in VS Code (config is in `.vscode/launch.json`), or run `cd backend` then `python manage.py runserver`.

## Login

Open http://127.0.0.1:8000/login.html (or click "Log in" in the top bar). Create an account with name, email and password. Checkout needs a logged in user, and the cart is kept while you log in. "My orders" shows your past orders.
Always open the site at http://127.0.0.1:8000, because login cookies do not work from VS Code Live Server.

## Admin panel

http://127.0.0.1:8000/admin/ with username `admin` and password `admin123`.
Add products, change prices and stock, and see customer orders here. Change this password before showing the project publicly.

## API

| Method | URL | Purpose |
|--------|-----|---------|
| GET | /api/shop/ | shop and owner details |
| GET | /api/auth/me/ | who is logged in |
| POST | /api/auth/register/ | create an account |
| POST | /api/auth/login/ | log in |
| POST | /api/auth/logout/ | log out |
| GET | /api/orders/mine/ | orders of the logged in user |
| GET | /api/categories/ | all categories |
| GET | /api/products/?category=&q=&sort= | list, search and sort products |
| GET | /api/products/<id>/ | one product with specs |
| POST | /api/orders/ | place an order |

## Resume points

- Built a full stack e-commerce web app with Django REST style JSON APIs and a vanilla JavaScript frontend.
- Designed the relational database (Category, Product, Order, OrderItem) with stock checks inside database transactions.
- Implemented search, category filter, sorting, cart with local storage, and checkout validation.
