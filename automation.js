const { chromium } = require('playwright');

async function loginAndGetHomeworks(school, username, password) {
    let browser;
    try {
        console.log('🌐 Launching browser...');
        browser = await chromium.launch({
            headless: true,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-gpu'
            ]
        });

        const context = await browser.newContext();
        const page = await context.newPage();

        console.log('🌐 Loading Sparx Maths...');
        await page.goto('https://app.sparxmaths.uk/', { waitUntil: 'networkidle', timeout: 60000 });

        // Step 1 — School
        console.log('🏫 Entering school name...');
        await page.getByLabel(/School name/i).fill(school);
        await page.getByRole('button', { name: /Continue/i }).click();
        await page.waitForLoadState('networkidle');

        // Step 2 — Username & Password
        console.log('🔑 Logging in...');
        await page.getByLabel(/Username/i, { exact: false }).first().fill(username);
        await page.getByLabel(/Password/i, { exact: false }).first().fill(password);
        await page.getByRole('button', { name: /Log in/i }).click();
        
        // Wait for navigation or error
        await page.waitForLoadState('networkidle').catch(() => {});

        // Skip tour/intro if it appears
        const skip = page.getByRole('button', { name: /Skip|Close|Got it|Dismiss/i });
        if (await skip.isVisible({ timeout: 5000 }).catch(() => false)) {
            console.log('🚫 Skipping intro...');
            await skip.click();
            await page.waitForLoadState('networkidle');
        }

        // Go to Homework tab
        console.log('📚 Navigating to Homework...');
        await page.getByRole('link', { name: /Homework/i }).click();
        await page.waitForLoadState('networkidle');

        // Fetch homework list
        console.log('🔍 Fetching homework...');
        const items = await page.locator('[class*="Package_"]').filter({ hasText: /%/ }).all();
        const list = [];

        for (const item of items) {
            const text = await item.innerText();
            const dueMatch = text.match(/(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+\d+(?:st|nd|rd|th)?\s+\w+/i);
            const pctMatch = text.match(/(\d+)%/);
            if (dueMatch) {
                list.push({
                    due: `Homework due ${dueMatch[0]}`,
                    percent: pctMatch ? pctMatch[1] : '0'
                });
            }
        }

        if (!list.length) {
            console.warn('⚠️ No homework found — check login details or try again later.');
            return { list: [], runSolver: null };
        }

        console.log(`✅ Found ${list.length} homework(s)`);

        // Return the list and a solver function
        return {
            list,
            runSolver: async (index, updateDiscord) => {
                try {
                    const { solveSelectedHomework } = require('./solver.js');
                    await solveSelectedHomework(page, list[index], updateDiscord);
                } catch (err) {
                    console.error('❌ Error solving homework:', err);
                } finally {
                    await browser.close();
                }
            }
        };

    } catch (err) {
        console.error('❌ Critical error:', err);
        if (browser) await browser.close();
        throw err;
    }
}

module.exports = { loginAndGetHomeworks };
