const { chromium } = require('playwright');
const { solveHomework } = require('./solver');

// Configuration
const SCHOOL = 'Your School Name'; // Replace with actual school name
const USERNAME = 'your_username';   // Replace with actual username
const PASSWORD = 'your_password';   // Replace with actual password

async function runBot() {
    let browser;
    try {
        console.log('🚀 Starting JordanAI Homework Bot...');
        
        // Launch Browser in VISIBLE mode (headless: false)
        browser = await chromium.launch({
            headless: false, // <-- This makes the browser window visible
            slowMo: 500,     // Optional: Slow down actions by 500ms so you can see what's happening
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });

        const context = await browser.newContext();
        const page = await context.newPage();

        // Step 1: Login
        console.log('🌐 Logging into Sparx Maths...');
        await page.goto('https://app.sparxmaths.uk/', { waitUntil: 'networkidle' });
        
        // Fill School
        await page.getByLabel(/School name/i).fill(SCHOOL);
        await page.getByRole('button', { name: /Continue/i }).click();
        await page.waitForLoadState('networkidle');

        // Fill Credentials
        await page.getByLabel(/Username/i, { exact: false }).first().fill(USERNAME);
        await page.getByLabel(/Password/i, { exact: false }).first().fill(PASSWORD);
        await page.getByRole('button', { name: /Log in/i }).click();
        await page.waitForLoadState('networkidle');

        // Skip Intro if present
        const skipBtn = page.getByRole('button', { name: /Skip|Close|Got it/i });
        if (await skipBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
            await skipBtn.click();
            await page.waitForLoadState('networkidle');
        }

        // Navigate to Homework
        console.log('📚 Navigating to Homework tab...');
        await page.getByRole('link', { name: /Homework/i }).click();
        await page.waitForLoadState('networkidle');

        // Step 2: Fetch Homework
        console.log('🔍 Fetching homework tasks...');
        const homeworkItems = await page.locator('[class*="Package_"]').filter({ hasText: /%/ }).all();
        
        if (!homeworkItems.length) {
            console.log('⚠️ No homework found.');
            await browser.close();
            return;
        }

        console.log(`✅ Found ${homeworkItems.length} homework(s). Solving...`);

        // Step 3: Solve Each Homework Item
        for (let i = 0; i < homeworkItems.length; i++) {
            const item = homeworkItems[i];
            const text = await item.innerText();
            
            // Extract the question text (adjust selector as needed)
            const questionText = text.replace(/\d+%\s*/, '').trim(); 
            
            console.log(`\n📝 Solving Question ${i + 1}: ${questionText.substring(0, 50)}...`);

            // Get AI Solution
            const solution = await solveHomework(questionText);
            console.log(`💡 Solution: ${solution}`);

            // Optional: Auto-fill the answer if Sparx allows it via automation
            // This depends heavily on Sparx's UI changes. Here we just log it.
            
            // Wait before next item to avoid rate limits
            if (i < homeworkItems.length - 1) {
                await page.waitForTimeout(2000);
            }
        }

        console.log('\n✅ All homework solved!');

    } catch (err) {
        console.error('❌ Error:', err);
    } finally {
        if (browser) await browser.close();
    }
}

runBot();
