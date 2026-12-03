# Precious Mobile Gallery

A full stack e-commerce web app for a mobile and electronics shop, built with Django (JSON APIs), SQLite and a vanilla JavaScript frontend.

## Features
- User registration, login and logout
- Product listing with category filter, search and sorting
- Product detail page with specs
- Shopping cart (saved in local storage) and checkout
- "My orders" page for logged in users
- Stock checks while placing an order
- Django admin panel to manage products, prices, stock and orders

## Tech Stack
- **Backend:** Python, Django
- **Frontend:** HTML, CSS, JavaScript
- **Database:** SQLite (Category, Product, Order, OrderItem)
- **Tools:** Git, GitHub, VS Code

## Folder Structure
```
precious_mobile/
├── backend/          # Django project
│   ├── config/       # settings, urls
│   └── shop/         # models, views, admin, seed data
├── frontend/         # index.html, login.html, css, js, images
├── requirements.txt
├── run.bat           # one click run on Windows
└── run.sh            # one click run on Mac / Linux
```

## How to Run
1. Install Python 3.10 or newer (tick "Add Python to PATH" while installing).
2. Clone the repo and open the folder in VS Code:
   ```bash
   git clone https://github.com/choudharykuldeep602/precious_mobile.git
   ```
3. Open the terminal and run:
   - Windows: `run.bat`
   - Mac / Linux: `./run.sh`

   The script creates a virtual environment, installs Django, creates the database, adds sample products and starts the server.
4. Open `http://127.0.0.1:8000` in the browser.

Always open the site from `http://127.0.0.1:8000`, because login cookies do not work from VS Code Live Server.

## Admin Panel
Open `http://127.0.0.1:8000/admin/` and log in with the admin account created during setup.

## API Endpoints
| Method | URL | Purpose |
|--------|-----|---------|
| GET | /api/shop/ | shop details |
| GET | /api/auth/me/ | who is logged in |
| POST | /api/auth/register/ | create an account |
| POST | /api/auth/login/ | log in |
| POST | /api/auth/logout/ | log out |
| GET | /api/orders/mine/ | orders of the logged in user |
| GET | /api/categories/ | all categories |
| GET | /api/products/?category=&q=&sort= | list, search and sort products |
| GET | /api/products/&lt;id&gt;/ | one product with specs |
| POST | /api/orders/ | place an order |

## Author
**Kuldeep Choudhary**
GitHub: [@choudharykuldeep602](https://github.com/choudharykuldeep602)
