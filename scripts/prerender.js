
import puppeteer from 'puppeteer';
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE_URL = 'http://127.0.0.1:4173';

const routes = [
    {
        url: '/locations/uttarakhand/haridwar',
        output: 'locations/uttarakhand/haridwar/index.html',
        expectedTitle: 'Book Pooja in Haridwar',
        expectedHeading: 'Book Pooja in Haridwar',
    },
];

async function prerender() {
    const executablePath = await puppeteer.executablePath();

const browser = await puppeteer.launch({
  headless: true,
  executablePath,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
  ],
  dumpio: true,
  timeout: 60000,
});

    try {
        for (const route of routes) {
            const page = await browser.newPage();

            console.log(`Prerendering: ${route.url}`);

            await page.goto(`${BASE_URL}${route.url}`, {
                waitUntil: 'networkidle2',
                timeout: 60000,
            });

            await page.waitForFunction(
                ({ expectedTitle, expectedHeading }) => {
                    const title = document.title;
                    const heading = document.querySelector('h1')?.innerText ?? '';

                    return (
                        title.includes(expectedTitle) &&
                        heading.includes(expectedHeading) &&
                        document.querySelector('link[rel="canonical"]') &&
                        document.querySelector('meta[name="description"]')
                    );
                },
                { timeout: 60000 },
                {
                    expectedTitle: route.expectedTitle,
                    expectedHeading: route.expectedHeading,
                }
            );

            const html = await page.evaluate(() => {
                return '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
            });

            const outputPath = path.join(
                process.cwd(),
                'dist',
                route.output
            );

            await fs.mkdir(path.dirname(outputPath), {
                recursive: true,
            });

            await fs.writeFile(outputPath, html, 'utf8');

            console.log(`Saved: ${outputPath}`);

            await page.close();
        }

        console.log('Prerendering completed successfully.');
    } finally {
        await browser.close();
    }
}

prerender().catch((error) => {
    console.error('Prerendering failed:', error);
    process.exit(1);
});
