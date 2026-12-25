import{test,expect,Locator} from '@playwright/test';

test('Verify app.testing academy login page', async({page})=>{

   await page.goto("https://app.thetestingacademy.com/playwright/multiple_element_filter");


    let userName:Locator = page.locator("#email");
    await userName.fill("test@example.com");

    let userPWD:Locator = page.locator("#password");
    await userPWD.fill("ABED123");;

    let checkBox:Locator = page.locator("//input[@type='checkbox']");
    await checkBox.check();

    let userSubmit:Locator = page.locator("//button[@data-testid='login-button']");
    await userSubmit.click();

});