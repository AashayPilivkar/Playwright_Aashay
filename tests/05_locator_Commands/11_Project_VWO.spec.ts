// Task 1- https://app.wingify.com, enter username,password, click submit.
// Capture the error message and verify.


import {test, expect, Locator} from '@playwright/test';

test('Verify the error message in the Wingyfy', async({page}) =>{

 await page.goto("https://app.wingify.com/#/login");

 let userInput:Locator = page.locator("#login-username");
 await userInput.fill("abc@gmail.com");

 let userPasswrord:Locator = page.locator("#login-password");
 await userPasswrord.fill("abc123");

 let userSubmit:Locator = page.locator("#js-login-btn");
 await userSubmit.click();

 await page.waitForTimeout(4000);

 let errorElement:Locator = page.locator("#js-notification-box-msg");
 //Assertion 
 console.log("Erro Message is: "+await errorElement.innerText());
 await expect(errorElement).toContainText("Your email, password, IP address or location did not match");

// await page.pause();


});