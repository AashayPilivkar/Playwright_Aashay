import{test,expect} from '@playwright/test';

test('Handle Prompt Alert', async({page})=>{

    await page.goto('https://the-internet.herokuapp.com/javascript_alerts');

    page.once('dialog', async dialog=>{
        console.log(dialog.type());
        console.log(dialog.message());
        await dialog.accept('Shaurya');
    });

    await page.getByText('Click for JS Prompt').click();
    await expect(page.locator('#result')).toHaveText('You entered: Shaurya')

})