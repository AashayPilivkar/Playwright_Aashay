import{test, expect, FrameLocator, Locator} from '@playwright/test';

test('Verify iFrame locators', async({page}) =>{
    await page.goto('https://app.thetestingacademy.com/playwright/frames/');

    let vehicleFrame:FrameLocator = page.frameLocator('#frame-one');
    
    await vehicleFrame.locator("#RESULT_TextField-1").fill('ScorpioN');
    await vehicleFrame.locator("#RESULT_TextField-2").fill("Aashay");
    await vehicleFrame.locator("#RESULT_TextField-3").fill("MH12-AA-1234");
    await vehicleFrame.locator("#RESULT_RadioButton-1").selectOption("SUV");
    await vehicleFrame.locator("#vehicle-submit").click();

    await page.pause(); 

});