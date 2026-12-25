import {test,Page, expect,Locator} from '@playwright/test';

async function findRowByName(page: Page, name:string): Promise<Locator> {

    while(true){
        const row = page.locator('#employees-tbody tr').filter({hasText : name});
        if(await row.count()){
            return row;
        }

        const next = page.getByTestId('next-page');
        if(await next.isDisabled())
            throw new Error(`Row not found: ${name}`);

        await next.click();
    }

}

test('Verify Emp name in table', async({page}) =>{

    await page.goto("https://app.thetestingacademy.com/playwright/tables/webtable");

    let name:string = "Olivia Brown";
    const row = await findRowByName(page,'Olivia Brown');
    const email = await row.locator('//td[@data-col="email"]').innerText();
    const country = await row.locator('//td[@data-col="country"]').innerText();

    console.log(row, email,country);


})