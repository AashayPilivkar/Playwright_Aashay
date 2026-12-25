import{test,expect,Locator} from '@playwright/test';

test("Verify how to handle multiple elements", async({page}) =>{

    await page.goto("https://app.thetestingacademy.com/playwright/multiple_element_filter");

    const links = page.locator('a.list-group-item');
    const fg = links.filter({hasText : "Fotgotten Password"});
    console.log(await fg.getAttribute("href"));
    fg.click();
    await page.pause();

})

