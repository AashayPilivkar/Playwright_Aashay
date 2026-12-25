import{test,expect} from "@playwright/test";

test('Verify dropdown level 2', async({page})=>{

    await page.goto('https://app.thetestingacademy.com/playwright/tables/dropdowns');
    await page.getByTestId('lang-trigger').click();
    await page.getByRole('option', {name:"JavaScript", exact:true}).click();

    await page.getByTestId('experience-trigger').click();
    await page.getByText("Mid-level (4-6 years)", {exact:true}).click();

    await page.pause();
})