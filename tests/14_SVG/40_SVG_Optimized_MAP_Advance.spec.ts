import{test,expect} from '@playwright/test';

const URL = "https://simplemaps.com/svg/country/in";

test('Verify the SVG elements', async({page})=>{
    await page.goto(URL);

    let allstates = await page.locator('path').all();
    for(const state of allstates){
        const className = await state.getAttribute('class');
        if(className?.endsWith('UP')){//check if state ends with 'UP'
            await state.click();
            console.log("ClassName "+className);

        }
    }
    await page.pause();
})