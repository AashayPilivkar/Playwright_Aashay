import {test, expect} from '@playwright/test';

test('VErify TTA Cart', async({page})=>{
    await page.goto("https://app.thetestingacademy.com/playwright/ttacart/");

    let userName = page.getByPlaceholder("Username", {exact : true});
    await userName.fill("locked_out_user");

    let userPWD = page.getByRole('textbox',{name:"Password"});
    await userPWD.fill("tta_secret");

    let userLogin = page.getByRole('button',{name:"Login"});
    await userLogin.click();

    let errorMSG = await page.getByRole('alert').textContent();
    console.log(errorMSG);

    expect(errorMSG).toEqual("Epic sadface: Sorry, this user has been locked out.");;
});