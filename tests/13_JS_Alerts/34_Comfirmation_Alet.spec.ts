import{test,expect} from '@playwright/test';

test('Verify the confirmation alert', async({page}) =>{

    await page.goto('https://the-internet.herokuapp.com/javascript_alerts');

    //register dialog
    page.once('dialog', async dialog =>{
        console.log(dialog.type());
        console.log(dialog.message);
        await dialog.accept();
        //For cancel button
        // await dialog.dismiss(); 
    });

    //trigger the alert
    await page.getByText('Click for JS confirm').click();

    //verify the result
    await expect(page.locator('#result')).toHaveText('You clicked: Ok');
    //for cancel - .toHaveCancel('You clicked: Cancel');
})