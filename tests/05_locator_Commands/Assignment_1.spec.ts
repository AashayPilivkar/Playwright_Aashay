import{test, expect, Locator} from '@playwright/test';

test('Assignment 1', async({page})=>{

    await page.goto("https://katalon-demo-cura.herokuapp.com/");

    let userClick:Locator =page.locator("//a[@id='btn-make-appointment']");
    await userClick.click();

    let userName:Locator = page.locator("//input[@id='txt-username']");
    await userName.fill("John Doe");

    let userPWD:Locator = page.locator("//input[@id='txt-password']");
    await userPWD.fill("ThisIsNotAPassword");

    let userSubmit:Locator = page.locator("//button[@id='btn-login']");
    await userSubmit.click();

    let headingCheck:Locator = page.locator("//h2");

   await expect(headingCheck).toContainText("Make Appointment");
   console.log(await headingCheck.innerText())



})