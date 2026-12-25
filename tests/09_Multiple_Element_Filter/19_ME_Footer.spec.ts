import{test,expect,Locator} from '@playwright/test';

test('Basic verify now to handle multiple elemetns', async({page})=>{
    await page.goto("https://app.thetestingacademy.com/playwright/multiple_element_filter");

    await page.waitForTimeout(3000);
    const footerLinks:Locator[] = await page.locator('footer a').all();
    console.log(footerLinks.length);

    for(const link of footerLinks){
        const href = await link.getAttribute("href");
        console.log("Footer URL:", href ? new URL(href, page.url()).href : "No href");
    }
});