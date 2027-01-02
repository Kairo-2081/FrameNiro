# Niro Labs reports

One service for every Niro Labs product. **Report a problem** in an app or on a website sends here, and this files the report as an issue in one private repository, labelled with the product's name. It runs as one Netlify function.

Apps and websites can't talk to GitHub themselves: they would have to carry a key, and anyone could take the key out.

## Connect another website or app

1. Add a line to [`products.mjs`](./products.mjs) with its id, name and web address, then deploy.
2. Have its form send this:

```js
await fetch("https://niro-reports.netlify.app/report", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ product: "shopniro", text, contact, from: "website" }),
});
```

It answers `{ "ok": true, "number": 12 }`. A website can only report on its own product, and an address that isn't listed is turned away. [`site/report.html`](../site/report.html) is a complete form to copy from.

## Settings in Netlify

| Setting | What it holds |
| --- | --- |
| `REPORTS_REPO` | The private repository for reports, such as `Kairo-2081/Niro-Reports` |
| `GITHUB_TOKEN` | A fine-grained token for that one repository, with **Issues: Read and write** and nothing else |

The project's base directory is `server`. Each address can send five reports in three minutes. When the token expires, reports from every product stop arriving until it's replaced.
