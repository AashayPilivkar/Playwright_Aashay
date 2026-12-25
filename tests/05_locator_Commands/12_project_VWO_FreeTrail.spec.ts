import {test, expect, Locator} from '@playwright/test';

test('Verify the error message in the Wingify', async({page}) =>{

    await page.goto("https://wingify.com/free-trial",{
        referer : "https://google.com",
        waitUntil : 'load',

    });


    let inputBox:Locator = page.locator("//input[@id='free-trial-step1-email']");
    await inputBox.fill("abc");

    let checkBox1:Locator = page.locator("//input[@id='free-trial-step1-gdpr-consent-checkboxcu-marketing-consent-checkbox']");
    await checkBox1.click();

    let checkBox2:Locator = page.locator("//input[@data-qa='free-trial-step1-gdpr-consent-checkboxgdpr-consent-checkbox']");
    await checkBox2.click();

    let userSubmit:Locator = page.locator("//button[@data-qa='page-su-submit']");
    await userSubmit.first().click();

    let errorElement:Locator = page.locator("//div[contains(@class,'invalid-reason')]").first();

console.log(await errorElement.innerText());
    await expect(errorElement).toContainText("The email address you entered is incorrect.");
    console.log(await errorElement.innerText());

} );
