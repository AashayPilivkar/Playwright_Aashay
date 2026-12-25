import{test, expect, Locator} from '@playwright/test';

test("Verify Wingify elogin erro message", async({page})=>{

    await page.goto("https://app.wingify.com/#/login");

    let userName = page.getByRole('textbox', {name:'Email address'});
    await userName.fill("abc@example.com");

    let userPWD = page.getByRole('textbox',{name:'Password'});
    await userPWD.fill("abvcd123");

    let userSubmit = page.getByRole('button', {name:'Sign in', exact:true});
    await userSubmit.click();

    await page.pause();
});