# Acadiana first-time home buyer guide

Public site: https://noah966.github.io/acadiana-homebuyer-guide/

A static first-time buyer guide for Lafayette and Acadiana, published by Noah Norris, REALTOR, Keaty Real Estate, Lafayette, Louisiana (license 995715696).

This repository is static HTML, CSS and JavaScript only. There is no build step. GitHub Actions deploys the site to GitHub Pages from the `main` branch (Settings → Pages → Source: GitHub Actions).

Do not put tokens, API keys or other secrets in this repository. The inquiry form reads a single public constant, `formEndpoint`, from `assets/config.js`. Until that constant is set to the Cloudflare Worker URL, the form does not send submissions.
