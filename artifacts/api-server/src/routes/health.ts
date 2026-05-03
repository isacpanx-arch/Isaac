import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";
import { Readable } from "stream";

const router: IRouter = Router();

router.get("/healthz", (_req, res) => {
  const data = HealthCheckResponse.parse({ status: "ok" });
  res.json(data);
});

router.get("/download/site", (_req, res) => {
  const files = [
    {
      path: "index.html",
      content: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1" />
    <meta name="theme-color" content="#0f172a" />
    <meta name="description" content="Is@c.Wallz Online - Best deals on electronic gadgets, fashion, and accessories. Shop now and save!" />
    <title>Is@c.Wallz Online - Your One-Stop Shop</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`,
    },
    { path: "robots.txt", content: "User-agent: *\nAllow: /\nSitemap: /sitemap.xml\n" },
    {
      path: "sitemap.xml",
      content: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>/</loc></url>
  <url><loc>/shop</loc></url>
  <url><loc>/auth</loc></url>
</urlset>`,
    },
  ];
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Content-Disposition", 'attachment; filename="site-export.json"');
  Readable.from(JSON.stringify(files, null, 2)).pipe(res);
});

export default router;
