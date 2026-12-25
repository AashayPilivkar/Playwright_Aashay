import{test,expect} from '@playwright/test';

test('Handle JS alerts', async({page})=>{

    await page.goto('https://the-internet.herokuapp.com/javascript_alerts');

    //Register for the dialog listner
    page.once('dialog', async dialog =>{
        console.log(dialog.type());
        console.log(dialog.message());
        await dialog.accept();
    });

    //trigger the alert
    await page.getByText('CLick for JS alert').click();

    //verify
    await expect(page.locator('#result'));

})