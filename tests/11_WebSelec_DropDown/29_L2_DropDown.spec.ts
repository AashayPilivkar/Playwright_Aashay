import {test, expect} from '@playwright/test';

test('Verify Dropwond 2', async({page})=> {
    await page.goto('https://app.thetestingacademy.com/playwright/tables/select-boxes');

    //Single searchable drop down

    await page.locator('#rs-single').click();
    await page.getByText("Cypress").click();

    //Multi option selection drop down

    await page.locator('#rs-multi').click();
    await page.getByText("Pytest", {exact:true}).click();
    await page.getByText("JUnit",{exact:true}).click();
    await page.keyboard.press("Escape");

      await page.locator("#rs-async").click();
   await page.getByTestId("rs-async-input").fill("del");
   await page.getByRole('option', {name: "Delhi",exact: true}).click();

    await page.pause();


})